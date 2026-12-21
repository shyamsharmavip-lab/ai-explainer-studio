"""Build exact local speech segment timeline and WAVs from libflite RMS voice."""
import ctypes as c,math,json,subprocess,sys,tempfile
from ctypes.util import find_library
from pathlib import Path
base=Path(__file__).resolve().parents[1];sys.path.insert(0,str(base.parents[0]))
from avatar import speech_envelope
lib=c.CDLL(find_library("flite"),mode=c.RTLD_GLOBAL);voice_lib=c.CDLL(find_library("flite_cmu_us_rms"),mode=c.RTLD_GLOBAL)
def f(l,n,r,a):
 x=getattr(l,n);x.restype=r;x.argtypes=a;return x
P=c.c_void_p;S=c.c_char_p
f(lib,"flite_init",c.c_int,[])();voice=f(voice_lib,"register_cmu_us_rms",P,[S])(None)
def synth(text,wav):
 utt=f(lib,"flite_synth_text",P,[S,P])(text.encode(),voice)
 if not utt:raise RuntimeError("Flite synthesis failed")
 try:
  rel=f(lib,"utt_relation",P,[P,S])(utt,b"Segment");item=f(lib,"relation_head",P,[P])(rel)
  nxt=f(lib,"item_next",P,[P]);name=f(lib,"item_feat_string",S,[P,S]);end=f(lib,"item_feat_float",c.c_float,[P,S])
  result=[];start=0
  while item:
   stop=float(end(item,b"end"));a=round(start*30);b=round(stop*30)
   if b>a:result.append(dict(phone=name(item,b"name").decode(),startFrame=a,endFrame=b))
   start=stop;item=nxt(item)
  raw=f(lib,"utt_wave",P,[P])(utt)
  with tempfile.TemporaryDirectory() as tmp:
   src=Path(tmp)/"raw.wav"
   if f(lib,"cst_wave_save_riff",c.c_int,[P,S])(raw,str(src).encode())!=0:raise RuntimeError("Flite wav write failed")
   subprocess.run(["ffmpeg","-v","error","-y","-i",str(src),"-ar","48000","-ac","1",str(wav)],check=True)
  return result
 finally:f(lib,"delete_utterance",None,[P])(utt)
plan=json.loads((base/"examples/futuristic-sync-presenter.json").read_text())["plan"]
plan["avatar"]["style"]="rigged";plan["storyboard_version"]="3.4";plan["demo_voice"]="Flite RMS English, actual synthesized segment timings; caption words estimated"
# A coherent short demo, with four scenes and all four placement roles.
lines=["A query in a loop can fail.","Collect all record IDs first.","Run one query, outside the loop.","Bulkify your Apex code."]
audio=base/"public/audio";audio.mkdir(parents=True,exist_ok=True)
for i,(scene,text) in enumerate(zip(plan["scenes"],lines)):
 wav=audio/f"mentor-{i}.wav";track=synth(text,wav)
 d=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(wav)]))
 scene.update(narration=text,audioFile=f"audio/{wav.name}",durationInFrames=math.ceil(d*30)+6,visemes=track,speech_envelope=speech_envelope(wav,60),speech_sample_hz=60)
 words=text.split();end=max(4+len(words),math.floor(d*30)-5)
 scene["words"]=[dict(word=w,startFrame=round(4+(end-4)*j/len(words)),endFrame=round(4+(end-4)*(j+1)/len(words))) for j,w in enumerate(words)]
# Keep visuals aligned with the existing illustrative query and architecture storyboard.
plan["scenes"][2].update(headline_top="Query once.",headline_accent="Outside the loop.",visual_focus="One request retrieves all records.")
plan["scenes"][3].update(headline_top="Bulkify your Apex.",headline_accent="Avoid governor limit errors.",visual_focus="Keep queries outside loops.")
for scene,labels in [(plan["scenes"][2],["Records","Set of IDs","Single SOQL"]),(plan["scenes"][3],["Results","Single SOQL","Record IDs"])]:
 for node,label in zip(scene.get("nodes",[]),labels):node["label"]=label
 scene["edges"]=[dict(from_id="0",to_id="1",label=""),dict(from_id="1",to_id="2",label="")]
(base/"examples/mentor-presenter.json").write_text(json.dumps({"plan":plan},indent=2))
print("Generated",sum(s["durationInFrames"] for s in plan["scenes"]),"frames and",sum(len(s["visemes"]) for s in plan["scenes"]),"speech segments")
