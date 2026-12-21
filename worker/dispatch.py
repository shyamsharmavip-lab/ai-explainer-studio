"""Validate workflow inputs; download full private prompt without command-line truncation."""
import os,json,sys
from pathlib import Path
from urllib.parse import quote
import requests
from universe import normalize

def main():
    raw=os.environ.get("TOPIC","")
    project=os.environ["PROJECT_ID"]
    if raw.startswith("@storage:"):
        path=raw.removeprefix("@storage:")
        if path!=f"{project}/prompt.txt": raise ValueError("Prompt path does not match project")
        key=os.environ["SUPABASE_SERVICE_KEY"]
        url=os.environ["SUPABASE_URL"].rstrip("/")+"/storage/v1/object/authenticated/video-prompts/"+quote(path,safe="/")
        r=requests.get(url,headers={"Authorization":f"Bearer {key}","apikey":key},timeout=60)
        r.raise_for_status(); raw=r.content.decode("utf-8")
    if not raw.strip() or len(raw.split())>100000 or len(raw.encode())>4_000_000: raise ValueError("Invalid prompt size")
    Path("worker/.cache").mkdir(parents=True,exist_ok=True)
    Path("worker/.cache/prompt.txt").write_text(raw,encoding="utf-8")
    config=json.loads(os.environ.get("CONFIG_JSON","{}") or "{}")
    mode=config.get("scriptMode","ai")
    if mode not in ("ai","manual"): raise ValueError("Invalid script mode")
    quality=config.get("quality","1080p")
    if quality not in ("1080p","1080p60","720p"): raise ValueError("Invalid quality")
    style=config.get("avatarStyle","immersive")
    if style == "realistic": style = "3d"
    position=config.get("avatarPosition","auto")
    if style not in ("immersive","rigged","futuristic","3d","none") or position not in ("auto","left","right","corner","hook"): raise ValueError("Invalid avatar configuration")
    outfit=config.get("avatarOutfit","adaptive")
    if outfit not in ("adaptive","signature","casual","professional"): raise ValueError("Invalid presenter outfit")
    presence=config.get("avatarPresence",60)
    if not isinstance(presence,(float,int)) or isinstance(presence,bool) or not 0<=presence<=100: raise ValueError("Invalid avatar presence")
    voice_profile=config.get("voiceProfile","indian-tech-mentor")
    if voice_profile not in ("indian-tech-mentor","energetic-tech-creator","premium-ai-explainer"):raise ValueError("Invalid voice profile")
    universe=normalize(config.get("universe"))
    safe={
        "SCRIPT_MODE":mode,
        "UNIVERSE_CONFIG":json.dumps(universe,separators=(",",":")),
        "RENDER_FPS":"60" if quality=="1080p60" else "30", "QUALITY":quality,
        "THEME":config.get("theme","cinematic-tech"),"LANGUAGE":config.get("language","hinglish"),
        "AUDIENCE_LEVEL":config.get("audienceLevel","intermediate"),"PACING_MODE":config.get("pacingMode","adaptive"),
        "VOICE_SPEED":str(max(.75,min(1.5,float(config.get("voiceSpeed",1.0))))),
        "VOICE_PROFILE":voice_profile,
        "VIDEO_SPEED":str(max(.5,min(2,float(config.get("videoSpeed",1))))),
        "AVATAR_STYLE":style,"AVATAR_POSITION":position,"AVATAR_PRESENCE":str(round(presence)),
        "AVATAR_LIP_SYNC":str(config.get("avatarLipSync",True) is True).lower(),"AVATAR_GESTURES":str(config.get("avatarGestures",True) is True).lower(),
        "AVATAR_OUTFIT":outfit,"AVATAR_WALKING":str(config.get("avatarWalking",True) is True).lower(),"AVATAR_CINEMATIC_CAMERA":str(config.get("avatarCinematicCamera",True) is True).lower(),
        "ENABLE_SFX":str(config.get("enableSfx",True) is True).lower(),"ENABLE_BGM":str(config.get("enableBgm",True) is True).lower(),
    }
    with open(os.environ["GITHUB_ENV"],"a",encoding="utf-8") as f:
        for k,v in safe.items():
            v=str(v)
            if "\n" in v or "\r" in v: raise ValueError("Invalid configuration")
            f.write(f"{k}={v}\n")
if __name__=="__main__": main()
