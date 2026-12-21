"""Deterministic outage, provider protocol, cache and manual-mode regressions; no credentials/network."""
import asyncio,contextlib,importlib,io,json,os,sys,tempfile,time,unittest
from pathlib import Path
from types import SimpleNamespace as Obj
from unittest.mock import patch,Mock
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from pydantic import BaseModel
from google.genai import errors
from ai_providers import (Router,Target,ProviderProblem,GenerationError,configured_targets,sdk_options,
    classify,_openai,_anthropic,_gemini)
from script_checkpoint import ScriptCheckpoint,fingerprint
from manual_script import parse_manual

class TinyPlan(BaseModel):
    text:str

class RoutingTests(unittest.TestCase):
    def router(self,targets,**kwargs):
        return Router(targets,budget=12,request_timeout=3,sleep=lambda _:None,random_uniform=lambda a,b:0,**kwargs)

    def test_real_sdk_503_rotates_before_retry(self):
        calls=[]
        def fail(*_):
            calls.append("a");raise errors.ServerError(503,{"error":{"code":503,"message":"private details","status":"UNAVAILABLE"}})
        def ok(*_):calls.append("b");return '{"text":"ok"}'
        r=self.router([Target("gemini","model-a",fail),Target("gemini","model-b",ok)])
        self.assertEqual(r.generate("private prompt",TinyPlan),{"text":"ok"})
        self.assertEqual(calls,["a","b"]);self.assertEqual(r.last_success["model"],"model-b")
        self.assertEqual(r.failures[0]["status"],503)
        self.assertEqual(r.generate("next chunk",TinyPlan),{"text":"ok"})
        self.assertEqual(calls,["a","b","b"])
        self.assertEqual(sdk_options(2.5).timeout,2500);self.assertEqual(sdk_options(2.5).retry_options.attempts,1)

    def test_all_overloaded_two_pass_cap_and_safe_error(self):
        f=Mock(side_effect=ProviderProblem("overloaded",503))
        r=self.router([Target("gemini","one",f),Target("gemini","two",f)])
        with self.assertRaisesRegex(GenerationError,"503.*overloaded"):r.generate("secret prompt",TinyPlan)
        self.assertEqual(f.call_count,4)

    def test_auth_skip_and_404_skip(self):
        auth=Mock(side_effect=ProviderProblem("authentication_or_permission",401))
        skip=Mock()
        gone=Mock(side_effect=ProviderProblem("model_not_available",404))
        ok=Mock(return_value={"text":"fallback"})
        r=self.router([Target("gemini","a",auth),Target("gemini","b",skip),Target("openai","gone",gone),Target("anthropic","good",ok)])
        self.assertEqual(r.generate("x",TinyPlan),{"text":"fallback"})
        skip.assert_not_called();gone.assert_called_once();ok.assert_called_once()

    def test_rate_limit_long_retry_after_not_retried(self):
        target=Mock(side_effect=ProviderProblem("rate_limited",429,600))
        with self.assertRaisesRegex(GenerationError,"429.*rate limits"):self.router([Target("gemini","a",target)]).generate("x")
        target.assert_called_once()

    def test_invalid_schema_uses_next_model(self):
        r=self.router([Target("gemini","a",lambda *_:'{"wrong":4}'),Target("gemini","b",lambda *_:'{"text":"valid"}')])
        self.assertEqual(r.generate("x",TinyPlan),{"text":"valid"})
        self.assertEqual(r.failures[0]["category"],"invalid_output")

    def test_explicit_refusal_not_routed_around(self):
        other=Mock()
        def refusal(*_):raise ProviderProblem("refused")
        with self.assertRaisesRegex(GenerationError,"declined"):self.router([Target("gemini","a",refusal),Target("openai","b",other)]).generate("x",TinyPlan)
        other.assert_not_called()

    @unittest.skipUnless(hasattr(__import__("signal"),"setitimer"),"Linux hard deadline")
    def test_hard_deadline_interrupts_hung_call(self):
        start=time.monotonic()
        def hung(*_):time.sleep(2);return "not reached"
        r=Router([Target("gemini","a",hung)],budget=.15,request_timeout=.08,sleep=lambda _:None)
        with self.assertRaises(GenerationError):r.generate("x")
        self.assertLess(time.monotonic()-start,.6)
        self.assertEqual(r.failures[0]["category"],"timeout")

    def test_shared_budget_and_reset_for_revision(self):
        now=[0]
        def call(p,s,timeout):now[0]+=2;return "ok"
        r=Router([Target("gemini","a",call)],budget=3,request_timeout=3,clock=lambda:now[0],sleep=lambda _:None)
        self.assertEqual(r.generate("summary"),"ok")
        now[0]=4
        with self.assertRaisesRegex(GenerationError,"deadline"):r.generate("plan")
        r.reset_budget();self.assertEqual(r.generate("revision"),"ok")

    def test_alternate_providers_explicit_opt_in_and_dedup(self):
        env={"GEMINI_MODELS":"models/gemini-a,gemini-a,gemini-b","OPENAI_API_KEY":"private-test-key","OPENAI_MODEL":"test-openai","ANTHROPIC_API_KEY":"private-test-key","ANTHROPIC_MODEL":"test-claude"}
        with patch.dict(os.environ,env,clear=True):
            self.assertEqual([(t.provider,t.model) for t in configured_targets(object())],[("gemini","gemini-a"),("gemini","gemini-b")])
            os.environ["AI_FALLBACK_PROVIDERS"]="openai,anthropic,openai"
            self.assertEqual([t.provider for t in configured_targets(None)],["openai","anthropic"])

    def test_openai_protocol_and_local_schema(self):
        response=Obj(status_code=200,headers={},json=lambda:{"choices":[{"finish_reason":"stop","message":{"content":'{"text":"OpenAI"}'}}]})
        with patch("ai_providers.requests.post",return_value=response) as call:
            r=self.router([Target("openai","test-model",lambda p,s,t:_openai("test-key","test-model",p,s,t))])
            self.assertEqual(r.generate("teach MCP",TinyPlan),{"text":"OpenAI"})
            args=call.call_args
            self.assertEqual(args.args[0],"https://api.openai.com/v1/chat/completions")
            self.assertEqual(args.kwargs["json"]["response_format"],{"type":"json_object"})
            self.assertFalse(args.kwargs["json"]["store"])
            self.assertLessEqual(args.kwargs["timeout"][1],3)

    def test_claude_tool_schema_and_local_validation(self):
        response=Obj(status_code=200,headers={},json=lambda:{"stop_reason":"tool_use","content":[{"type":"tool_use","name":"submit_video_plan","input":{"text":"Claude"}}]})
        with patch("ai_providers.requests.post",return_value=response) as call:
            r=self.router([Target("anthropic","test-model",lambda p,s,t:_anthropic("test-key","test-model",p,s,t))])
            self.assertEqual(r.generate("teach Apex",TinyPlan),{"text":"Claude"})
            args=call.call_args
            self.assertEqual(args.args[0],"https://api.anthropic.com/v1/messages")
            self.assertEqual(args.kwargs["json"]["tool_choice"]["name"],"submit_video_plan")
            self.assertIn("properties",args.kwargs["json"]["tools"][0]["input_schema"])

    def test_actual_gemini_sdk_transport_does_not_retry_503_internally(self):
        # Real SDK serialization/HTTP handling, mocked transport only.
        from google import genai
        import httpx2
        seen=[]
        def transport(req):
            seen.append((str(req.url),json.loads(req.content)))
            if "model-one" in str(req.url):
                return httpx2.Response(503,json={"error":{"code":503,"message":"simulated","status":"UNAVAILABLE"}})
            return httpx2.Response(200,json={"candidates":[{"content":{"role":"model","parts":[{"text":'{"text":"valid"}'}]},"finishReason":"STOP"}]})
        options=sdk_options(3)
        options.httpx_client=httpx2.Client(transport=httpx2.MockTransport(transport),trust_env=False)
        options.httpx_async_client=httpx2.AsyncClient(transport=httpx2.MockTransport(transport),trust_env=False)
        g=genai.Client(api_key="test-key",http_options=options)
        try:
            r=self.router([Target("gemini",m,lambda p,s,t,m=m:_gemini(g,m,p,s,t)) for m in ("model-one","model-two")])
            self.assertEqual(r.generate("example",TinyPlan),{"text":"valid"})
            self.assertEqual(len(seen),2)
            self.assertIn("model-one",seen[0][0]);self.assertIn("model-two",seen[1][0])
            self.assertEqual(seen[1][1]["generationConfig"]["responseMimeType"],"application/json")
        finally:g.close()
    def test_gemini_sdk_config_and_refusal(self):
        c=Obj(models=Obj(generate_content=Mock(return_value=Obj(text='{"text":"ok"}',candidates=[]))))
        self.assertEqual(_gemini(c,"gemini-test","prompt",TinyPlan,3),'{"text":"ok"}')
        kw=c.models.generate_content.call_args.kwargs
        self.assertEqual(kw["config"]["response_schema"],TinyPlan)
        self.assertEqual(kw["config"]["http_options"].retry_options.attempts,1)
        c.models.generate_content.return_value=Obj(candidates=[Obj(finish_reason="SAFETY")])
        with self.assertRaises(ProviderProblem):_gemini(c,"gemini-test","prompt",TinyPlan,2)

