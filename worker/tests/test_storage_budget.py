import sys
import tempfile
import unittest
from pathlib import Path
import subprocess
import json
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from storage_budget import fit_video

class StorageBudgetTests(unittest.TestCase):
    def test_small_unchanged(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)/'video.mp4'; p.write_bytes(b'unchanged')
            self.assertFalse(fit_video(p, 100))
            self.assertEqual(p.read_bytes(), b'unchanged')

    def test_real_compression(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)/'video.mp4'
            subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','testsrc2=size=320x568:rate=30','-f','lavfi','-i','sine=frequency=440','-t','4','-c:v','libx264','-crf','10','-c:a','aac',str(p)],check=True)
            limit = 180000
            self.assertGreater(p.stat().st_size,limit)
            self.assertTrue(fit_video(p,limit))
            self.assertLessEqual(p.stat().st_size,limit)
            data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]))
            v,a=data['streams']; self.assertEqual((v['width'],v['height']),(320,568)); self.assertEqual((v['codec_name'],a['codec_name']),('h264','aac')); self.assertAlmostEqual(float(data['format']['duration']),4,delta=.1)
            before=p.read_bytes()
            with self.assertRaises(ValueError): fit_video(p,1000)
            self.assertEqual(p.read_bytes(),before)
