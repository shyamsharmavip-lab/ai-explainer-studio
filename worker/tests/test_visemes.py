import sys,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from visemes import timed_cues,audio_visemes
class VisemeTests(unittest.TestCase):
    def test_closure_round_pause_and_playback_scaling(self):
        cues=[{"start":0,"end":.1,"value":"X"},{"start":.1,"end":.2,"value":"A"},{"start":.2,"end":.5,"value":"F"}]
        self.assertEqual(timed_cues(cues,60,2,.5),[dict(phone='pau',startFrame=0,endFrame=3),dict(phone='m',startFrame=3,endFrame=6),dict(phone='uw',startFrame=6,endFrame=15)])
    def test_no_aligner_returns_empty_for_word_audio_fallback(self):
        with patch.dict("os.environ",{},clear=True),patch("visemes.shutil.which",return_value=None):
            self.assertEqual(audio_visemes("unused","text",30,1,1),[])
