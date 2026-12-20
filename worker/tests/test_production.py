import unittest,sys,tempfile,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from production import *
from sound_design import generate_assets
class ProductionTests(unittest.TestCase):
    def test_long_prompt(self):
        prompt="हिंदी "+("a"*70000)+"\n" + "test "*100000
        chunks=chunk_long_prompt(prompt)
        self.assertEqual("".join(chunks),prompt)
        self.assertTrue(all(len(c)<=18000 for c in chunks))
    def test_native(self):
        self.assertEqual(dimensions("9:16"),(1080,1920))
        self.assertEqual(dimensions("9:16","720p"),(720,1280))
        self.assertEqual(dimensions("16:9"),(1920,1080))
        self.assertEqual(dimensions("4:5","720p"),(720,900))
    def test_real_word_offsets_and_speed(self):
        b=[{"text":"MCP","offset":10000000,"duration":5000000},{"text":"API","offset":16000000,"duration":2000000}]
        self.assertEqual(timing_frames(b,60,2,3)[0],{"word":"MCP","startFrame":30,"endFrame":45})
        self.assertEqual(timing_frames(b,30,.5,3)[1]["startFrame"],96)
        with self.assertRaises(ValueError): timing_frames([],30,1,4)
    def test_graph_switch_and_simulations(self):
        s=[{"narration":"Test","scene_template":"bar_chart","chart_bars":[{}],"terminal_output":["pass"],"nodes":[{"id":"a"},{"id":"b"}],"edges":[{"from_id":"a","to_id":"b"},{"from_id":"b","to_id":"missing"}]}]
        self.assertEqual(normalize_scenes(s,False)[0]["scene_template"],"cinematic_flow")
        self.assertTrue(s[0]["is_simulated_output"])
        self.assertEqual(s[0]["chart_bars"],[])
        self.assertEqual(len(s[0]["edges"]),1)
    def test_durations(self):
        self.assertEqual(duration_target("3m"),180)
        self.assertEqual(duration_target("45s"),45)
        self.assertIsNone(duration_target("Auto"))
    def test_sidecars_and_sound(self):
        with tempfile.TemporaryDirectory() as d:
            write_sidecars({"fps":30,"scenes":[{"narration":"MCP","words":[{"word":"MCP","startFrame":0,"endFrame":30}],"durationInFrames":60}],"seo":{"title":"MCP"}},d)
            self.assertIn("00:00:01,000",Path(d,"captions.srt").read_text())
            self.assertEqual(json.loads(Path(d,"seo.json").read_text())["title"],"MCP")
            generate_assets(d)
            self.assertGreater(Path(d,"ambient.wav").stat().st_size,1000)
if __name__=="__main__":unittest.main()
