import os,sys,tempfile,unittest,json
from pathlib import Path
from types import SimpleNamespace as Obj
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import dispatch,research
class DispatchResearchTests(unittest.TestCase):
    def test_private_full_prompt(self):
        text="हिंदी "+("word "*18000)
        with tempfile.TemporaryDirectory() as d:
            old=os.getcwd();os.chdir(d)
            try:
                env={"TOPIC":"@storage:id-1/prompt.txt","PROJECT_ID":"id-1","SUPABASE_SERVICE_KEY":"test-only","SUPABASE_URL":"https://example.invalid","GITHUB_ENV":str(Path(d)/"env"),"CONFIG_JSON":json.dumps({"scriptMode":"manual","quality":"1080p60","videoSpeed":1.4,"voiceSpeed":.9,"enableBgm":False,"voiceProfile":"premium-ai-explainer","avatarStyle":"immersive","avatarOutfit":"professional","avatarWalking":False,"avatarCinematicCamera":False,"universe":{"style":"hybrid","lighting":"neon","intensity":35}})}
                mock=Obj(content=text.encode(),raise_for_status=lambda:None)
                with patch.dict(os.environ,env,clear=True),patch("dispatch.requests.get",return_value=mock) as get:
                    dispatch.main()
                    self.assertIn("/video-prompts/id-1/prompt.txt",get.call_args.args[0])
                self.assertEqual(Path("worker/.cache/prompt.txt").read_text(),text)
                config=Path("env").read_text()
                for expected in ("SCRIPT_MODE=manual","RENDER_FPS=60","VIDEO_SPEED=1.4","VOICE_SPEED=0.9","ENABLE_BGM=false","VOICE_PROFILE=premium-ai-explainer","AVATAR_STYLE=immersive","AVATAR_OUTFIT=professional","AVATAR_WALKING=false","AVATAR_CINEMATIC_CAMERA=false"):self.assertIn(expected,config)
                self.assertIn('"style":"hybrid"',config)
                self.assertIn('"intensity":35',config)
            finally:os.chdir(old)
    def test_wrong_project_rejected(self):
        with patch.dict(os.environ,{"TOPIC":"@storage:other/prompt.txt","PROJECT_ID":"id-1"},clear=True),patch("dispatch.requests.get") as get:
            with self.assertRaises(ValueError):dispatch.main()
            get.assert_not_called()
    def test_grounding_sources(self):
        response=Obj(text="Verified notes",candidates=[Obj(grounding_metadata=Obj(grounding_chunks=[Obj(web=Obj(uri="https://docs.example.invalid",title="Docs",domain="example.invalid"))]))])
        with patch.dict(os.environ,{"RESEARCH_ENABLED":"true"}):
            result=research.research_topic(Obj(models=Obj(generate_content=lambda **kw:response)),"MCP")
        self.assertEqual(result["status"],"grounded")
        self.assertEqual(result["sources"][0]["title"],"Docs")
    def test_disabled(self):
        with patch.dict(os.environ,{"RESEARCH_ENABLED":"false"}):
            self.assertEqual(research.research_topic(None,"MCP")["status"],"disabled")

    def test_adventure_dispatch(self):
        with tempfile.TemporaryDirectory() as d:
            old=os.getcwd();os.chdir(d)
            try:
                env={"TOPIC":"Explain Apex","PROJECT_ID":"adventure-demo","GITHUB_ENV":str(Path(d)/"env"),"CONFIG_JSON":json.dumps({"universe":{"style":"detective-bug-hunter","motion":"immersive","intensity":75},"avatarStyle":"immersive"})}
                with patch.dict(os.environ,env,clear=True):
                    dispatch.main()
                cfg=dict(line.split("=",1) for line in Path("env").read_text().splitlines())
                self.assertEqual(json.loads(cfg["UNIVERSE_CONFIG"])["style"],"detective-bug-hunter")
                self.assertEqual(json.loads(cfg["UNIVERSE_CONFIG"])["intensity"],75)
                self.assertEqual(cfg["AVATAR_STYLE"],"immersive")
            finally:os.chdir(old)
