use jsonschema::validator_for;
use rayon::prelude::*;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::env;
use std::fs::{self, File};
use std::io::{self, BufRead, BufReader, Read};
use std::path::{Component, Path, PathBuf};

const PROTOCOL_VERSION: &str = "1";
const ENGINE_VERSION: &str = env!("CARGO_PKG_VERSION");
const MAX_REQUEST_BYTES: usize = 8 * 1024 * 1024;
const MAX_ARTIFACTS: usize = 1000;
const MAX_ARTIFACT_BYTES: u64 = 256 * 1024 * 1024;

const WORKER_REQUEST_SCHEMA: &str =
    include_str!("../../../../contracts/schemas/worker-request.schema.json");
const WORKER_RESPONSE_SCHEMA: &str =
    include_str!("../../../../contracts/schemas/worker-response.schema.json");
const INTELLIGENCE_CONTEXT_SCHEMA: &str =
    include_str!("../../../../contracts/schemas/intelligence-context.schema.json");
const EVIDENCE_MANIFEST_SCHEMA: &str =
    include_str!("../../../../contracts/schemas/evidence-manifest.schema.json");

#[derive(Debug)]
struct WorkerError {
    code: &'static str,
    message: String,
    retryable: bool,
}

impl WorkerError {
    fn new(code: &'static str, message: impl Into<String>, retryable: bool) -> Self {
        Self {
            code,
            message: message.into(),
            retryable,
        }
    }
}

fn main() {
    let stdin = io::stdin();
    let stdout = io::stdout();
    let mut output = stdout.lock();

    for line in stdin.lock().lines() {
        let response = match line {
            Ok(line) => process_line(&line),
            Err(error) => error_response(
                "stream-error",
                WorkerError::new("STDIN_READ_ERROR", error.to_string(), true),
            ),
        };

        if serde_json::to_writer(&mut output, &response).is_err()
            || io::Write::write_all(&mut output, b"\n").is_err()
            || io::Write::flush(&mut output).is_err()
        {
            break;
        }
    }
}

fn process_line(line: &str) -> Value {
    if line.len() > MAX_REQUEST_BYTES {
        return error_response(
            "invalid-request",
            WorkerError::new(
                "REQUEST_TOO_LARGE",
                format!("Worker requests are limited to {MAX_REQUEST_BYTES} bytes."),
                false,
            ),
        );
    }

    let request: Value = match serde_json::from_str(line) {
        Ok(value) => value,
        Err(error) => {
            return error_response(
                "invalid-request",
                WorkerError::new(
                    "INVALID_JSON",
                    format!("Request is not valid JSON: {error}"),
                    false,
                ),
            )
        }
    };

    let id = request_id(&request);
    match handle_request(&request) {
        Ok(result) => json!({
            "protocolVersion": PROTOCOL_VERSION,
            "requestId": id,
            "ok": true,
            "result": result
        }),
        Err(error) => error_response(id, error),
    }
}

fn request_id(request: &Value) -> String {
    request
        .get("requestId")
        .and_then(Value::as_str)
        .filter(|value| !value.is_empty() && value.len() <= 128)
        .unwrap_or("invalid-request")
        .to_owned()
}

fn error_response(request_id: impl Into<String>, error: WorkerError) -> Value {
    json!({
        "protocolVersion": PROTOCOL_VERSION,
        "requestId": request_id.into(),
        "ok": false,
        "error": {
            "code": error.code,
            "message": error.message,
            "retryable": error.retryable
        }
    })
}

fn handle_request(request: &Value) -> Result<Value, WorkerError> {
    if request.get("protocolVersion").and_then(Value::as_str) != Some(PROTOCOL_VERSION) {
        return Err(WorkerError::new(
            "PROTOCOL_VERSION_UNSUPPORTED",
            format!("Expected protocol version {PROTOCOL_VERSION}."),
            false,
        ));
    }

    let method = request
        .get("method")
        .and_then(Value::as_str)
        .ok_or_else(|| WorkerError::new("INVALID_REQUEST", "method must be a string.", false))?;
    let params = request
        .get("params")
        .and_then(Value::as_object)
        .ok_or_else(|| WorkerError::new("INVALID_REQUEST", "params must be an object.", false))?;

    match method {
        "health" => Ok(json!({
            "engine": "rust",
            "version": ENGINE_VERSION,
            "protocolVersion": PROTOCOL_VERSION,
            "capabilities": [
                "contracts.validate",
                "evidence.verify_batch"
            ]
        })),
        "contracts.validate" => validate_contract(params),
        "evidence.verify_batch" => verify_evidence_batch(params),
        "intelligence.context.build" => Err(WorkerError::new(
            "METHOD_NOT_SUPPORTED",
            "Local knowledge retrieval and project profiling are provided by the Python worker; the active host agent owns reasoning.",
            false,
        )),
        _ => Err(WorkerError::new(
            "METHOD_NOT_SUPPORTED",
            format!("Unsupported Rust worker method: {method}"),
            false,
        )),
    }
}

