from __future__ import annotations

import json
import math
import os
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Iterable

from . import __version__

PROTOCOL_VERSION = "1"
MAX_REQUEST_BYTES = 2 * 1024 * 1024
MAX_QUERY_CHARS = 2000
MAX_TOP_K = 12
MAX_KNOWLEDGE_FILES = 3000
MAX_KNOWLEDGE_SECTIONS = 25000
MAX_KNOWLEDGE_FILE_BYTES = 2 * 1024 * 1024
MAX_PROJECT_FILES = 12000
MAX_TEXT_FILE_BYTES = 3 * 1024 * 1024
MAX_GLTF_BYTES = 64 * 1024 * 1024
SKIP_DIRS = {
    ".git", ".hg", ".svn", ".vexolith", ".dist", ".next", ".nuxt",
    ".output", ".turbo", ".cache", ".venv", "venv", "node_modules",
    "vendor", "dist", "build", "coverage", "target", "__pycache__",
    ".pytest_cache", ".mypy_cache",
}
KNOWLEDGE_EXTENSIONS = {".md", ".mdx", ".txt", ".json", ".yaml", ".yml"}
TEXT_EXTENSIONS = {".html", ".htm", ".css", ".scss", ".sass", ".less", ".json"}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov"}
FONT_EXTENSIONS = {".woff", ".woff2", ".ttf", ".otf"}
MODEL_EXTENSIONS = {".glb", ".gltf", ".obj", ".fbx", ".stl", ".usdz"}
TOKEN_PATTERN = re.compile(r"[a-z0-9][a-z0-9_-]{1,}", re.IGNORECASE)
MARKDOWN_HEADING = re.compile(r"^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$")
CSS_VARIABLE = re.compile(r"(--[A-Za-z0-9_-]+)\s*:\s*([^;{}]+)")
CSS_COLOR = re.compile(
    r"#[0-9a-fA-F]{3,8}\b|(?:rgb|rgba|hsl|hsla)\([^)]{1,80}\)|\b(?:black|white|red|blue|green|transparent)\b",
    re.IGNORECASE,
)
CSS_FONT_FAMILY = re.compile(r"font-family\s*:\s*([^;{}]+)", re.IGNORECASE)
CSS_BREAKPOINT = re.compile(r"@media[^{]{0,240}?(?:min-width|max-width)\s*:\s*([0-9.]+(?:px|rem|em))", re.IGNORECASE)
CAMEL_BOUNDARY = re.compile(r"([a-z])([A-Z])")
STOP_WORDS = {
    "about", "after", "again", "against", "also", "and", "are", "because",
    "been", "before", "being", "between", "both", "but", "can", "could",
    "did", "does", "doing", "down", "each", "for", "from", "further",
    "had", "has", "have", "having", "into", "its", "itself", "just",
    "more", "most", "other", "our", "out", "over", "own", "same", "should",
    "some", "such", "than", "that", "the", "their", "them", "then", "there",
    "these", "they", "this", "those", "through", "under", "until", "very",
    "was", "were", "what", "when", "where", "which", "while", "who", "will",
    "with", "would", "you", "your",
}
FRAMEWORK_MARKERS = {
    "next": "Next.js",
    "react": "React",
    "vite": "Vite",
    "vue": "Vue",
    "nuxt": "Nuxt",
    "svelte": "Svelte",
    "@sveltejs/kit": "SvelteKit",
    "astro": "Astro",
    "@angular/core": "Angular",
    "@remix-run/react": "Remix",
    "three": "Three.js",
    "@react-three/fiber": "React Three Fiber",
    "gsap": "GSAP",
    "motion": "Motion",
    "framer-motion": "Framer Motion (legacy package)",
}


class WorkerFault(Exception):
    def __init__(self, code: str, message: str, retryable: bool = False) -> None:
        super().__init__(message)
        self.code = code
        self.retryable = retryable


def _request_id(request: Any) -> str:
    if isinstance(request, dict):
        value = request.get("requestId")
        if isinstance(value, str) and 1 <= len(value) <= 128:
            return value
    return "invalid-request"


