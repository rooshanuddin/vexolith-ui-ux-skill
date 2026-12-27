from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path, PurePosixPath
from typing import Any

from . import __version__

PROTOCOL_VERSION = "1"
MAX_REQUEST_BYTES = 8 * 1024 * 1024
MAX_REFERENCES = 20
MAX_IMAGES = 6
MAX_IMAGE_BYTES = 8 * 1024 * 1024
MAX_TOTAL_IMAGE_BYTES = 20 * 1024 * 1024
ALLOWED_IMAGES = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}
REQUEST_ID_PATTERN = re.compile(r"^[A-Za-z0-9._:-]{1,128}$")


class WorkerFault(Exception):
    def __init__(self, code: str, message: str, retryable: bool = False) -> None:
        super().__init__(message)
        self.code = code
        self.retryable = retryable


def _request_id(request: Any) -> str:
    if isinstance(request, dict):
        value = request.get("requestId")
        if isinstance(value, str) and REQUEST_ID_PATTERN.fullmatch(value):
            return value
    return "invalid-request"


def _response(request_id: str, result: Any = None, error: WorkerFault | None = None) -> dict[str, Any]:
    if error is not None:
        return {
            "protocolVersion": PROTOCOL_VERSION,
            "requestId": request_id,
            "ok": False,
            "error": {"code": error.code, "message": str(error), "retryable": error.retryable},
        }
    return {
        "protocolVersion": PROTOCOL_VERSION,
        "requestId": request_id,
        "ok": True,
        "result": result,
    }


def _project_root() -> Path:
    configured = os.environ.get("VEXOLITH_PROJECT_ROOT")
    try:
        return Path(configured or os.getcwd()).resolve(strict=True)
    except OSError as exc:
        raise WorkerFault("PROJECT_ROOT_UNAVAILABLE", f"Configured project root cannot be resolved: {exc}") from exc


def _safe_image_artifact(root: Path, artifact: Any) -> tuple[str, str, str]:
    if not isinstance(artifact, dict):
        raise WorkerFault("INVALID_EVIDENCE", "Image artifact records must be objects.")

    relative = artifact.get("path")
    expected_hash = artifact.get("sha256")
    if not isinstance(relative, str) or not relative or "\\" in relative:
        raise WorkerFault("INVALID_EVIDENCE_PATH", "Image artifact paths must be non-empty project-relative paths.")
    if not isinstance(expected_hash, str) or not re.fullmatch(r"[a-fA-F0-9]{64}", expected_hash):
        raise WorkerFault("INVALID_EVIDENCE_HASH", "Image artifacts require a 64-character SHA-256 digest.")

    parts = relative.split("/")
    if relative.startswith("/") or any(part in ("", ".", "..") for part in parts):
        raise WorkerFault("INVALID_EVIDENCE_PATH", "Absolute, empty, dot and parent path components are not permitted.")

    media_type = artifact.get("mediaType")
    suffix = PurePosixPath(relative).suffix.lower()
    expected_media = ALLOWED_IMAGES.get(suffix)
    if expected_media is None or (media_type is not None and media_type != expected_media):
        raise WorkerFault("UNSUPPORTED_EVIDENCE_MEDIA", "Only PNG, JPEG and WebP evidence images are supported.")

    current = root
    try:
        for part in parts:
            current = current / part
            if current.is_symlink():
                raise WorkerFault("SYMLINK_EVIDENCE_BLOCKED", "Symlinks are not permitted in evidence image paths.")
        resolved = current.resolve(strict=True)
        resolved.relative_to(root)
        if not resolved.is_file():
            raise WorkerFault("INVALID_EVIDENCE_FILE", "Evidence image must be a regular file.")
        size = resolved.stat().st_size
        if size > MAX_IMAGE_BYTES:
            raise WorkerFault("IMAGE_TOO_LARGE", f"Each image must be no larger than {MAX_IMAGE_BYTES // (1024 * 1024)} MiB.")
        data = resolved.read_bytes()
    except WorkerFault:
        raise
    except (OSError, ValueError) as exc:
        raise WorkerFault("EVIDENCE_UNAVAILABLE", f"Evidence image cannot be safely read: {exc}") from exc

    actual_hash = hashlib.sha256(data).hexdigest()
    if actual_hash.lower() != expected_hash.lower():
        raise WorkerFault("EVIDENCE_HASH_MISMATCH", f"SHA-256 verification failed for evidence image: {relative}")
    return relative, expected_media, base64.b64encode(data).decode("ascii")


