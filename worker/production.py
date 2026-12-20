"""Pure functions shared by the production worker and offline regression tests."""
import json, math, re
from pathlib import Path

RATIOS = {"9:16": (1080,1920), "16:9": (1920,1080), "1:1": (1080,1080), "4:5": (1080,1350)}
CATALOG = json.loads((Path(__file__).resolve().parent/"video-engine/src/storyboard-catalog.json").read_text(encoding="utf-8"))
STORYBOARDS = {x["id"]:x for x in CATALOG}
LEGACY_TEMPLATES = {"kinetic_type","floating_code","code_diff","connected_arch","er_diagram","bar_chart","dynamic_compare","orbital","cinematic_flow","exploded_view","test_pipeline"}
TEMPLATES = LEGACY_TEMPLATES | set(STORYBOARDS)
LEGACY_MAP = {"kinetic_type":"macro_discovery","floating_code":"floating_code_studio","code_diff":"floating_code_studio","connected_arch":"data_flow_journey","er_diagram":"database_universe","bar_chart":"performance_analytics","dynamic_compare":"technical_showdown","orbital":"ai_agent_universe","cinematic_flow":"developer_walkthrough","exploded_view":"exploded_architecture","test_pipeline":"live_execution"}
REVERSE_MAP = {v:k for k,v in LEGACY_MAP.items()} | {"bug_explosion":"kinetic_type","chaos_to_clarity":"dynamic_compare"}

def dimensions(ratio, quality="1080p"):
    w,h=RATIOS[ratio]
    return (round(w/3)*2,round(h/3)*2) if quality=="720p" else (w,h)

def chunk_long_prompt(text, max_chars=18000):
    if max_chars<1: raise ValueError("invalid chunk size")
    return [text[i:i+max_chars] for i in range(0,len(text),max_chars)] or [""]

def duration_target(value):
    if value.lower()=="auto": return None
    m=re.fullmatch(r"(\d+)([sm])",value.lower())
    if not m: raise ValueError("invalid duration")
    return int(m[1])*(60 if m[2]=="m" else 1)

def timing_frames(boundaries, fps, speed, duration):
    if not boundaries: raise ValueError("TTS did not return word boundaries")
    max_frame=math.ceil(duration*fps/speed)
    words=[]
    for b in boundaries:
        start=max(0,min(max_frame-1,math.floor(b["offset"]/10_000_000*fps/speed)))
        end=max(start+1,min(max_frame,math.ceil((b["offset"]+b["duration"])/10_000_000*fps/speed)))
        if b["text"].strip(): words.append({"word":b["text"],"startFrame":start,"endFrame":end})
    if not words: raise ValueError("No usable word boundaries")
    return sorted(words,key=lambda x:x["startFrame"])

