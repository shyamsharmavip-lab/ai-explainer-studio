"""Reproduce the browser-independent showcase MP4 with the production mesh factories."""
import argparse,json,subprocess,tempfile,wave
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument("manifest");p.add_argument("output");a=p.parse_args()
base=Path(__file__).resolve().parent.parent
plan=json.loads(Path(a.manifest).read_text())["plan"]
with tempfile.TemporaryDirectory() as tmp:
    frames=Path(tmp)/"frames";audio=Path(tmp)/"audio.wav"
    subprocess.run(["node",str(base/"examples/render_avatar_showcase.mjs"),str(Path(a.manifest).resolve()),str(frames)],cwd=base,check=True)
    if plan.get("avatar",{}).get("style")=="rigged":
        subprocess.run(["python",str(base/"examples/rasterize_mentor.py"),str(frames),str(base/"public/avatar/rigged/texture.png")],check=True)
    with wave.open(str(audio),"wb") as out:
        out.setnchannels(1);out.setsampwidth(2);out.setframerate(48000)
        for s in plan["scenes"]:
            with wave.open(str(base/"public"/s["audioFile"]),"rb") as w:
                if (w.getnchannels(),w.getsampwidth(),w.getframerate())!=(1,2,48000): raise ValueError("Expected demo WAV format")
                raw=w.readframes(w.getnframes())
            size=round(s["durationInFrames"]*48000/plan["fps"])*2
            out.writeframes(raw[:size]+bytes(max(0,size-len(raw))))
    output=Path(a.output).resolve();output.parent.mkdir(parents=True,exist_ok=True)
    subprocess.run(["ffmpeg","-v","error","-y","-threads","2","-framerate",str(plan["fps"]),"-c:v","librsvg","-i",str(frames/"frame-%05d.svg"),"-i",str(audio),"-c:v","libx264","-threads","3","-preset","fast","-crf","19","-pix_fmt","yuv420p","-c:a","aac","-b:a","128k","-movflags","+faststart","-shortest",str(output)],check=True)
