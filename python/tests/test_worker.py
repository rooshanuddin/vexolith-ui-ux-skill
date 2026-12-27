import json
import os
import struct
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import vexolith_intelligence.worker as worker


class WorkerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name).resolve()
        self.knowledge = self.root / "knowledge"
        self.knowledge.mkdir()
        (self.knowledge / "spatial-discovery.md").write_text(
            "# Property navigation\n\n"
            "Spatial discovery helps property visitors explore a real estate location, "
            "inspect the relationship between rooms, understand a floor plan, and navigate "
            "a property through a spatial walkthrough rather than a flat list of listing cards.\n",
            encoding="utf-8",
        )
        self.contracts = self.root / "contracts"
        self.contracts.mkdir()
        self._write_context_schema()
        worker._KNOWLEDGE_INDEX = None
        worker._KNOWLEDGE_ROOT = None

    def tearDown(self):
        worker._KNOWLEDGE_INDEX = None
        worker._KNOWLEDGE_ROOT = None
        self.temp.cleanup()

    def _write_context_schema(self):
        repo_root = Path(__file__).resolve().parents[2]
        schema = repo_root / "contracts" / "schemas" / "intelligence-context.schema.json"
        if schema.exists():
            (self.contracts / "intelligence-context.schema.json").write_text(
                schema.read_text(encoding="utf-8"), encoding="utf-8"
            )
            return
        # Isolated tests may be run against an installed wheel without repository contracts.
        minimal = {
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "type": "object",
            "required": ["schemaVersion", "query", "retrieval", "projectInspection", "agentBoundary", "nextSteps"],
        }
        (self.contracts / "intelligence-context.schema.json").write_text(
            json.dumps(minimal), encoding="utf-8"
        )

    def _environment(self, extra=None):
        values = {
            "VEXOLITH_PROJECT_ROOT": str(self.root),
            "VEXOLITH_KNOWLEDGE_DIR": str(self.knowledge),
            "VEXOLITH_CONTRACTS_DIR": str(self.contracts),
        }
        if extra:
            values.update(extra)
        return patch.dict(os.environ, values, clear=True)

    def test_health_is_local_and_does_not_require_any_model_provider(self):
        with self._environment():
            response = worker.handle_request({
                "protocolVersion": "1",
                "requestId": "health-1",
                "method": "health",
                "params": {},
            })
        self.assertTrue(response["ok"])
        result = response["result"]
        self.assertEqual(result["engine"], "python-local-intelligence")
        self.assertEqual(result["externalModelCalls"], 0)
        self.assertNotIn("providerConfigured", result)
        self.assertIn("knowledge.retrieve", result["capabilities"])

    def test_knowledge_retrieval_returns_ranked_local_vexolith_content(self):
        with self._environment():
            response = worker.handle_request({
                "protocolVersion": "1",
                "requestId": "context-1",
                "method": "intelligence.context.build",
                "params": {
                    "query": "spatial discovery real estate property walkthrough",
                    "vertical": "real estate",
                    "archetype": "spatial exploration",
                    "topK": 4,
                    "inspectProject": False,
                },
            })
        self.assertTrue(response["ok"], response.get("error"))
        result = response["result"]
        self.assertEqual(result["retrieval"]["method"], "bm25")
        self.assertEqual(result["retrieval"]["results"][0]["path"], "spatial-discovery.md")
        self.assertEqual(result["agentBoundary"]["reasoningOwner"], "active-agent-harness")
        self.assertEqual(result["agentBoundary"]["modelInvocations"], 0)
        self.assertEqual(result["agentBoundary"]["providerCalls"], 0)
        self.assertIsNone(result["projectInspection"])

    def test_project_inspection_extracts_stack_tokens_markup_and_glb_facts(self):
        (self.root / "package.json").write_text(json.dumps({
            "dependencies": {"react": "19.0.0", "vite": "6.0.0", "three": "0.180.0"}
        }), encoding="utf-8")
        source = self.root / "src"
        source.mkdir()
        (source / "styles.css").write_text(
            ":root { --color-primary: #123456; --space-md: 1rem; }\n"
            "body { font-family: 'Sora', sans-serif; color: #123456; }\n"
            "@media (min-width: 48rem) { main { display: grid; } }\n",
            encoding="utf-8",
        )
        public = self.root / "public"
        public.mkdir()
        (public / "index.html").write_text(
            "<html><body><header>Header</header><nav>Nav</nav>"
            "<main><h1>Spatial property discovery</h1>"
            "<img src='home.webp'><section><h2>Explore rooms</h2></section>"
            "<button>Explore</button></main><footer>Footer</footer></body></html>",
            encoding="utf-8",
        )
        model_dir = self.root / "public" / "models"
        model_dir.mkdir()
        model_json = json.dumps({
            "asset": {"version": "2.0", "generator": "unit-test"},
            "meshes": [{}],
            "nodes": [{}, {}],
            "materials": [{}],
            "textures": [],
            "images": [],
            "animations": [{}],
            "scenes": [{}],
        }).encode("utf-8")
        while len(model_json) % 4:
            model_json += b" "
        glb = (
            b"glTF"
            + struct.pack("<II", 2, 12 + 8 + len(model_json))
            + struct.pack("<II", len(model_json), 0x4E4F534A)
            + model_json
        )
        (model_dir / "house.glb").write_bytes(glb)

        with self._environment():
            response = worker.handle_request({
                "protocolVersion": "1",
                "requestId": "project-1",
                "method": "intelligence.context.build",
                "params": {
                    "query": "property spatial discovery",
                    "topK": 3,
                    "inspectProject": True,
                },
            })
        self.assertTrue(response["ok"], response.get("error"))
        inspection = response["result"]["projectInspection"]
        self.assertIn("React", inspection["stack"]["frameworksAndLibraries"])
        self.assertIn("Three.js", inspection["stack"]["frameworksAndLibraries"])
        self.assertGreaterEqual(inspection["styles"]["customPropertyCount"], 2)
        self.assertEqual(inspection["markup"]["h1Count"], 1)
        self.assertEqual(inspection["markup"]["imagesMissingAlt"], 1)
        self.assertEqual(inspection["threeDimensionalAssets"][0]["meshes"], 1)
        self.assertEqual(inspection["threeDimensionalAssets"][0]["animations"], 1)
        self.assertTrue(inspection["limitations"])

    def test_empty_query_is_rejected_without_provider_fallback(self):
        with self._environment():
            response = worker.handle_request({
                "protocolVersion": "1",
                "requestId": "empty-query",
                "method": "intelligence.context.build",
                "params": {"query": "   "},
            })
        self.assertFalse(response["ok"])
        self.assertEqual(response["error"]["code"], "INVALID_QUERY")

    def test_unsupported_method_is_reported_explicitly(self):
        with self._environment():
            response = worker.handle_request({
                "protocolVersion": "1",
                "requestId": "unknown",
                "method": "intelligence.reference.analyze",
                "params": {},
            })
        self.assertFalse(response["ok"])
        self.assertEqual(response["error"]["code"], "METHOD_NOT_SUPPORTED")

    def test_protocol_version_is_enforced(self):
        response = worker.handle_request({
            "protocolVersion": "2",
            "requestId": "bad-version",
            "method": "health",
            "params": {},
        })
        self.assertFalse(response["ok"])
        self.assertEqual(response["error"]["code"], "PROTOCOL_VERSION_UNSUPPORTED")


if __name__ == "__main__":
    unittest.main()