def normalize_scenes(scenes, include_graphs=True, storyboard_mode=False, preference="ai-automatic"):
    if not scenes: raise ValueError("Empty video plan")
    ids=set()
    for i,s in enumerate(scenes):
        s["id"]=f"scene-{i+1:03}"
        if not s.get("narration","").strip(): raise ValueError("Empty narration")
        t=s.get("scene_template")
        if t not in TEMPLATES or (t in ("bar_chart","performance_analytics") and not include_graphs): t="cinematic_flow"
        if storyboard_mode:
            if t=="kinetic_type" and any(x in (s.get("headline_top","")+" "+s.get("headline_accent","")).lower() for x in ("error","bug","fail","crash")): t="bug_explosion"
            else: t=LEGACY_MAP.get(t,t)
        elif t in STORYBOARDS: t=REVERSE_MAP.get(t,"kinetic_type")
        if storyboard_mode and t=="performance_analytics":
            s["chart_bars"]=[b for b in s.get("chart_bars",[]) if isinstance(b.get("value"),(int,float)) and math.isfinite(b["value"]) and b["value"]>=0]
            if not s["chart_bars"]: t="macro_discovery"
        if storyboard_mode and t in ("data_flow_journey","database_universe","exploded_architecture","ai_agent_universe") and len(s.get("nodes",[]))<2: t="macro_discovery"
        s["scene_template"]=t
        if t in STORYBOARDS:
            spec=STORYBOARDS[t]
            if not s.get("camera") or s["camera"] not in ("orbit","track","dolly","macro","reveal","impact"): s["camera"]=spec["camera"]
            if not s.get("accent_color"): s["accent_color"]=spec["accent"]
            if not s.get("secondary_color"): s["secondary_color"]=spec["secondary"]
        if not include_graphs: s["chart_bars"]=[]
        if s.get("terminal_output"): s["is_simulated_output"]=True
        if s.get("chart_bars"): s["is_illustrative_data"]=True
        nodes=s.get("nodes",[])
        ids={str(n["id"]) for n in nodes}
        s["edges"]=[e for e in s.get("edges",[]) if e.get("from_id") in ids and e.get("to_id") in ids]
        if i==0: s["phase"]="HOOK"
    # For a selected template, choose a compatible scene instead of inventing data.
    if storyboard_mode and preference in STORYBOARDS and not any(s["scene_template"]==preference for s in scenes):
        def compatible(s):
            if preference=="performance_analytics": return include_graphs and any(isinstance(b.get("value"),(int,float)) and math.isfinite(b["value"]) and b["value"]>=0 for b in s.get("chart_bars",[]))
            if preference in ("data_flow_journey","database_universe","exploded_architecture","ai_agent_universe"): return len(s.get("nodes",[]))>=2
            if preference=="floating_code_studio": return bool(s.get("code_lines") or s.get("code_after_lines"))
            if preference=="live_execution": return bool(s.get("terminal_output"))
            if preference=="technical_showdown": return bool(s.get("compare_bad_title") and s.get("compare_good_title"))
            return True
        match=next((s for s in scenes if compatible(s)),None)
        if match:
            match["scene_template"]=preference
            match["camera"]=STORYBOARDS[preference]["camera"]
            if preference=="performance_analytics": match["chart_bars"]=[b for b in match.get("chart_bars",[]) if isinstance(b.get("value"),(int,float)) and math.isfinite(b["value"]) and b["value"]>=0]
    return scenes

def srt_timestamp(frame,fps):
    ms=round(frame*1000/fps); hours,ms=divmod(ms,3600000); minutes,ms=divmod(ms,60000); seconds,ms=divmod(ms,1000)
    return f"{hours:02}:{minutes:02}:{seconds:02},{ms:03}"

def write_sidecars(plan, output):
    output=Path(output); output.mkdir(parents=True,exist_ok=True)
    (output/"storyboard.json").write_text(json.dumps(plan,ensure_ascii=False,indent=2),encoding="utf-8")
    (output/"research.json").write_text(json.dumps(plan.get("research",{}),ensure_ascii=False,indent=2),encoding="utf-8")
    (output/"seo.json").write_text(json.dumps(plan.get("seo",{}),ensure_ascii=False,indent=2),encoding="utf-8")
    (output/"narration.txt").write_text("\n\n".join(s["narration"] for s in plan["scenes"]),encoding="utf-8")
    fps=plan["fps"]; cursor=0; entries=[]
    for s in plan["scenes"]:
        words=s["words"]
        for i in range(0,len(words),4):
            chunk=words[i:i+4]; start=cursor+chunk[0]["startFrame"]; end=cursor+chunk[-1]["endFrame"]
            if i+4<len(words): end=min(end,cursor+words[i+4]["startFrame"])
            entries.append(f"{len(entries)+1}\n{srt_timestamp(start,fps)} --> {srt_timestamp(max(start+1,end),fps)}\n"+" ".join(w["word"] for w in chunk))
        cursor+=s["durationInFrames"]
    (output/"captions.srt").write_text("\n\n".join(entries)+"\n",encoding="utf-8")
