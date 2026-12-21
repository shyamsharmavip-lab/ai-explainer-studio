import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from voice_profile import voice_profile,PROFILES
class VoiceProfiles(unittest.TestCase):
    def test_default_and_fallback(self):
        self.assertEqual(voice_profile("unknown"),voice_profile("indian-tech-mentor"))
        self.assertEqual(voice_profile("indian-tech-mentor")["wpm"],155)
    def test_all_profiles_have_distinct_delivery_settings(self):
        self.assertEqual({p["wpm"] for p in PROFILES.values()},{145,155,165})
        self.assertEqual(len({p["pitch"] for p in PROFILES.values()}),3)
