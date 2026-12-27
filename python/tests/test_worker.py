import hashlib
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from vexolith_intelligence.worker import (
    WorkerFault,
    _safe_image_artifact,
    _validate_reference_params,
    handle_request,
)


class WorkerTests(unittest.TestCase):
    def test_health_does_not_require_provider_credentials(self):
        with patch.dict(os.environ, {}, clear=True):
            response = handle_request({
                "protocolVersion": "1",
                "requestId": "health-1",
                "method": "health",
                "params": {},
            })
        self.assertTrue(response["ok"])
        self.assertFalse(response["result"]["providerConfigured"])
        self.assertEqual(response["result"]["engine"], "python")

    def test_reference_analysis_requires_configured_provider(self):
        with patch.dict(os.environ, {}, clear=True):
            response = handle_request({
                "protocolVersion": "1",
                "requestId": "analysis-1",
                "method": "intelligence.reference.analyze",
                "params": {
                    "business": {
                        "name": "Example Studio",
                        "category": "architecture",
                        "offering": "Residential architecture",
                        "audience": "Homeowners",
                        "objective": "Generate qualified enquiries",
                    },
                    "references": [{
                        "id": "ref-1",
                        "url": "https://example.com",
                        "evidenceStatus": "observed",
                        "observations": ["The page presents a project portfolio."],
                    }],
                },
            })
        self.assertFalse(response["ok"])
        self.assertEqual(response["error"]["code"], "PROVIDER_NOT_CONFIGURED")

    def test_rejects_reference_record_without_evidence(self):
        params = {
            "business": {
                "name": "Example Studio",
                "category": "architecture",
                "offering": "Residential architecture",
                "audience": "Homeowners",
                "objective": "Generate enquiries",
            },
            "references": [{
                "id": "ref-1",
                "evidenceStatus": "unavailable",
                "observations": [],
            }],
        }
        with self.assertRaises(WorkerFault) as raised:
            _validate_reference_params(params)
        self.assertEqual(raised.exception.code, "NO_USABLE_EVIDENCE")

    def test_image_artifact_requires_matching_hash_and_rejects_traversal(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp).resolve()
            data = b"\x89PNG\r\n\x1a\nunit-test-image"
            (root / "capture.png").write_bytes(data)
            digest = hashlib.sha256(data).hexdigest()
            with patch.dict(os.environ, {"VEXOLITH_PROJECT_ROOT": str(root)}):
                path, media_type, encoded = _safe_image_artifact(
                    root,
                    {"path": "capture.png", "sha256": digest, "mediaType": "image/png"},
                )
                self.assertEqual(path, "capture.png")
                self.assertEqual(media_type, "image/png")
                self.assertTrue(encoded)
                with self.assertRaises(WorkerFault) as raised:
                    _safe_image_artifact(
                        root,
                        {"path": "../capture.png", "sha256": digest, "mediaType": "image/png"},
                    )
                self.assertEqual(raised.exception.code, "INVALID_EVIDENCE_PATH")

    def test_protocol_version_is_enforced(self):
        response = handle_request({
            "protocolVersion": "2",
            "requestId": "bad-version",
            "method": "health",
            "params": {},
        })
        self.assertFalse(response["ok"])
        self.assertEqual(response["error"]["code"], "PROTOCOL_VERSION_UNSUPPORTED")


if __name__ == "__main__":
    unittest.main()
