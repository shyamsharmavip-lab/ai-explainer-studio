"""User-authored narration -> existing scene schema without an AI provider."""
import json,re
from production import STORYBOARDS,LEGACY_TEMPLATES
from ai_providers import GenerationError

# No new visuals or renderer behavior; use the original catalog and supplied scene fields.
DEFAULT_SCENE={"phase":"BODY","scene_template":"macro_discovery","accent_color":"","secondary_color":"",
 "eyebrow":"","headline_top":"","headline_accent":"","hero_icon":"","code_language":"","code_lines":[],
 "code_error_line":-1,"code_before_lines":[],"code_after_lines":[],"terminal_output":[],"is_simulated_output":True,
 "nodes":[],"edges":[],"chart_bars":[],"is_illustrative_data":True,"compare_bad_title":"","compare_bad_stat":"",
 "compare_good_title":"","compare_good_stat":"","kinetic_words":[],"sfx_cue":"reveal","camera":"reveal","visual_focus":""}
def _title(text):
    return " ".join(text.split()[:6])[:70].strip()

def parse_manual(raw):
    s=raw.strip()
    if not s:raise GenerationError("Manual script is empty.")
    if s.startswith("{"):
        try: doc=json.loads(s)
        except ValueError:raise GenerationError("Manual script JSON is invalid. Use a JSON object with a scenes array, or plain narration paragraphs.") from None
        if not isinstance(doc,dict) or not isinstance(doc.get("scenes"),list) or not doc["scenes"]:raise GenerationError("Manual JSON needs a nonempty scenes array.")
        scenes=doc["scenes"];seo=doc.get("seo",{})
        if not isinstance(seo,dict):raise GenerationError("Manual JSON SEO must be an object.")
    else:
        # Blank lines or a line containing --- separate narration scenes; no rewriting or summarization.
        paragraphs=[p.strip() for p in re.split(r"\n\s*\n|(?:^|\n)\s*---\s*(?:\n|$)",s) if p.strip()]
        scenes=[{"narration":p} for p in paragraphs];seo={}
    if not 1<=len(scenes)<=300:raise GenerationError("Manual mode supports 1–300 scenes. Split your script into separate videos.")
    result=[]
    for i,scene in enumerate(scenes):
        if not isinstance(scene,dict) or not isinstance(scene.get("narration"),str) or not scene["narration"].strip():
            raise GenerationError(f"Manual scene {i+1} needs nonempty narration.")
        if len(scene["narration"])>5000:raise GenerationError(f"Manual scene {i+1} is longer than 5,000 characters. Split it into shorter paragraphs/scenes; nothing was truncated.")
        entry={**DEFAULT_SCENE,**{k:v for k,v in scene.items() if k in DEFAULT_SCENE or k=="narration"}}
        entry["id"]=f"scene-{i+1:03}"
        if not isinstance(entry["scene_template"],str) or (entry["scene_template"] not in STORYBOARDS and entry["scene_template"] not in LEGACY_TEMPLATES):
            raise GenerationError(f"Manual scene {i+1} has an unknown storyboard template.")
        if not isinstance(entry["headline_top"],str):raise GenerationError(f"Manual scene {i+1} headline must be text.")
        entry["headline_top"]=entry["headline_top"] or _title(entry["narration"])
        entry["kinetic_words"]=entry["kinetic_words"] or entry["headline_top"].split()[:5]
        if i==0:entry["phase"]="HOOK"
        result.append(entry)
    title=result[0]["headline_top"]
    defaults={"title":title,"description":"","tags":[],"hashtags":[],"thumbnail_text":title,"pinned_comment":""}
    return result,{**defaults,**{k:v for k,v in seo.items() if k in defaults}}
