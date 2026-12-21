import json,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from universe import CATALOG,IDS,COLORFUL_IDS,ADVENTURE_IDS,OFFICE_IDS,DEFAULT,normalize,choose,plan_universes,adventure_director_rules
class UniverseTests(unittest.TestCase):
    def test_all_45_styles(self):
        self.assertEqual(len(CATALOG),45);self.assertEqual(len(IDS),45)
        self.assertEqual(len(ADVENTURE_IDS),4); self.assertEqual(len(IDS-COLORFUL_IDS-ADVENTURE_IDS-OFFICE_IDS),18)
        for s in IDS:self.assertEqual(normalize({"style":s})["style"],s)
    def test_selected_defaults(self):
        self.assertEqual(normalize(None),DEFAULT)
        self.assertEqual(DEFAULT["style"],"colorful-hybrid")
    def test_validation(self):
        for cfg in [{"style":"<script>"},{"motion":"bad"},{"intensity":-1},{"intensity":True},{"intensity":float("nan")},{"camera":1},{"transition":"x"},"bad"]:
            with self.subTest(cfg=cfg), self.assertRaises(ValueError):normalize(cfg)
    def test_keyword_matching(self):
        for text,expected in [("OAuth token authorization","cybersecurity"),("SOQL SOSL database query","database"),("Agentforce MCP orchestration","ai-agent"),("Flow triggers automation","automation-factory"),("LWC JavaScript programming","code-matrix")]:
            with self.subTest(text=text):self.assertEqual(choose(text)[0],expected)
    def test_fixed_mode_and_off(self):
        scenes=[{"headline_top":"SOQL Query"},{"headline_top":"OAuth token"}]
        for style in ["glassmorphism","off","cosmic-tech"]:
            self.assertEqual(plan_universes(scenes,"Flow",{"style":style}),[style,style])
    def test_auto_and_hybrid(self):
        scenes=[{"headline_top":"OAuth authorization token"},{"headline_top":"SOQL database query"},{"headline_top":"Thank you"}]
        self.assertEqual(plan_universes(scenes,"OAuth authorization token",{"style":"auto"}),["cybersecurity"]*3)
        self.assertEqual(plan_universes(scenes,"OAuth authorization token",{"style":"hybrid"}),["cybersecurity","database","database"])
        self.assertEqual(plan_universes(scenes,"OAuth authorization token",{"style":"hybrid","scene_switching":False}),["cybersecurity"]*3)
    def test_ui_catalog_and_renderer_parity(self):
        root=Path(__file__).resolve().parents[2];base=root/"worker/video-engine/src/universe";ui=root/"apps/web/app/universe"
        for filename in ("catalog.json","render.mjs","render.d.mts","colorful.mjs","colorful.d.mts","adventure.mjs","adventure.d.mts","office.mjs","office.d.mts"):self.assertEqual((base/filename).read_bytes(),(ui/filename).read_bytes())

    def test_colorful_only_modes_and_fixed_preset(self):
        self.assertEqual(len(COLORFUL_IDS),12)
        scenes=[{"headline_top":"Salesforce cloud computing"},{"headline_top":"Technical interview coding challenge"},{"headline_top":"Thank you"}]
        self.assertEqual(plan_universes(scenes,"Salesforce cloud computing",{"style":"colorful-hybrid"}),["cloud-candy-city","neon-arcade-lab","neon-arcade-lab"])
        self.assertEqual(plan_universes(scenes,"Salesforce cloud computing",{"style":"colorful-auto"}),["cloud-candy-city"]*3)
        self.assertEqual(plan_universes(scenes,"Salesforce cloud computing",{"style":"colorful-hybrid","scene_switching":False}),["cloud-candy-city"]*3)
        self.assertEqual(plan_universes(scenes,"unrelated",{"style":"holographic-aquarium"}),["holographic-aquarium"]*3)
        self.assertEqual(plan_universes(scenes[:0],"unknown",{"style":"colorful-hybrid"}),[])
    def test_colorful_assets_mirrored_and_valid_webp(self):
        root=Path(__file__).resolve().parents[2]
        for spec in CATALOG:
            if spec.get("collection")!="colorful":continue
            a=root/"worker/video-engine/public"/spec["asset"]
            b=root/"apps/web/public"/spec["asset"]
            data=a.read_bytes()
            self.assertEqual(data[:4],b"RIFF")
            self.assertEqual(data[8:12],b"WEBP")
            self.assertEqual(data,b.read_bytes())

    def test_adventure_arc_and_preservation(self):
        scenes=[{"headline_top":"Technical topic","scene_template":"floating_code_studio","narration":"Original words","code_lines":["SELECT Id FROM Account"]} for _ in range(5)]
        self.assertEqual(plan_universes(scenes,"Apex",{"style":"detective-bug-hunter"}),["detective-bug-hunter"]*5)
        self.assertEqual([s["adventure_phase"] for s in scenes],["hook","investigate","hunt","fix","resolve"])
        self.assertTrue(all(s["narration"]=="Original words" and s["scene_template"]=="floating_code_studio" and s["code_lines"]==["SELECT Id FROM Account"] for s in scenes))
        plan_universes(scenes,"Apex",{"style":"bug-hunter","scene_switching":False})
        self.assertEqual([s["adventure_phase"] for s in scenes],["hunt"]*5)
        plan_universes(scenes,"Apex",{"style":"off"})
        self.assertTrue(all("adventure_phase" not in s for s in scenes))

    def test_adventure_small_and_automatic(self):
        self.assertEqual(plan_universes([],"Apex",{"style":"detective-bug-hunter"}),[])
        one=[{"headline_top":"Code"}]
        plan_universes(one,"tech detective",{"style":"auto"})
        self.assertEqual((one[0]["universe_style"],one[0]["adventure_phase"]),("tech-detective","investigate"))
        self.assertEqual(choose("tech adventure universe")[0],"detective-bug-hunter")
        self.assertEqual(choose("Tech Detective × Bug Hunter")[0],"detective-bug-hunter")
        self.assertEqual(choose("bug hunter")[0],"bug-hunter")
        three=[{"phase":"HOOK"},{"phase":"INVESTIGATE"},{"phase":"CTA"}]
        plan_universes(three,"Apex",{"style":"detective-bug-hunter"})
        self.assertEqual([s["adventure_phase"] for s in three],["hook","hunt","fix"])

    def test_director_guidance_only_for_adventure_presets(self):
        self.assertIn("INVESTIGATE",adventure_director_rules({"style":"detective-bug-hunter"}))
        self.assertIn("Never invent an error",adventure_director_rules({"style":"bug-hunter"}))
        self.assertEqual(adventure_director_rules({"style":"colorful-hybrid"}),"")

    def test_office_assets_and_fixed_planner(self):
        root=Path(__file__).resolve().parents[2]
        self.assertEqual(len(OFFICE_IDS),11)
        for a in (root/"worker/video-engine/public/universe/office3d").glob("*.png"):
            self.assertEqual(a.read_bytes()[:8], b"\x89PNG\r\n\x1a\n")
            self.assertEqual(a.read_bytes(), (root/"apps/web/public/universe/office3d"/a.name).read_bytes())
        for style in OFFICE_IDS:
            scenes=[{"headline_top":"Code"} for _ in range(5)]
            self.assertEqual(plan_universes(scenes,"Apex",{"style":style}),[style]*5)
        self.assertIn("catches",adventure_director_rules({"style":"detective-bug-hunter"}))