fn schema_source(name: &str) -> Option<&'static str> {
    match name {
        "worker-request" => Some(WORKER_REQUEST_SCHEMA),
        "worker-response" => Some(WORKER_RESPONSE_SCHEMA),
        "intelligence-context" => Some(INTELLIGENCE_CONTEXT_SCHEMA),
        "evidence-manifest" => Some(EVIDENCE_MANIFEST_SCHEMA),
        _ => None,
    }
}

fn validate_contract(params: &serde_json::Map<String, Value>) -> Result<Value, WorkerError> {
    let schema_name = params
        .get("schemaName")
        .and_then(Value::as_str)
        .ok_or_else(|| WorkerError::new("INVALID_ARGUMENT", "schemaName is required.", false))?;
    let instance = params
        .get("instance")
        .ok_or_else(|| WorkerError::new("INVALID_ARGUMENT", "instance is required.", false))?;
    let source = schema_source(schema_name).ok_or_else(|| {
        WorkerError::new(
            "UNKNOWN_SCHEMA",
            format!("Schema is not available to the Rust worker: {schema_name}"),
            false,
        )
    })?;

    let schema: Value = serde_json::from_str(source).map_err(|error| {
        WorkerError::new(
            "SCHEMA_LOAD_FAILED",
            format!("Embedded schema {schema_name} is invalid: {error}"),
            false,
        )
    })?;
    let validator = validator_for(&schema).map_err(|error| {
        WorkerError::new(
            "SCHEMA_COMPILE_FAILED",
            format!("Could not compile schema {schema_name}: {error}"),
            false,
        )
    })?;

    let errors: Vec<String> = validator
        .iter_errors(instance)
        .take(100)
        .map(|error| format!("{} at {}", error, error.instance_path()))
        .collect();

    Ok(json!({
        "schemaName": schema_name,
        "valid": errors.is_empty(),
        "errors": errors
    }))
}

fn verify_evidence_batch(
    params: &serde_json::Map<String, Value>,
) -> Result<Value, WorkerError> {
    let artifacts = params
        .get("artifacts")
        .and_then(Value::as_array)
        .ok_or_else(|| WorkerError::new("INVALID_ARGUMENT", "artifacts must be an array.", false))?;

    if artifacts.is_empty() {
        return Err(WorkerError::new(
            "INVALID_ARGUMENT",
            "At least one artifact is required.",
            false,
        ));
    }
    if artifacts.len() > MAX_ARTIFACTS {
        return Err(WorkerError::new(
            "BATCH_TOO_LARGE",
            format!("A batch may contain at most {MAX_ARTIFACTS} artifacts."),
            false,
        ));
    }

    let configured_root = env::var_os("VEXOLITH_PROJECT_ROOT")
        .map(PathBuf::from)
        .unwrap_or(env::current_dir().map_err(|error| {
            WorkerError::new("PROJECT_ROOT_UNAVAILABLE", error.to_string(), false)
        })?);
    let root = configured_root.canonicalize().map_err(|error| {
        WorkerError::new(
            "PROJECT_ROOT_UNAVAILABLE",
            format!("The configured project root cannot be resolved: {error}"),
            false,
        )
    })?;

    let files: Vec<Value> = artifacts
        .par_iter()
        .map(|artifact| verify_one_artifact(&root, artifact))
        .collect();

    let verified = files
        .iter()
        .filter(|item| item.get("status").and_then(Value::as_str) == Some("verified"))
        .count();
    let failed = files.len() - verified;

    Ok(json!({
        "passed": failed == 0,
        "total": files.len(),
        "verified": verified,
        "failed": failed,
        "files": files
    }))
}

