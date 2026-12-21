"""Deterministic universe configuration and scene planning; independent of narration."""
import json, math, re
from pathlib import Path

CATALOG = json.loads((Path(__file__).parent / "video-engine/src/universe/catalog.json").read_text())
IDS = {x["id"] for x in CATALOG}
COLORFUL_IDS = {x["id"] for x in CATALOG if x.get("collection")=="colorful"}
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
    text = re.sub(r"[-_]", " ", str(text).lower())
    scores=[]
    for spec in CATALOG:
        if colorful_only and spec["id"] not in COLORFUL_IDS: continue
        matches=sum(1.0 + .6*(len(k.split())-1) for k in spec["keywords"] if re.search(r"(?<!\w)"+re.escape(k)+r"(?!\w)",text))
        scores.append((matches+(0.85 if hint==spec["id"] else 0),spec["id"]))
    score,chosen=max(scores,key=lambda s:s[0])
    return (chosen,score) if score>0 else (fallback,0)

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
    for scene in scenes:
        current=overall
        if style in {"hybrid","colorful-hybrid"} and config["scene_switching"]:
            text=" ".join(str(scene.get(k,"")) for k in ("headline_top","headline_accent","visual_focus","narration"))
            current,score=choose(text,TEMPLATE_HINTS.get(scene.get("scene_template")),previous,colorful_only=colorful_only)
            if score<1.0: current=previous
        scene["universe_style"]=current
        selected.append(current)
        previous=current
    return selected