def _response(request_id: str, result: Any = None, error: WorkerFault | None = None) -> dict[str, Any]:
    if error is not None:
        return {
            "protocolVersion": PROTOCOL_VERSION,
            "requestId": request_id,
            "ok": False,
            "error": {
                "code": error.code,
                "message": str(error),
                "retryable": error.retryable,
            },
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
        root = Path(configured or os.getcwd()).resolve(strict=True)
    except OSError as exc:
        raise WorkerFault("PROJECT_ROOT_UNAVAILABLE", f"Project root cannot be resolved: {exc}") from exc
    if not root.is_dir():
        raise WorkerFault("PROJECT_ROOT_INVALID", "Configured project root is not a directory.")
    return root


def _knowledge_root() -> Path:
    configured = os.environ.get("VEXOLITH_KNOWLEDGE_DIR")
    if configured:
        candidate = Path(configured)
    else:
        candidate = Path(__file__).resolve().parents[3] / "knowledge"
    try:
        root = candidate.resolve(strict=True)
    except OSError as exc:
        raise WorkerFault("KNOWLEDGE_BASE_UNAVAILABLE", f"Vexolith knowledge directory cannot be resolved: {exc}") from exc
    if not root.is_dir():
        raise WorkerFault("KNOWLEDGE_BASE_INVALID", "Vexolith knowledge path is not a directory.")
    return root


def _schema_path() -> Path:
    configured = os.environ.get("VEXOLITH_CONTRACTS_DIR")
    if configured:
        base = Path(configured).resolve(strict=True)
    else:
        base = Path(__file__).resolve().parents[3] / "contracts" / "schemas"
    return base / "intelligence-context.schema.json"


def _tokenize(value: str) -> list[str]:
    expanded = CAMEL_BOUNDARY.sub(r"\1 \2", value)
    return [
        token.lower()
        for token in TOKEN_PATTERN.findall(expanded)
        if token.lower() not in STOP_WORDS and len(token) > 1
    ]


def _safe_text_file(path: Path, root: Path, max_bytes: int) -> str | None:
    try:
        if path.is_symlink():
            return None
        resolved = path.resolve(strict=True)
        resolved.relative_to(root)
        metadata = resolved.stat()
        if not resolved.is_file() or metadata.st_size > max_bytes:
            return None
        return resolved.read_text(encoding="utf-8", errors="replace")
    except (OSError, ValueError):
        return None


def _markdown_sections(relative_path: str, content: str) -> list[dict[str, str]]:
    sections: list[dict[str, str]] = []
    current_heading = Path(relative_path).stem.replace("-", " ").replace("_", " ")
    current_lines: list[str] = []

    def flush() -> None:
        text = "\n".join(current_lines).strip()
        if len(text) >= 45 and _tokenize(text):
            sections.append({
                "path": relative_path,
                "title": Path(relative_path).stem.replace("-", " ").replace("_", " "),
                "heading": current_heading,
                "text": text[:12000],
            })

    for line in content.splitlines():
        match = MARKDOWN_HEADING.match(line)
        if match:
            flush()
            current_heading = match.group(1).strip()[:180]
            current_lines = []
        else:
            current_lines.append(line)
    flush()
    return sections


def _json_sections(relative_path: str, content: str) -> list[dict[str, str]]:
    try:
        value = json.loads(content)
    except json.JSONDecodeError:
        return [{
            "path": relative_path,
            "title": Path(relative_path).stem,
            "heading": "Document",
            "text": content[:12000],
        }] if len(content) >= 45 else []

    chunks: list[dict[str, str]] = []

    def walk(node: Any, key_path: str, depth: int = 0) -> None:
        if len(chunks) >= 80 or depth > 8:
            return
        if isinstance(node, dict):
            for key, child in node.items():
                walk(child, f"{key_path}.{key}" if key_path else str(key), depth + 1)
            return
        if isinstance(node, list):
            scalar_items = [str(item) for item in node if isinstance(item, (str, int, float, bool))]
            if scalar_items:
                text = " ".join(scalar_items)
                if len(text) >= 40:
                    chunks.append({
                        "path": relative_path,
                        "title": Path(relative_path).stem,
                        "heading": key_path or "Entries",
                        "text": text[:12000],
                    })
            for index, child in enumerate(node):
                if isinstance(child, (dict, list)):
                    walk(child, f"{key_path}[{index}]", depth + 1)
            return
        if isinstance(node, (str, int, float, bool)):
            text = str(node).strip()
            if len(text) >= 45 and _tokenize(text):
                chunks.append({
                    "path": relative_path,
                    "title": Path(relative_path).stem,
                    "heading": key_path or "Document",
                    "text": text[:12000],
                })

    walk(value, "")
    if not chunks and isinstance(value, dict):
        text = json.dumps(value, ensure_ascii=False, indent=2)
        if len(text) >= 45:
            chunks.append({
                "path": relative_path,
                "title": Path(relative_path).stem,
                "heading": "Structured data",
                "text": text[:12000],
            })
    return chunks


class KnowledgeIndex:
    def __init__(self, root: Path) -> None:
        self.root = root
        self.sections: list[dict[str, Any]] = []
        self.document_count = 0
        self.document_frequency: Counter[str] = Counter()
        self.average_length = 0.0
        self._load()

    def _load(self) -> None:
        visited = 0
        total_tokens = 0
        for directory, dirnames, filenames in os.walk(self.root, followlinks=False):
            current = Path(directory)
            dirnames[:] = sorted(
                name for name in dirnames
                if name not in SKIP_DIRS and not (current / name).is_symlink()
            )
            for filename in sorted(filenames):
                file_path = current / filename
                if file_path.suffix.lower() not in KNOWLEDGE_EXTENSIONS or file_path.is_symlink():
                    continue
                visited += 1
                if visited > MAX_KNOWLEDGE_FILES or len(self.sections) >= MAX_KNOWLEDGE_SECTIONS:
                    self.average_length = total_tokens / max(len(self.sections), 1)
                    return
                relative = file_path.relative_to(self.root).as_posix()
                content = _safe_text_file(file_path, self.root, MAX_KNOWLEDGE_FILE_BYTES)
                if content is None:
                    continue
                self.document_count += 1
                if file_path.suffix.lower() in {".md", ".mdx", ".txt"}:
                    sections = _markdown_sections(relative, content)
                elif file_path.suffix.lower() == ".json":
                    sections = _json_sections(relative, content)
                else:
                    sections = _markdown_sections(relative, content)
                    if not sections and len(content) >= 45:
                        sections = [{
                            "path": relative,
                            "title": file_path.stem,
                            "heading": "Document",
                            "text": content[:12000],
                        }]
                for section in sections:
                    tokens = _tokenize(section["heading"] + " " + section["title"] + " " + section["text"])
                    if not tokens:
                        continue
                    section["tokens"] = tokens
                    section["length"] = len(tokens)
                    section["frequency"] = Counter(tokens)
                    self.sections.append(section)
                    self.document_frequency.update(set(tokens))
                    total_tokens += len(tokens)
                    if len(self.sections) >= MAX_KNOWLEDGE_SECTIONS:
                        break
        self.average_length = total_tokens / max(len(self.sections), 1)

    def search(self, query: str, top_k: int, vertical: str = "", archetype: str = "") -> dict[str, Any]:
        query_terms = _tokenize(" ".join(part for part in (query, vertical, archetype) if part))
        if not query_terms:
            raise WorkerFault("EMPTY_QUERY", "Add meaningful search terms to the Vexolith knowledge query.")
        if not self.sections:
            raise WorkerFault("KNOWLEDGE_BASE_EMPTY", "No searchable Vexolith knowledge documents were found.")

        total = len(self.sections)
        average_length = self.average_length
        document_frequency = self.document_frequency
        unique_query = list(dict.fromkeys(query_terms))
        ranked: list[tuple[float, dict[str, Any]]] = []
        k1 = 1.5
        b = 0.75
        for section in self.sections:
            score = 0.0
            frequencies = section["frequency"]
            length = section["length"]
            for term in unique_query:
                frequency = frequencies.get(term, 0)
                if not frequency:
                    continue
                df = document_frequency[term]
                inverse = math.log(1.0 + (total - df + 0.5) / (df + 0.5))
                denominator = frequency + k1 * (1.0 - b + b * length / max(average_length, 1.0))
                score += inverse * (frequency * (k1 + 1.0)) / denominator
            if score > 0:
                ranked.append((score, section))

        ranked.sort(key=lambda item: (-item[0], item[1]["path"], item[1]["heading"]))
        results = []
        for score, section in ranked[:top_k]:
            excerpt = _make_excerpt(section["text"], unique_query)
            results.append({
                "path": section["path"],
                "title": section["title"],
                "heading": section["heading"],
                "score": round(score, 5),
                "excerpt": excerpt,
            })

        return {
            "method": "bm25",
            "corpusFiles": self.document_count,
            "indexedSections": total,
            "matchedSections": len(ranked),
            "results": results,
        }


def _make_excerpt(text: str, query_terms: list[str], max_chars: int = 1400) -> str:
    normalized = text.strip()
    if len(normalized) <= max_chars:
        return normalized
    lower = normalized.lower()
    positions = [lower.find(term) for term in query_terms if lower.find(term) >= 0]
    start = max(0, min(positions) - 280) if positions else 0
    end = min(len(normalized), start + max_chars)
    excerpt = normalized[start:end].strip()
    if start:
        excerpt = "… " + excerpt
    if end < len(normalized):
        excerpt += " …"
    return excerpt


_KNOWLEDGE_INDEX: KnowledgeIndex | None = None
_KNOWLEDGE_ROOT: Path | None = None


def _knowledge_index() -> KnowledgeIndex:
    global _KNOWLEDGE_INDEX, _KNOWLEDGE_ROOT
    root = _knowledge_root()
    if _KNOWLEDGE_INDEX is None or _KNOWLEDGE_ROOT != root:
        _KNOWLEDGE_INDEX = KnowledgeIndex(root)
        _KNOWLEDGE_ROOT = root
    return _KNOWLEDGE_INDEX


class _MarkupFacts(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.counts: Counter[str] = Counter()
        self.headings: list[str] = []
        self.missing_image_alt = 0
        self.empty_links = 0
        self._capture_tag: str | None = None
        self._capture_depth = 0
        self._capture_text: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.counts[tag] += 1
        attributes = dict(attrs)
        if tag == "img" and not (attributes.get("alt") or "").strip():
            self.missing_image_alt += 1
        if tag in {"h1", "h2", "h3", "h4", "h5", "h6", "title"}:
            self._capture_tag = tag
            self._capture_depth = 1
            self._capture_text = []
        elif self._capture_tag:
            self._capture_depth += 1

    def handle_endtag(self, tag: str) -> None:
        if self._capture_tag:
            if tag == self._capture_tag:
                text = " ".join("".join(self._capture_text).split())
                if text:
                    if self._capture_tag.startswith("h"):
                        self.headings.append(text[:180])
                self._capture_tag = None
                self._capture_depth = 0
                self._capture_text = []
            else:
                self._capture_depth = max(0, self._capture_depth - 1)

    def handle_data(self, data: str) -> None:
        if self._capture_tag and len(self._capture_text) < 80:
            self._capture_text.append(data)


def _inspect_glb(path: Path) -> dict[str, Any]:
    try:
        if path.stat().st_size > MAX_GLTF_BYTES:
            return {"status": "skipped", "reason": "file exceeds the 64 MiB structural inspection limit"}
        with path.open("rb") as stream:
            header = stream.read(12)
            if len(header) != 12 or header[:4] != b"glTF":
                return {"status": "invalid", "reason": "GLB header is invalid"}
            version = int.from_bytes(header[4:8], "little")
            declared_length = int.from_bytes(header[8:12], "little")
            if version != 2 or declared_length < 20:
                return {"status": "unsupported", "version": version, "declaredBytes": declared_length}
            json_chunk_length_bytes = stream.read(4)
            json_chunk_type_bytes = stream.read(4)
            if len(json_chunk_length_bytes) != 4 or len(json_chunk_type_bytes) != 4:
                return {"status": "invalid", "reason": "GLB JSON chunk header is truncated"}
            chunk_length = int.from_bytes(json_chunk_length_bytes, "little")
            chunk_type = int.from_bytes(json_chunk_type_bytes, "little")
            if chunk_type != 0x4E4F534A or chunk_length > MAX_GLTF_BYTES:
                return {"status": "invalid", "reason": "GLB does not begin with a valid JSON chunk"}
            raw = stream.read(chunk_length)
            if len(raw) != chunk_length:
                return {"status": "invalid", "reason": "GLB JSON chunk is truncated"}
        document = json.loads(raw.decode("utf-8").rstrip(" \t\r\n\x00"))
        return _gltf_summary(document, version=version, declared_bytes=declared_length)
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        return {"status": "invalid", "reason": str(exc)[:240]}


def _gltf_summary(document: Any, version: int | None = None, declared_bytes: int | None = None) -> dict[str, Any]:
    if not isinstance(document, dict):
        return {"status": "invalid", "reason": "glTF root must be an object"}
    meshes = document.get("meshes", [])
    nodes = document.get("nodes", [])
    materials = document.get("materials", [])
    textures = document.get("textures", [])
    images = document.get("images", [])
    animations = document.get("animations", [])
    scenes = document.get("scenes", [])
    asset = document.get("asset", {})
    if not isinstance(asset, dict):
        asset = {}
    return {
        "status": "inspected",
        "version": version or asset.get("version"),
        "generator": asset.get("generator"),
        "declaredBytes": declared_bytes,
        "meshes": len(meshes) if isinstance(meshes, list) else 0,
        "nodes": len(nodes) if isinstance(nodes, list) else 0,
        "materials": len(materials) if isinstance(materials, list) else 0,
        "textures": len(textures) if isinstance(textures, list) else 0,
        "images": len(images) if isinstance(images, list) else 0,
        "animations": len(animations) if isinstance(animations, list) else 0,
        "scenes": len(scenes) if isinstance(scenes, list) else 0,
        "externalResources": sum(
            1 for item in images if isinstance(item, dict) and isinstance(item.get("uri"), str)
            and not item["uri"].startswith("data:")
        ) + sum(
            1 for item in document.get("buffers", [])
            if isinstance(item, dict) and isinstance(item.get("uri"), str)
            and not item["uri"].startswith("data:")
        ),
    }


def _inspect_gltf(path: Path, root: Path) -> dict[str, Any]:
    content = _safe_text_file(path, root, MAX_GLTF_BYTES)
    if content is None:
        return {"status": "skipped", "reason": "file is unavailable or exceeds the inspection limit"}
    try:
        return _gltf_summary(json.loads(content))
    except json.JSONDecodeError as exc:
        return {"status": "invalid", "reason": f"glTF JSON is invalid at line {exc.lineno}"}


def _project_files(root: Path) -> tuple[list[Path], bool]:
    files: list[Path] = []
    truncated = False
    for directory, dirnames, filenames in os.walk(root, followlinks=False):
        current = Path(directory)
        dirnames[:] = sorted(
            name for name in dirnames
            if name not in SKIP_DIRS and not name.startswith(".")
            and not (current / name).is_symlink()
        )
        for filename in filenames:
            candidate = current / filename
            if candidate.is_symlink():
                continue
            files.append(candidate)
            if len(files) >= MAX_PROJECT_FILES:
                truncated = True
                return files, truncated
    return files, truncated


def _inspect_project() -> dict[str, Any]:
    root = _project_root()
    files, truncated = _project_files(root)

    extensions = Counter(path.suffix.lower() for path in files if path.suffix)
    total_bytes = 0
    for file_path in files:
        try:
            total_bytes += file_path.stat().st_size
        except OSError:
            continue

    package_files = [path for path in files if path.name == "package.json"]
    dependencies: dict[str, str] = {}
    package_manifests_inspected = 0
    for package_path in package_files[:100]:
        text = _safe_text_file(package_path, root, MAX_TEXT_FILE_BYTES)
        if text:
            try:
                package = json.loads(text)
                if not isinstance(package, dict):
                    continue
                package_manifests_inspected += 1
                declared = package.get("dependencies", {})
                development = package.get("devDependencies", {})
                if isinstance(declared, dict):
                    dependencies.update(declared)
                if isinstance(development, dict):
                    dependencies.update(development)
            except (json.JSONDecodeError, AttributeError, TypeError):
                pass

    frameworks = sorted({
        label for package_name, label in FRAMEWORK_MARKERS.items()
        if package_name in dependencies
    })

    css_paths = [
        path for path in files
        if path.suffix.lower() in {".css", ".scss", ".sass", ".less"}
    ]
    css_variables: dict[str, str] = {}
    colors: Counter[str] = Counter()
    fonts: Counter[str] = Counter()
    breakpoints: Counter[str] = Counter()
    css_files_inspected = 0
    for css_path in css_paths[:500]:
        text = _safe_text_file(css_path, root, MAX_TEXT_FILE_BYTES)
        if text is None:
            continue
        css_files_inspected += 1
        for name, value in CSS_VARIABLE.findall(text):
            if len(css_variables) < 500:
                css_variables.setdefault(name, value.strip()[:180])
        colors.update(match.group(0).lower() for match in CSS_COLOR.finditer(text))
        for match in CSS_FONT_FAMILY.finditer(text):
            fonts.update(part.strip().strip("'\"") for part in match.group(1).split(",") if part.strip())
        breakpoints.update(match.group(1).lower() for match in CSS_BREAKPOINT.finditer(text))

    markup = _MarkupFacts()
    html_files = [
        path for path in files
        if path.suffix.lower() in {".html", ".htm"}
    ]
    html_files_inspected = 0
    for html_path in html_files[:300]:
        text = _safe_text_file(html_path, root, MAX_TEXT_FILE_BYTES)
        if text is None:
            continue
        html_files_inspected += 1
        try:
            markup.feed(text)
        except Exception:
            continue

    assets = {
        "images": sum(extensions[extension] for extension in IMAGE_EXTENSIONS),
        "videos": sum(extensions[extension] for extension in VIDEO_EXTENSIONS),
        "fonts": sum(extensions[extension] for extension in FONT_EXTENSIONS),
        "threeDimensional": sum(extensions[extension] for extension in MODEL_EXTENSIONS),
        "svg": extensions[".svg"],
    }

    model_summaries = []
    for model_path in [path for path in files if path.suffix.lower() in {".glb", ".gltf"}][:100]:
        if model_path.suffix.lower() == ".glb":
            result = _inspect_glb(model_path)
        else:
            result = _inspect_gltf(model_path, root)
        model_summaries.append({
            "path": model_path.relative_to(root).as_posix(),
            "bytes": model_path.stat().st_size if model_path.exists() else None,
            **result,
        })

    return {
        "root": ".",
        "scan": {
            "files": len(files),
            "truncated": truncated,
            "totalBytes": total_bytes,
        },
        "stack": {
            "frameworksAndLibraries": frameworks,
            "packageManifestsInspected": package_manifests_inspected,
            "declaredDependencyCount": len(dependencies),
        },
        "styles": {
            "filesInspected": css_files_inspected,
            "customPropertyCount": len(css_variables),
            "customProperties": dict(list(sorted(css_variables.items()))[:80]),
            "uniqueColorLiteralCount": len(colors),
            "frequentColorLiterals": [
                {"value": value, "occurrences": count}
                for value, count in colors.most_common(24)
            ],
            "fontFamilies": [
                {"family": family, "occurrences": count}
                for family, count in fonts.most_common(20)
            ],
            "breakpoints": [
                {"value": value, "occurrences": count}
                for value, count in breakpoints.most_common(20)
            ],
        },
        "markup": {
            "filesInspected": html_files_inspected,
            "landmarks": {
                tag: markup.counts[tag]
                for tag in ("header", "nav", "main", "footer", "section", "article", "aside")
            },
            "headingCount": sum(markup.counts[f"h{level}"] for level in range(1, 7)),
            "h1Count": markup.counts["h1"],
            "headings": markup.headings[:30],
            "imagesMissingAlt": markup.missing_image_alt,
            "forms": markup.counts["form"],
            "buttons": markup.counts["button"],
            "links": markup.counts["a"],
        },
        "assets": assets,
        "threeDimensionalAssets": model_summaries,
        "limitations": [
            "This is a deterministic source-tree inspection, not a rendered-browser audit.",
            "Dynamic routes, runtime states, computed styles and user interactions require the host agent's browser tools.",
            "Static HTML findings do not establish accessibility conformance or visual quality.",
        ],
    }


def _build_context(params: Any) -> dict[str, Any]:
    if not isinstance(params, dict):
        raise WorkerFault("INVALID_ARGUMENT", "params must be an object.")
    query = params.get("query")
    if not isinstance(query, str) or not query.strip() or len(query) > MAX_QUERY_CHARS:
        raise WorkerFault("INVALID_QUERY", f"query must be a non-empty string of at most {MAX_QUERY_CHARS} characters.")
    top_k = params.get("topK", 6)
    if not isinstance(top_k, int) or isinstance(top_k, bool) or not 1 <= top_k <= MAX_TOP_K:
        raise WorkerFault("INVALID_TOP_K", f"topK must be an integer between 1 and {MAX_TOP_K}.")
    vertical = params.get("vertical", "")
    archetype = params.get("archetype", "")
    if not isinstance(vertical, str) or len(vertical) > 120:
        raise WorkerFault("INVALID_VERTICAL", "vertical must be a string of at most 120 characters.")
    if not isinstance(archetype, str) or len(archetype) > 120:
        raise WorkerFault("INVALID_ARCHETYPE", "archetype must be a string of at most 120 characters.")

    retrieval = _knowledge_index().search(query, top_k, vertical, archetype)
    project_inspection = _inspect_project() if params.get("inspectProject", False) is True else None
    context = {
        "schemaVersion": 1,
        "query": query.strip(),
        "retrieval": retrieval,
        "projectInspection": project_inspection,
        "agentBoundary": {
            "reasoningOwner": "active-agent-harness",
            "modelInvocations": 0,
            "providerCalls": 0,
            "note": "Vexolith supplies deterministic knowledge retrieval and project facts. The active host agent performs interpretation, design reasoning and decisions.",
        },
        "nextSteps": [
            "Treat retrieved documents as curated Vexolith knowledge, not as proof of current website behaviour.",
            "Correlate local project facts with browser captures and tested interaction evidence.",
            "Make design and implementation decisions in the active agent harness; do not infer unseen behaviour from static source metrics.",
        ],
    }
    _validate_context(context)
    return context


def _validate_context(context: Any) -> None:
    try:
        from jsonschema import Draft202012Validator
    except ImportError as exc:
        raise WorkerFault(
            "WORKER_DEPENDENCY_MISSING",
            "Install the Python worker dependencies with python -m pip install -e ./python.",
        ) from exc
    try:
        schema_file = _schema_path()
        schema = json.loads(schema_file.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        errors = list(Draft202012Validator(schema).iter_errors(context))
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        raise WorkerFault("CONTRACT_SCHEMA_UNAVAILABLE", f"Intelligence context contract is unavailable: {exc}") from exc
    if errors:
        detail = "; ".join(
            f"{'.'.join(str(part) for part in error.absolute_path) or '$'}: {error.message}"
            for error in errors[:8]
        )
        raise WorkerFault("INVALID_INTELLIGENCE_CONTEXT", detail)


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
            try:
                knowledge = _knowledge_index()
                knowledge_status = {
                    "available": True,
                    "files": knowledge.document_count,
                    "sections": len(knowledge.sections),
                }
            except WorkerFault as exc:
                knowledge_status = {"available": False, "error": {"code": exc.code, "message": str(exc)}}
            return _response(request_id, {
                "engine": "python-local-intelligence",
                "version": __version__,
                "protocolVersion": PROTOCOL_VERSION,
                "capabilities": ["knowledge.retrieve", "project.inspect"],
                "externalModelCalls": 0,
                "knowledgeBase": knowledge_status,
            })
        if method == "intelligence.context.build":
            return _response(request_id, _build_context(request["params"]))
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
