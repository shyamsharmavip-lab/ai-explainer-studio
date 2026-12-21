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
                    with patch.object(worker.genai,"Client"),patch.object(worker,"research_topic",return_value={"status":"unverified","notes":"","sources":[]}),patch.object(worker,"generate_script_with_retry",return_value={"scenes":[scene],"seo":{"title":"MCP"}}),patch.object(worker,"synthesize_hinglish_male",side_effect=synth),patch.object(worker,"get_audio_duration_sec",return_value=2.0),patch.object(worker,"speech_envelope",return_value=[0,.8,0]):
                        asyncio.run(worker.run())
                    manifest=json.loads(Path("worker/video-engine/src/manifest.json").read_text())
                    self.assertEqual((manifest["width"],manifest["height"],manifest["fps"]),(1080,1920,60))
                    self.assertEqual(manifest["video_speed"],1.5)
                    self.assertEqual(manifest["scenes"][0]["words"][1]["startFrame"],20)
                    self.assertEqual(manifest["scenes"][0]["durationInFrames"],92)
                    self.assertTrue(Path("worker/video-engine/out/metadata/captions.srt").exists())
                    self.assertFalse(manifest["enable_bgm"])
                    self.assertEqual(manifest["avatar"]["presence"],60)
                    self.assertEqual(manifest["avatar"]["style"],"immersive")
                    self.assertEqual(manifest["avatar"]["outfit"],"adaptive")
                    self.assertTrue(manifest["avatar"]["walking"])
                    self.assertTrue(manifest["avatar"]["cinematic_camera"])
                    self.assertEqual(manifest["storyboard_version"],"3.9")
                    self.assertEqual(manifest["universe"]["style"],"colorful-hybrid")
                    self.assertEqual(manifest["scenes"][0]["universe_style"],"space-carnival")
                    self.assertEqual(manifest["voice_profile"],"Indian Tech Mentor")
                    self.assertEqual(manifest["voice_pitch"],"-3Hz")
                    self.assertEqual(manifest["scenes"][0]["speech_envelope"],[0,.8,0])
            finally:
                os.chdir(old)
                sys.modules.pop("pipeline",None)

    def test_duration_mismatch_continues_after_retry(self):
        old=os.getcwd()
        with tempfile.TemporaryDirectory() as d:
            os.chdir(d)
            try:
                Path("worker/video-engine/src").mkdir(parents=True)
                env={"DURATION":"60s","GEMINI_API_KEY":"mock","AVATAR_STYLE":"none"}
                with patch.dict(os.environ,env,clear=True),patch.object(sys,"argv",["pipeline.py","test","Explain Apex","en-IN-PrabhatNeural","9:16"]):
                    sys.modules.pop("pipeline",None)
                    w=importlib.import_module("pipeline")
                    def plan(*args):
                        return {"scenes":[{"id":"x","scene_template":"kinetic_type","narration":"Apex example","headline_top":"Apex","headline_accent":"Code"}],"seo":{"title":"Apex"}}
                    async def synth(text,voice,rate,path):
                        Path(path).write_bytes(b"mock")
                        return voice,[{"text":"Apex","offset":0,"duration":5000000}]
                    with patch.object(w.genai,"Client"),patch.object(w,"research_topic",return_value={"notes":"","sources":[]}),patch.object(w,"generate_script_with_retry",side_effect=plan) as gen,patch.object(w,"synthesize_hinglish_male",side_effect=synth),patch.object(w,"get_audio_duration_sec",side_effect=[20,25]),patch("sound_design.generate_assets"):
                        asyncio.run(w.run())
                        self.assertEqual(gen.call_count,2)
                    m=json.loads(Path("worker/video-engine/src/manifest.json").read_text())
                    self.assertIn("duration_warning",m)
                    self.assertEqual(m["target_duration_seconds"],60)
                    self.assertFalse(m["avatar"]["style"]=="3d")
                    self.assertTrue(Path("worker/video-engine/out/metadata/captions.srt").exists())
            finally:
                os.chdir(old)
                sys.modules.pop("pipeline",None)