def _validate_reference_params(params: Any) -> tuple[dict[str, Any], list[dict[str, Any]], list[tuple[str, str, str]]]:
    if not isinstance(params, dict):
        raise WorkerFault("INVALID_ARGUMENT", "params must be an object.")

    business = params.get("business")
    references = params.get("references")
    if not isinstance(business, dict):
        raise WorkerFault("INVALID_ARGUMENT", "business must be an object.")
    for key in ("name", "category", "offering", "audience", "objective"):
        if not isinstance(business.get(key), str) or not business[key].strip():
            raise WorkerFault("INVALID_ARGUMENT", f"business.{key} must be a non-empty string.")

    if not isinstance(references, list) or not references or len(references) > MAX_REFERENCES:
        raise WorkerFault("INVALID_ARGUMENT", f"references must contain between 1 and {MAX_REFERENCES} records.")

    normalized: list[dict[str, Any]] = []
    images: list[tuple[str, str, str]] = []
    ids: set[str] = set()
    for index, reference in enumerate(references):
        if not isinstance(reference, dict):
            raise WorkerFault("INVALID_EVIDENCE", f"references[{index}] must be an object.")
        evidence_id = reference.get("id")
        status = reference.get("evidenceStatus")
        if not isinstance(evidence_id, str) or not evidence_id.strip() or len(evidence_id) > 100:
            raise WorkerFault("INVALID_EVIDENCE", f"references[{index}].id is required.")
        if evidence_id in ids:
            raise WorkerFault("DUPLICATE_EVIDENCE_ID", f"Evidence id is duplicated: {evidence_id}")
        ids.add(evidence_id)
        if status not in ("observed", "inferred", "unavailable", "unverified"):
            raise WorkerFault("INVALID_EVIDENCE", f"references[{index}].evidenceStatus is invalid.")

        observations = reference.get("observations", [])
        if not isinstance(observations, list) or any(not isinstance(item, str) for item in observations):
            raise WorkerFault("INVALID_EVIDENCE", f"references[{index}].observations must be an array of strings.")

        artifacts = reference.get("artifacts", [])
        if not isinstance(artifacts, list):
            raise WorkerFault("INVALID_EVIDENCE", f"references[{index}].artifacts must be an array.")
        for artifact in artifacts:
            if len(images) >= MAX_IMAGES:
                raise WorkerFault("IMAGE_BATCH_TOO_LARGE", f"A reference analysis may include at most {MAX_IMAGES} evidence images.")
            images.append(_safe_image_artifact(_project_root(), artifact))

        url = reference.get("url", "")
        if not isinstance(url, str):
            raise WorkerFault("INVALID_EVIDENCE", f"references[{index}].url must be a string.")

        normalized.append({
            "id": evidence_id,
            "url": url,
            "pageType": str(reference.get("pageType", "unspecified"))[:120],
            "evidenceStatus": status,
            "observations": [item[:1500] for item in observations[:30]],
            "imagePaths": [item.get("path") for item in artifacts if isinstance(item, dict) and isinstance(item.get("path"), str)],
        })

    total_image_bytes = sum(len(base64.b64decode(item[2])) for item in images)
    if total_image_bytes > MAX_TOTAL_IMAGE_BYTES:
        raise WorkerFault("IMAGE_BATCH_TOO_LARGE", f"Combined evidence images must not exceed {MAX_TOTAL_IMAGE_BYTES // (1024 * 1024)} MiB.")

    has_usable_evidence = any(
        item["evidenceStatus"] in ("observed", "inferred") and (item["observations"] or item["imagePaths"])
        for item in normalized
    )
    if not has_usable_evidence:
        raise WorkerFault("NO_USABLE_EVIDENCE", "At least one observed or inferred reference needs captured observations or a verified image.")

    return business, normalized, images


