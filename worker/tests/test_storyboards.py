import json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'worker'))
from production import CATALOG,STORYBOARDS,normalize_scenes
class StoryboardTests(unittest.TestCase):
    def scene(self,template,**args):return {"narration":"Technical explanation", "scene_template":template,"headline_top":"Test",**args}
    def test_catalog_complete_and_wired(self):
        self.assertEqual(len(CATALOG),12)
        self.assertEqual(len(STORYBOARDS),12)
        api=(ROOT/'apps/web/app/api/jobs/route.ts').read_text()
        ui=(ROOT/'apps/web/app/page.tsx').read_text()
        for name in STORYBOARDS:
            self.assertIn(f'"{name}"',api)
            self.assertIn(f'"{name}"',ui)
    def test_auto_mapping_and_legacy(self):
        s=self.scene("kinetic_type",headline_accent="Critical bug")
        self.assertEqual(normalize_scenes([s],storyboard_mode=True)[0]["scene_template"],"bug_explosion")
        s=self.scene("floating_code_studio")
        self.assertIn(normalize_scenes([s],storyboard_mode=False)[0]["scene_template"],("floating_code","code_diff"))
    def test_incompatible_chart_not_fabricated(self):
        s=self.scene("performance_analytics",chart_bars=[])
        self.assertEqual(normalize_scenes([s],storyboard_mode=True,preference="performance_analytics")[0]["scene_template"],"macro_discovery")
        s=self.scene("performance_analytics",chart_bars=[{"value":9}])
        result=normalize_scenes([s],False,True,"performance_analytics")[0]
        self.assertNotEqual(result["scene_template"],"performance_analytics")
        self.assertFalse(result["chart_bars"])
    def test_explicit_selection(self):
        s=self.scene("kinetic_type",code_lines=["SELECT Id FROM Account"])
        self.assertEqual(normalize_scenes([s],storyboard_mode=True,preference="floating_code_studio")[0]["scene_template"],"floating_code_studio")
    def test_graph_requires_source_nodes(self):
        s=self.scene("database_universe",nodes=[])
        self.assertEqual(normalize_scenes([s],storyboard_mode=True)[0]["scene_template"],"macro_discovery")
    def test_every_storyboard_fixture(self):
        ids=[]
        for p in (ROOT/'worker/video-engine/examples').glob('storyboard-*.json'):
            plan=json.loads(p.read_text())["plan"]
            self.assertEqual(plan["width"]/plan["height"],9/16)
            ids.extend(s["scene_template"] for s in plan["scenes"])
        self.assertEqual(sorted(ids),sorted(STORYBOARDS))
