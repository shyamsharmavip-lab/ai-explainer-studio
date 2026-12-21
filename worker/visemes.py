"""Audio-driven mouth cues using optional installed Rhubarb; safe word/audio fallback otherwise."""
import json,math,os,shutil,subprocess,tempfile
from pathlib import Path
SHAPES={"A":"m","B":"s","C":"ey","D":"aa","E":"ao","F":"uw","G":"f","H":"l","X":"pau"}
def timed_cues(cues,fps,speed,duration):
    limit=math.ceil(duration*fps/speed)
    out=[];cursor=0
    for c in cues:
        start=float(c["start"]);end=float(c["end"]);phone=SHAPES.get(c["value"])
        if not phone or not math.isfinite(start) or not math.isfinite(end) or end<=start:continue
        a=max(cursor,0,min(limit,round(start*fps/speed)))
        b=max(a,min(limit,round(end*fps/speed)))
        if b>a:out.append(dict(phone=phone,startFrame=a,endFrame=b));cursor=b
    return out
def audio_visemes(path,text,fps,speed,duration,language="hinglish"):
    exe=os.environ.get("RHUBARB_PATH") or shutil.which("rhubarb")
    if not exe:return []
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp);wav=p/"narration.wav";dialog=p/"dialog.txt";out=p/"cues.json"
        dialog.write_text(text,encoding="utf-8")
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(path),"-vn","-ar","16000","-ac","1",str(wav)],check=True,timeout=60)
        recognizer="pocketSphinx" if language.lower()=="english" else "phonetic"
        subprocess.run([exe,"-r",recognizer,"-f","json","-o",str(out),"-d",str(dialog),str(wav)],check=True,timeout=180,capture_output=True)
        return timed_cues(json.loads(out.read_text())["mouthCues"],fps,speed,duration)
