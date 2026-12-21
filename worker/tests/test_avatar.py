import os,sys,unittest,tempfile,wave,math,array,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from avatar import speech_envelope
class AvatarTests(unittest.TestCase):
    def test_real_decoded_audio_envelope(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"voice.wav"; rate=16000
            samples=array.array("h",[0]*rate+[int(8000*math.sin(i*.13)) for i in range(rate)]+[0]*rate)
            with wave.open(str(p),"wb") as w:
                w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes(samples.tobytes())
            values=speech_envelope(p)
            self.assertEqual(len(values),90)
            self.assertEqual(max(values[:30]),0);self.assertGreater(min(values[30:60]),.8)
            self.assertEqual(max(values[60:]),0)
    def test_invalid_sample_rate(self):
        with self.assertRaises(ValueError): speech_envelope("invalid",0)
    def test_avatar_settings_wired(self):
        root=Path(__file__).resolve().parents[2]
        for name in ["avatarStyle","avatarPosition","avatarPresence","avatarLipSync","avatarGestures","avatarOutfit","avatarWalking","avatarCinematicCamera"]:
            for rel in ["apps/web/app/page.tsx","apps/web/app/api/jobs/route.ts","worker/dispatch.py"]:
                self.assertIn(name,(root/rel).read_text())
