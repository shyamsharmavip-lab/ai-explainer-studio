"""Offline spoken demos, using FFmpeg's Flite English voice (not the cloud Hinglish voice)."""
import json, subprocess, sys, math
from pathlib import Path
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base.parents[1]))
from avatar import speech_envelope
audio_dir=base.parent/'public'/'audio'
audio_dir.mkdir(parents=True,exist_ok=True)
sources=[json.loads(p.read_text())["plan"] for p in sorted(base.glob("storyboard-*.json"))]
scenes=[s for p in sources for s in p["scenes"]]
groups=[
 ("technical-presenter", [0,1,3,2], [
  "One query inside a loop can break your transaction.",
  "Collect record identifiers and query once outside the loop.",
  "The request moves through authorized tools and returns data.",
  "Keep your client, service and database layers separate."]),
 ("agentic-presenter",[6,5,9,10],[
  "An AI agent connects to tools with permission.",
  "Run your tests and inspect what actually happened.",
  "Account and contact records have a relationship.",
  "In this example, one hundred queries become one."])
]
# Use all 12 storyboard tests independently; these two demos cover 8.
for name,indices,phrases in groups:
    plan=dict(sources[0],avatar=dict(style="3d",position="auto",presence=50,lip_sync=True,gestures=True),storyboard_version="3.0",demo=True,enable_bgm=False,enable_sfx=False)
    plan["scenes"]=[]
    for i,(idx,text) in enumerate(zip(indices,phrases)):
        scene=dict(scenes[idx]); scene["phase"]="HOOK" if i==0 else "DEMO";scene["narration"]=text
        txt=audio_dir/f"avatar-{name}-{i}.txt";txt.write_text(text)
        wav=audio_dir/f"avatar-{name}-{i}.wav"
        subprocess.run(["ffmpeg","-v","error","-y","-f","lavfi","-i",f"flite=textfile={txt}:voice=rms","-ar","48000","-ac","1",str(wav)],check=True)
        txt.unlink()
        d=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(wav)]))
        scene["audioFile"]=f"audio/{wav.name}";scene["durationInFrames"]=math.ceil(d*30)+6
        scene["speech_envelope"]=speech_envelope(wav);scene["speech_sample_hz"]=30
        # Demo captions are evenly estimated; real production uses Edge TTS offsets.
        words=text.split(); start=3; end=max(start+len(words),math.floor(d*30)-5)
        scene["words"]=[dict(word=w,startFrame=round(start+(end-start)*j/len(words)),endFrame=round(start+(end-start)*(j+1)/len(words))) for j,w in enumerate(words)]
        plan["scenes"].append(scene)
    plan["demo_voice"]="offline Flite English; captions estimated"
    (base/f"avatar-{name}.json").write_text(json.dumps({"plan":plan},indent=2))
    cartoon=dict(plan,avatar=dict(plan["avatar"],style="3d"),storyboard_version="3.1",scenes=plan["scenes"][:2])
    (base/f"cartoon-{name}.json").write_text(json.dumps({"plan":cartoon},indent=2))
    futuristic=dict(cartoon,avatar=dict(cartoon["avatar"],style="futuristic"))
    (base/f"futuristic-{name}.json").write_text(json.dumps({"plan":futuristic},indent=2))
    if name=="technical-presenter":
        sync=dict(plan,avatar=dict(plan["avatar"],style="futuristic",presence=60),storyboard_version="3.2")
        for scene in sync["scenes"]:
            scene["speech_envelope"]=speech_envelope(base.parent/"public"/scene["audioFile"],60)
            scene["speech_sample_hz"]=60
        sync["scenes"][-1]["phase"]="CTA"
        (base/"futuristic-sync-presenter.json").write_text(json.dumps({"plan":sync},indent=2))
