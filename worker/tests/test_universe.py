import json,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from universe import CATALOG,IDS,COLORFUL_IDS,DEFAULT,normalize,choose,plan_universes
class UniverseTests(unittest.TestCase):
    def test_all_30_styles(self):
        self.assertEqual(len(CATALOG),30);self.assertEqual(len(IDS),30)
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
        for filename in ("catalog.json","render.mjs","render.d.mts","colorful.mjs","colorful.d.mts"):self.assertEqual((base/filename).read_bytes(),(ui/filename).read_bytes())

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
