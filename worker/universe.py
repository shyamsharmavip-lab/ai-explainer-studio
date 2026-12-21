"""Deterministic universe configuration and scene planning; independent of narration."""
import json, math, re
from pathlib import Path

CATALOG = json.loads((Path(__file__).parent / "video-engine/src/universe/catalog.json").read_text())
IDS = {x["id"] for x in CATALOG}
COLORFUL_IDS = {x["id"] for x in CATALOG if x.get("collection")=="colorful"}
ADVENTURE_IDS = {x["id"] for x in CATALOG if x.get("collection")=="adventure"}
OFFICE_IDS = {x["id"] for x in CATALOG if x.get("collection")=="office"}
ADVENTURE_PHASES = ("hook","investigate","hunt","fix","resolve")
MODES = IDS | {"off", "auto", "hybrid", "colorful-auto", "colorful-hybrid"}
LIGHTING = {"cinematic", "neon", "realistic", "minimal", "auto"}
MOTIONS = {"subtle", "dynamic", "immersive", "static"}
TRANSITIONS = {"portal", "zoom", "particles", "morph", "auto", "cut"}
DEFAULT = {"style":"colorful-hybrid","lighting":"cinematic","motion":"dynamic","intensity":45,
           "transition":"portal","camera":True,"grounding":True,"lighting_effects":True,
           "particles":True,"scene_switching":True}
TEMPLATE_HINTS = {"database_universe":"database","ai_agent_universe":"ai-agent","floating_code_studio":"code-matrix",
                  "live_execution":"code-matrix","data_flow_journey":"data-tunnel","exploded_architecture":"blueprint",
                  "technical_showdown":"technical-battle","performance_analytics":"microchip","macro_discovery":"microchip",
                  "developer_walkthrough":"tech-laboratory","chaos_to_clarity":"automation-factory"}

def normalize(config):
    """Strict dispatch validation; defaults for omitted fields, never forward untrusted text."""
    if config is None: config = {}
    if not isinstance(config,dict): raise ValueError("Invalid universe configuration")
    result = dict(DEFAULT)
    for key,allowed in (("style",MODES),("lighting",LIGHTING),("motion",MOTIONS),("transition",TRANSITIONS)):
        val=config.get(key,result[key])
        if not isinstance(val,str) or val not in allowed: raise ValueError(f"Invalid universe {key}")
        result[key]=val
    val=config.get("intensity",result["intensity"])
    if isinstance(val,bool) or not isinstance(val,(int,float)) or not math.isfinite(val) or not 0<=val<=100:
        raise ValueError("Invalid universe intensity")
    result["intensity"]=round(val)
    for key in ("camera","grounding","lighting_effects","particles","scene_switching"):
        val=config.get(key,result[key])
        if not isinstance(val,bool): raise ValueError(f"Invalid universe {key}")
        result[key]=val
    return result

def choose(text, hint=None, fallback="glassmorphism", colorful_only=False):
    text = " ".join(re.sub(r"[-_×+&]", " ", str(text).lower()).split())
    scores=[]
    for spec in CATALOG:
        if colorful_only and spec["id"] not in COLORFUL_IDS: continue
        matches=sum(1.0 + .6*(len(k.split())-1) for k in spec["keywords"] if re.search(r"(?<!\w)"+re.escape(k)+r"(?!\w)",text))
        scores.append((matches+(0.85 if hint==spec["id"] else 0),spec["id"]))
    score,chosen=max(scores,key=lambda s:s[0])
    return (chosen,score) if score>0 else (fallback,0)