class CheckpointTests(unittest.TestCase):
    def test_private_remote_recovery_new_runner_and_isolation(self):
        remote={}
        def post(url,**kw):
            remote[url.split("/video-metadata/")[1]]=kw["data"];return Obj(ok=True)
        def get(url,**kw):
            data=remote.get(url.split("/video-metadata/")[1])
            return Obj(status_code=200 if data else 404,content=data or b"")
        with tempfile.TemporaryDirectory() as d,patch.dict(os.environ,{"SUPABASE_URL":"https://example.invalid","SUPABASE_SERVICE_KEY":"test-only"},clear=True),patch("script_checkpoint.requests.post",side_effect=post),patch("script_checkpoint.requests.get",side_effect=get) as reads:
            key=fingerprint("prompt",{"duration":"30s"})
            c=ScriptCheckpoint("project-a",key,Path(d,"runner1"))
            c.put("plan",{"text":"valid"})
            v=lambda x:TinyPlan.model_validate(x).model_dump()
            self.assertEqual(ScriptCheckpoint("project-a",key,Path(d,"runner2")).get("plan",v),{"text":"valid"})
            self.assertIn("/authenticated/video-metadata/project-a/checkpoints/",reads.call_args.args[0])
            self.assertIsNone(ScriptCheckpoint("project-b",key,Path(d,"runner3")).get("plan",v))
            self.assertIsNone(ScriptCheckpoint("project-a",fingerprint("changed prompt"),Path(d,"runner4")).get("plan",v))
    def test_corrupt_local_cache_is_ignored_and_disabled_cache_no_writes(self):
        with tempfile.TemporaryDirectory() as d,patch.dict(os.environ,{},clear=True):
            c=ScriptCheckpoint("project",fingerprint("x"),d)
            c.put("plan",{"text":"yes"})
            next(c.root.glob("*.json")).write_text("invalid JSON")
            self.assertIsNone(c.get("plan",lambda x:x))
            os.environ["SCRIPT_CACHE_ENABLED"]="false"
            c=ScriptCheckpoint("other",fingerprint("x"),d);c.put("plan",{"text":"no"})
            self.assertFalse(c.root.exists())