fn verify_one_artifact(root: &Path, artifact: &Value) -> Value {
    let path = match artifact.get("path").and_then(Value::as_str) {
        Some(value) => value,
        None => {
            return json!({
                "path": null,
                "status": "invalid",
                "error": "path must be a string"
            })
        }
    };
    let expected = match artifact.get("sha256").and_then(Value::as_str) {
        Some(value) if is_sha256(value) => value.to_ascii_lowercase(),
        _ => {
            return json!({
                "path": path,
                "status": "invalid",
                "error": "sha256 must contain exactly 64 hexadecimal characters"
            })
        }
    };

    let file_path = match resolve_project_file(root, path) {
        Ok(path) => path,
        Err(message) => {
            return json!({
                "path": path,
                "status": "invalid",
                "error": message
            })
        }
    };

    let metadata = match fs::metadata(&file_path) {
        Ok(value) => value,
        Err(error) => {
            return json!({
                "path": path,
                "status": "error",
                "error": format!("Could not inspect file metadata: {error}")
            })
        }
    };

    if !metadata.is_file() {
        return json!({
            "path": path,
            "status": "invalid",
            "error": "Evidence artifact must be a regular file."
        });
    }
    if metadata.len() > MAX_ARTIFACT_BYTES {
        return json!({
            "path": path,
            "status": "invalid",
            "bytes": metadata.len(),
            "error": format!("Artifact exceeds the {} MiB verification limit.", MAX_ARTIFACT_BYTES / 1024 / 1024)
        });
    }

    match hash_file(&file_path) {
        Ok(actual) => {
            let matches = actual == expected;
            json!({
                "path": path,
                "status": if matches { "verified" } else { "mismatch" },
                "expectedSha256": expected,
                "actualSha256": actual,
                "bytes": metadata.len()
            })
        }
        Err(error) => json!({
            "path": path,
            "status": "error",
            "error": format!("Could not hash evidence artifact: {error}")
        }),
    }
}

fn resolve_project_file(root: &Path, raw_path: &str) -> Result<PathBuf, String> {
    if raw_path.is_empty() || raw_path.contains('\\') {
        return Err("Artifact path must be a non-empty project-relative path using forward slashes.".to_owned());
    }

    let relative = Path::new(raw_path);
    if relative.is_absolute() {
        return Err("Absolute artifact paths are not permitted.".to_owned());
    }

    let mut current = root.to_path_buf();
    let components: Vec<Component<'_>> = relative.components().collect();
    if components.is_empty()
        || components
            .iter()
            .any(|component| !matches!(component, Component::Normal(_)))
    {
        return Err("Artifact path contains an empty, dot, parent or platform-prefix component.".to_owned());
    }

    for component in &components {
        current.push(component.as_os_str());
        let metadata = fs::symlink_metadata(&current)
            .map_err(|error| format!("Artifact path cannot be inspected: {error}"))?;
        if metadata.file_type().is_symlink() {
            return Err("Symlinks are not permitted in evidence artifact paths.".to_owned());
        }
    }

    let resolved = current
        .canonicalize()
        .map_err(|error| format!("Artifact path cannot be resolved: {error}"))?;
    if !resolved.starts_with(root) {
        return Err("Artifact path resolves outside the configured project root.".to_owned());
    }
    Ok(resolved)
}

fn hash_file(path: &Path) -> io::Result<String> {
    let file = File::open(path)?;
    let mut reader = BufReader::new(file);
    let mut hasher = Sha256::new();
    let mut buffer = [0_u8; 64 * 1024];

    loop {
        let read = reader.read(&mut buffer)?;
        if read == 0 {
            break;
        }
        hasher.update(&buffer[..read]);
    }

    Ok(format!("{:x}", hasher.finalize()))
}

fn is_sha256(value: &str) -> bool {
    value.len() == 64 && value.bytes().all(|byte| byte.is_ascii_hexdigit())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_dir() -> PathBuf {
        let nonce = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let directory = env::temp_dir().join(format!("vexolith-rust-test-{nonce}"));
        fs::create_dir_all(&directory).unwrap();
        directory
    }

    #[test]
    fn validates_the_agent_intelligence_context_fixture() {
        let schema: Value = serde_json::from_str(INTELLIGENCE_CONTEXT_SCHEMA).unwrap();
        let validator = validator_for(&schema).unwrap();
        let fixture: Value = serde_json::from_str(include_str!(
            "../../../../contracts/fixtures/intelligence-context.valid.json"
        ))
        .unwrap();
        assert!(validator.is_valid(&fixture));
    }

    #[test]
    fn rejects_parent_traversal() {
        let root = temp_dir();
        let result = resolve_project_file(&root, "../outside.txt");
        assert!(result.is_err());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn verifies_a_file_by_sha256() {
        let root = temp_dir();
        let file = root.join("evidence.txt");
        fs::write(&file, b"vexolith evidence").unwrap();
        let digest = hash_file(&file).unwrap();
        let artifact = json!({ "path": "evidence.txt", "sha256": digest });
        let result = verify_one_artifact(&root, &artifact);
        assert_eq!(result["status"], "verified");
        fs::remove_dir_all(root).unwrap();
    }
}