def adventure_phase(scene, index, count, style, switching):
    # A dramatic visual arc rather than a change to the user's lesson or code.
    # Explicit scene phases (when provided) override the positional fallback.
    if not switching:
        return "hunt" if style=="bug-hunter" else "investigate"
    if count<=1:
        return "hunt" if style=="bug-hunter" else "investigate"
    named=str(scene.get("phase","")).upper()
    if index==0 or named=="HOOK": return "hook"
    if named in {"CTA","SUMMARY","RECAP","OUTRO","CONCLUSION"}: return "resolve"
    if named in {"INVESTIGATE","DIAGNOSE","DETECT"}: return "investigate"
    if named in {"HUNT","CHASE"}: return "hunt"
    if named in {"FIX","SOLUTION","REPAIR"}: return "fix"
    if count==2: return "fix"
    if count==3: return ("hook","hunt","fix")[index] if style=="detective-bug-hunter" and named not in {"CTA","SUMMARY"} else ("hook","investigate","resolve")[index]
    if count==4: return ("hook","hunt","fix","resolve")[index] if style=="detective-bug-hunter" else ("hook","investigate","fix","resolve")[index]
    return ADVENTURE_PHASES[round(index*4/(count-1))]

def plan_universes(scenes, topic, config):
    config = normalize(config)
    style = config["style"]
    colorful_only=style in {"colorful-auto","colorful-hybrid"}
    fallback="cloud-candy-city" if colorful_only else "glassmorphism"
    overall,score = choose(str(topic)[:16000],fallback=fallback,colorful_only=colorful_only)
    if score==0: overall,_=choose(" ".join(str(s.get("headline_top","")) for s in scenes),fallback=fallback,colorful_only=colorful_only)
    if style in IDS: overall=style
    elif style=="off": overall="off"
    previous=overall
    selected=[]
    for index,scene in enumerate(scenes):
        current=overall
        if style in {"hybrid","colorful-hybrid"} and config["scene_switching"]:
            text=" ".join(str(scene.get(k,"")) for k in ("headline_top","headline_accent","visual_focus","narration"))
            current,score=choose(text,TEMPLATE_HINTS.get(scene.get("scene_template")),previous,colorful_only=colorful_only)
            if score<1.0: current=previous
        scene["universe_style"]=current
        if current in ADVENTURE_IDS:
            scene["adventure_phase"]=adventure_phase(scene,index,len(scenes),current,config["scene_switching"])
        else:
            scene.pop("adventure_phase",None)
        selected.append(current)
        previous=current
    # A fixed cinematic adventure must not skip the visual chase or catch merely
    # because the script calls its final scene CTA. Only visual metadata changes.
    if config["scene_switching"] and len(scenes)>=3 and all(x=="detective-bug-hunter" for x in selected):
        phases=[s["adventure_phase"] for s in scenes]
        if "hunt" not in phases or "fix" not in phases or phases.index("hunt")>=phases.index("fix"):
            if len(scenes)==3:
                phases=["hook","hunt","fix"]
            else:
                phases=[ADVENTURE_PHASES[round(i*4/(len(scenes)-1))] for i in range(len(scenes))]
            for scene,phase in zip(scenes,phases): scene["adventure_phase"]=phase
    return selected

def adventure_director_rules(config):
    """Optional visual-direction guidance; never alters manual narration."""
    style=normalize(config)["style"]
    if style not in ADVENTURE_IDS: return ""
    action_rule="\n- In HUNT the presenter runs behind a single recurring digital bug, and in FIX reaches, catches and holds it. Keep these phases adjacent where practical." if style=="detective-bug-hunter" else ""
    return (
        "\n\nTECH ADVENTURE DIRECTION (illustrative visual metaphor, not a replacement for facts):"
        "\n- Use the selected detective/bug-hunting story to make the real technical problem tangible."
        "\n- For an adventure arc, use scene phases HOOK (threat), INVESTIGATE (evidence), HUNT (execution path), FIX (code or configuration), and CTA (verified or illustrative resolution)."
        "\n- Fit the number of phases to the requested duration and user script; do not force extra scenes."
        "\n- Distinguish real code, logs, diagrams and examples from fictional bug characters. Never invent an error or claim any code ran."
        "\n- Preserve the user's requested topic, factual detail, narration style and storyboard requirements." + action_rule
    )