class ManualTests(unittest.TestCase):
    def test_plain_exact_narration_and_scene_delimiters(self):
        scenes,_=parse_manual("पहला technical example.\n\nअब API समझें।\n---\nThird scene.")
        self.assertEqual([s["narration"] for s in scenes],["पहला technical example.","अब API समझें।","Third scene."])
        self.assertEqual(scenes[0]["phase"],"HOOK")
    def test_json_preserves_visuals_and_ignores_untrusted_audio_paths(self):
        scenes,seo=parse_manual(json.dumps({"scenes":[{"narration":"Apex code.","scene_template":"floating_code_studio","code_lines":["List<Account> a;"],"audioFile":"../unsafe.mp3","durationInFrames":900}],"seo":{"title":"Apex"}}))
        self.assertEqual(scenes[0]["code_lines"],["List<Account> a;"])
        self.assertNotIn("audioFile",scenes[0]);self.assertNotIn("durationInFrames",scenes[0])
        self.assertEqual(seo["title"],"Apex")
    def test_manual_invalid_and_no_truncation(self):
        for raw in ('{"scenes":[]}',"x"*5001,'{"scenes":[{"narration":"Hi","scene_template":"bad"}]}'):
            with self.assertRaises(GenerationError):parse_manual(raw)

class IntegrationTests(unittest.TestCase):
    @contextlib.contextmanager
    def pipeline(self,prompt,env):
        old=os.getcwd()
        with tempfile.TemporaryDirectory() as d,patch.dict(os.environ,env,clear=True),patch.object(sys,"argv",["pipeline.py","project-recovery",prompt,"en-IN-PrabhatNeural","9:16"]):
            os.chdir(d)
            Path("worker/video-engine/src").mkdir(parents=True)
            sys.modules.pop("pipeline",None)
            try:yield importlib.import_module("pipeline")
            finally:os.chdir(old);sys.modules.pop("pipeline",None)
    @staticmethod
    async def synth(text,voice,rate,path):
        Path(path).write_bytes(b"test audio fixture")
        return voice,[{"text":text.split()[0],"offset":0,"duration":10000000}]
    @contextlib.contextmanager
    def audio(self,w):
        with patch.object(w,"synthesize_hinglish_male",side_effect=self.synth),patch.object(w,"get_audio_duration_sec",return_value=2.0),patch.object(w,"speech_envelope",return_value=[0,.5,0]),patch("sound_design.generate_assets"):
            yield
    def test_manual_pipeline_no_ai_no_rewrite(self):
        text="Salesforce समझें।\n\nLead से Opportunity बनती है।"
        with self.pipeline(text,{"SCRIPT_MODE":"manual","DURATION":"30s"}) as w,self.audio(w),patch.object(w.genai,"Client",side_effect=AssertionError("must not call")) as gemini,patch.object(w,"research_topic",side_effect=AssertionError("must not research")),patch.object(w,"generate_script_with_retry",side_effect=AssertionError("must not generate")):
            asyncio.run(w.run())
            m=json.loads(Path("worker/video-engine/src/manifest.json").read_text())
            self.assertEqual([s["narration"] for s in m["scenes"]],text.split("\n\n"))
            self.assertEqual(m["script_generation"]["provider"],"manual")
            self.assertEqual(m["studio_version"],"3.11.0")
            self.assertIn("without rewriting",m["duration_warning"])
            self.assertEqual(m["avatar"]["style"],"immersive");gemini.assert_not_called()
    def test_retry_after_tts_failure_reuses_validated_plan(self):
        with self.pipeline("Explain a technical topic",{"GEMINI_API_KEY":"test","DURATION":"Auto"}) as w:
            full=w.make_manual_plan("Technical narration.",1080,1920)
            with patch.object(w.genai,"Client"),patch.object(w,"research_topic",return_value={"status":"unverified","notes":"","sources":[]}),patch.object(w,"generate_script_with_retry",return_value=full) as gen,patch.object(w,"synthesize_hinglish_male",side_effect=GenerationError("TTS unavailable")):
                with self.assertRaisesRegex(GenerationError,"TTS unavailable"):asyncio.run(w.run())
                gen.assert_called_once()
                self.assertTrue(list(Path("worker/.cache/scripts/project-recovery").glob("*.json")))
                self.assertIn("TTS unavailable",Path("worker/.cache/job_error.txt").read_text())
            with self.audio(w),patch.object(w.genai,"Client"),patch.object(w,"research_topic",side_effect=AssertionError("cached")),patch.object(w,"generate_script_with_retry",side_effect=AssertionError("cached")):
                asyncio.run(w.run())
                manifest=json.loads(Path("worker/video-engine/src/manifest.json").read_text())
                self.assertTrue(manifest["script_generation"]["checkpoint_hit"])
                self.assertFalse(Path("worker/.cache/job_error.txt").exists())
    def test_failed_duration_revision_keeps_first_good_audio_and_plan(self):
        with self.pipeline("Explain a technical topic",{"GEMINI_API_KEY":"test","DURATION":"30s"}) as w,self.audio(w),patch.object(w.genai,"Client"),patch.object(w,"research_topic",return_value={"status":"unverified","notes":"","sources":[]}):
            full=w.make_manual_plan("First good narration.",1080,1920)
            with patch.object(w,"generate_script_with_retry",side_effect=[full,GenerationError("503 unavailable")]) as gen:
                asyncio.run(w.run())
                self.assertEqual(gen.call_count,2)
                m=json.loads(Path("worker/video-engine/src/manifest.json").read_text())
                self.assertIn("keeping the synchronized",m["duration_warning"])
                self.assertEqual(m["scenes"][0]["narration"],"First good narration.")
                self.assertTrue(Path("worker/video-engine/public/audio/beat_0.mp3").exists())
