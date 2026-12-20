"""Check native dimensions, codec, frame rate, duration, stream health and activity."""
import argparse,json,subprocess,math
from pathlib import Path
from fractions import Fraction

def probe(path):
    return json.loads(subprocess.check_output(["ffprobe","-v","error","-print_format","json","-show_streams","-show_format",str(path)],text=True))
def require(test,msg):
    if not test: raise ValueError(msg)
def validate_mp4(path,manifest=None):
    data=probe(path); streams=data.get("streams",[])
    v=next((x for x in streams if x["codec_type"]=="video"),None); a=next((x for x in streams if x["codec_type"]=="audio"),None)
    require(v and a,"Missing video/audio stream")
    plan=manifest or {"width":1080,"height":1920,"fps":30}
    require((v["width"],v["height"])==(plan["width"],plan["height"]),"Unexpected native dimensions")
    require(v["codec_name"]=="h264" and a["codec_name"]=="aac","Unexpected codec")
    require(v.get("pix_fmt") in ("yuv420p","yuvj420p"),"Unexpected pixel format")
    fps=float(Fraction(v["avg_frame_rate"])); duration=float(data["format"]["duration"])
    require(abs(fps-plan["fps"])<.05,"Unexpected FPS")
    scenes=plan.get("scenes") or plan.get("beats") or []
    if scenes:
        expected=sum(s["durationInFrames"] for s in scenes)/plan["fps"]
        require(abs(expected-duration)<max(.15,2/fps),f"Duration mismatch {duration} vs {expected}")
    # Decode all streams, detect black/frozen sections and measure audio.
    p=subprocess.run(["ffmpeg","-hide_banner","-i",str(path),"-vf","scale=320:-2,blackdetect=d=0.7:pix_th=0.04,freezedetect=n=-60dB:d=2.5","-af","volumedetect","-f","null","-"],capture_output=True,text=True)
    require(p.returncode==0,"Decode failed")
    require("black_start:" not in p.stderr,"Black interval detected")
    require("freeze_start:" not in p.stderr,"Frozen interval detected")
    require("max_volume: -91.0 dB" not in p.stderr,"Silent audio detected")
    report={"passed":True,"resolution":[v["width"],v["height"]],"fps":fps,"duration":duration,"video_codec":v["codec_name"],"audio_codec":a["codec_name"],"audio_sample_rate":a.get("sample_rate"),"pixel_format":v.get("pix_fmt"),"checks":["native dimensions","codecs","pixel format","fps","duration","full decode","black/freeze detection","audio activity"],"limitations":"Does not establish factual accuracy, natural pronunciation, semantic alignment, or text legibility; review representative frames."}
    print(json.dumps(report,indent=2)); return report
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("path");p.add_argument("--manifest");p.add_argument("--report");args=p.parse_args()
    plan=json.loads(Path(args.manifest).read_text()) if args.manifest else None
    result=validate_mp4(args.path,plan)
    if args.report: Path(args.report).write_text(json.dumps(result,indent=2))