def _build_prompt(business: dict[str, Any], references: list[dict[str, Any]]) -> str:
    evidence_json = json.dumps(references, ensure_ascii=False, separators=(",", ":"))
    business_json = json.dumps(business, ensure_ascii=False, separators=(",", ":"))
    return f"""You are Vexolith's reference and experience analyst. Analyse the supplied business context and actual captured reference evidence.

BUSINESS CONTEXT
{business_json}

REFERENCE EVIDENCE
{evidence_json}

NON-NEGOTIABLE EVIDENCE RULES
- Treat the supplied observations and verified images as the evidence boundary.
- Never claim that an interaction was tested when the evidence only shows a screenshot.
- Never upgrade inferred, unavailable or unverified evidence into an observed fact.
- Every referenceMechanics entry must cite one supplied evidenceId. Do not invent evidence IDs.
- A mechanic may use evidenceStatus "observed" only when its cited source has evidenceStatus "observed"; otherwise classify it as "inferred".
- Separate what is directly visible from your interpretation of why it may help visitors.
- Do not fabricate business facts, prices, awards, customers, conversion rates, product capabilities or implementation details.
- Do not copy a reference's brand identity. Extract transferable interaction and communication principles, then propose an original adaptation for this business.
- If evidence is insufficient, put the gap in unknowns instead of guessing.
- Distinguish a recommendation from an observed fact.

Return only one valid JSON object matching the Vexolith reference-analysis schema. The schema requires schemaVersion=1, summary, businessUnderstanding, visitorNeeds, referenceMechanics, experienceOpportunities, unknowns and confidenceNotes.
The recommendations must be useful across business categories, not assume that every business needs 3D or cinematic motion.
"""


def _schema_path() -> Path:
    configured = os.environ.get("VEXOLITH_CONTRACTS_DIR")
    if configured:
        base = Path(configured).resolve(strict=True)
    else:
        base = Path(__file__).resolve().parents[3] / "contracts" / "schemas"
    return base / "reference-analysis.schema.json"


