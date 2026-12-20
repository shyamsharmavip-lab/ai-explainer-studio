"""Credential-free integration test for worker orchestration (mock provider responses)."""
import os,sys,tempfile,unittest,json,asyncio,importlib
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
class PipelineIntegration(unittest.TestCase):
    def test_worker_manifest_and_sidecars(self):
        old=os.getcwd()
        with tempfile.TemporaryDirectory() as d:
            os.chdir(d)
            try:
                Path("worker/video-engine/src").mkdir(parents=True)
                env={"DURATION":"Auto","GEMINI_API_KEY":"not-a-real-key","VIDEO_SPEED":"1.5","RENDER_FPS":"60","QUALITY":"1080p60","ENABLE_BGM":"false","ENABLE_SFX":"false"}
                with patch.dict(os.environ,env,clear=True),patch.object(sys,"argv",["pipeline.py","test-project","Explain MCP","en-IN-PrabhatNeural","9:16"]):
                    sys.modules.pop("pipeline",None)
                    worker=importlib.import_module("pipeline")
                    scene={"id":"x","scene_template":"kinetic_type","narration":"MCP connects tools","headline_top":"MCP","headline_accent":"TOOLS"}
                    async def synth(text,voice,rate,path):
                        # Non-speech fixture only. Actual duration mocked separately; do not claim a live TTS test.
                        Path(path).write_bytes(b"test fixture")
                        return voice,[{"text":"MCP","offset":0,"duration":5000000},{"text":"connects","offset":5000000,"duration":5000000}]
                    with patch.object(worker.genai,"Client"),patch.object(worker,"research_topic",return_value={"status":"unverified","notes":"","sources":[]}),patch.object(worker,"generate_script_with_retry",return_value={"scenes":[scene],"seo":{"title":"MCP"}}),patch.object(worker,"synthesize_hinglish_male",side_effect=synth),patch.object(worker,"get_audio_duration_sec",return_value=2.0):
                        asyncio.run(worker.run())
                    manifest=json.loads(Path("worker/video-engine/src/manifest.json").read_text())
                    self.assertEqual((manifest["width"],manifest["height"],manifest["fps"]),(1080,1920,60))
                    self.assertEqual(manifest["video_speed"],1.5)
                    self.assertEqual(manifest["scenes"][0]["words"][1]["startFrame"],20)
                    self.assertEqual(manifest["scenes"][0]["durationInFrames"],92)
                    self.assertTrue(Path("worker/video-engine/out/metadata/captions.srt").exists())
                    self.assertFalse(manifest["enable_bgm"])
            finally:
                os.chdir(old)
                sys.modules.pop("pipeline",None)