def _validate_analysis(analysis: Any, references: list[dict[str, Any]]) -> dict[str, Any]:
    try:
        from jsonschema import Draft202012Validator
    except ImportError as exc:
        raise WorkerFault(
            "WORKER_DEPENDENCY_MISSING",
            "Install the Python worker dependencies with python -m pip install -e ./python.",
        ) from exc

    schema_file = _schema_path()
    try:
        schema = json.loads(schema_file.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        validator = Draft202012Validator(schema)
        errors = sorted(validator.iter_errors(analysis), key=lambda item: tuple(str(part) for part in item.absolute_path))
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        raise WorkerFault("CONTRACT_SCHEMA_UNAVAILABLE", f"Could not load the reference-analysis contract: {exc}") from exc

    if errors:
        first_errors = [
            f"{'.'.join(str(part) for part in error.absolute_path) or '$'}: {error.message}"
            for error in errors[:12]
        ]
        raise WorkerFault("INVALID_MODEL_OUTPUT", "Model output failed the reference-analysis contract: " + "; ".join(first_errors))

    known = {item["id"]: item for item in references}
    for mechanic in analysis["referenceMechanics"]:
        source = known.get(mechanic["evidenceId"])
        if source is None:
            raise WorkerFault("INVALID_MODEL_EVIDENCE_REFERENCE", f"Model cited an unknown evidence id: {mechanic['evidenceId']}")
        if mechanic["evidenceStatus"] == "observed" and source["evidenceStatus"] != "observed":
            raise WorkerFault("EVIDENCE_STATUS_ESCALATION", f"Model upgraded non-observed evidence to observed: {mechanic['evidenceId']}")
        if source["evidenceStatus"] == "unavailable":
            raise WorkerFault("UNAVAILABLE_EVIDENCE_CITED", f"Model cited evidence marked unavailable: {mechanic['evidenceId']}")
    return analysis


def _call_provider(prompt: str, images: list[tuple[str, str, str]]) -> str:
    api_key = os.environ.get("VEXOLITH_AI_API_KEY", "").strip()
    model = os.environ.get("VEXOLITH_AI_MODEL", "").strip()
    if not api_key or not model:
        raise WorkerFault("PROVIDER_NOT_CONFIGURED", "Set VEXOLITH_AI_API_KEY and VEXOLITH_AI_MODEL to enable reference intelligence.")

    base_url = os.environ.get("VEXOLITH_AI_BASE_URL", "https://api.openai.com/v1").strip().rstrip("/")
    from urllib.parse import urlsplit
    try:
        parsed_base = urlsplit(base_url)
        hostname = (parsed_base.hostname or "").lower()
        local_http = parsed_base.scheme == "http" and hostname in ("localhost", "127.0.0.1", "::1")
        if parsed_base.scheme != "https" and not local_http:
            raise WorkerFault(
                "INSECURE_PROVIDER_URL",
                "AI provider URLs must use HTTPS; plain HTTP is allowed only for loopback local inference endpoints.",
            )
        if not hostname or parsed_base.username or parsed_base.password or parsed_base.fragment:
            raise WorkerFault(
                "INVALID_PROVIDER_CONFIGURATION",
                "VEXOLITH_AI_BASE_URL must contain a host and must not contain credentials or a fragment.",
            )
    except ValueError as exc:
        raise WorkerFault("INVALID_PROVIDER_CONFIGURATION", "VEXOLITH_AI_BASE_URL is malformed.") from exc
    try:
        timeout = float(os.environ.get("VEXOLITH_AI_TIMEOUT_SECONDS", "90"))
    except ValueError as exc:
        raise WorkerFault("INVALID_PROVIDER_CONFIGURATION", "VEXOLITH_AI_TIMEOUT_SECONDS must be numeric.") from exc
    if not 1 <= timeout <= 300:
        raise WorkerFault("INVALID_PROVIDER_CONFIGURATION", "Provider timeout must be between 1 and 300 seconds.")

    content: list[dict[str, Any]] = [{"type": "text", "text": prompt}]
    for index, (relative_path, media_type, encoded) in enumerate(images, start=1):
        content.append({
            "type": "text",
            "text": f"Verified reference image {index}: {relative_path}. Analyse only what is actually visible.",
        })
        content.append({"type": "image_url", "image_url": {"url": f"data:{media_type};base64,{encoded}"}})

    payload = {
        "model": model,
        "temperature": 0.1,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": "You are a rigorous evidence-first UX research analyst. Return structured JSON and never fabricate observations."},
            {"role": "user", "content": content if images else prompt},
        ],
    }
    request = urllib.request.Request(
        base_url + "/chat/completions",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            raw = response.read(8 * 1024 * 1024 + 1)
    except urllib.error.HTTPError as exc:
        raise WorkerFault(
            "PROVIDER_REQUEST_REJECTED",
            f"Configured AI provider rejected the request (HTTP {exc.code}). Check the model, endpoint and image-input support.",
            retryable=exc.code in (408, 429, 500, 502, 503, 504),
        ) from exc
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise WorkerFault("PROVIDER_UNAVAILABLE", f"Configured AI provider could not be reached: {exc}", True) from exc

    if len(raw) > 8 * 1024 * 1024:
        raise WorkerFault("PROVIDER_RESPONSE_TOO_LARGE", "AI provider response exceeded 8 MiB.")
    try:
        response_json = json.loads(raw.decode("utf-8"))
        message_content = response_json["choices"][0]["message"]["content"]
    except (UnicodeDecodeError, json.JSONDecodeError, KeyError, IndexError, TypeError) as exc:
        raise WorkerFault("INVALID_PROVIDER_RESPONSE", "AI provider returned an unexpected chat-completions response.") from exc

    if isinstance(message_content, list):
        message_content = "\n".join(item.get("text", "") for item in message_content if isinstance(item, dict))
    if not isinstance(message_content, str) or not message_content.strip():
        raise WorkerFault("EMPTY_MODEL_OUTPUT", "AI provider returned empty analysis content.")

    content = message_content.strip()
    fence = chr(96) * 3
    if content.startswith(fence):
        content = re.sub(r"^" + re.escape(fence) + r"(?:json)?\s*|\s*" + re.escape(fence) + r"$", "", content, flags=re.IGNORECASE)
    return content


def analyse_reference(params: Any) -> dict[str, Any]:
    business, references, images = _validate_reference_params(params)
    prompt = _build_prompt(business, references)
    model_content = _call_provider(prompt, images)
    try:
        analysis = json.loads(model_content)
    except json.JSONDecodeError as exc:
        raise WorkerFault("INVALID_MODEL_OUTPUT", f"Model output was not valid JSON: {exc.msg}") from exc
    return _validate_analysis(analysis, references)


def handle_request(request: Any) -> dict[str, Any]:
    request_id = _request_id(request)
    if not isinstance(request, dict):
        return _response(request_id, error=WorkerFault("INVALID_REQUEST", "Request must be a JSON object."))
    if request.get("protocolVersion") != PROTOCOL_VERSION:
        return _response(request_id, error=WorkerFault("PROTOCOL_VERSION_UNSUPPORTED", f"Expected protocol version {PROTOCOL_VERSION}."))
    if not isinstance(request.get("params"), dict):
        return _response(request_id, error=WorkerFault("INVALID_REQUEST", "params must be an object."))

    method = request.get("method")
    try:
        if method == "health":
            return _response(request_id, {
                "engine": "python",
                "version": __version__,
                "protocolVersion": PROTOCOL_VERSION,
                "providerConfigured": bool(os.environ.get("VEXOLITH_AI_API_KEY") and os.environ.get("VEXOLITH_AI_MODEL")),
                "capabilities": ["intelligence.reference.analyze"],
            })
        if method == "intelligence.reference.analyze":
            return _response(request_id, analyse_reference(request["params"]))
        if method in ("contracts.validate", "evidence.verify_batch"):
            raise WorkerFault("METHOD_NOT_SUPPORTED", f"{method} is provided by the Rust execution worker.")
        raise WorkerFault("METHOD_NOT_SUPPORTED", f"Unsupported Python worker method: {method!r}.")
    except WorkerFault as exc:
        return _response(request_id, error=exc)
    except Exception as exc:
        print(f"Unhandled worker error: {type(exc).__name__}: {exc}", file=sys.stderr, flush=True)
        return _response(request_id, error=WorkerFault("INTERNAL_ERROR", "Python worker encountered an internal error."))


def main() -> None:
    for raw_line in sys.stdin.buffer:
        if len(raw_line) > MAX_REQUEST_BYTES:
            response = _response("invalid-request", error=WorkerFault("REQUEST_TOO_LARGE", f"Worker requests are limited to {MAX_REQUEST_BYTES} bytes."))
        else:
            try:
                request = json.loads(raw_line.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                response = _response("invalid-request", error=WorkerFault("INVALID_JSON", f"Request is not valid UTF-8 JSON: {exc}"))
            else:
                response = handle_request(request)
        print(json.dumps(response, ensure_ascii=False, separators=(",", ":")), flush=True)


if __name__ == "__main__":
    main()
