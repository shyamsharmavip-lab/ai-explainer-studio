"""Per-project, private validated script checkpoints; no public GitHub cache/artifacts."""
import hashlib,json,os,re,tempfile
from pathlib import Path
from urllib.parse import quote
import requests
from ai_providers import wall_timeout

SCHEMA_VERSION="3.9.1-checkpoint-v1"
MAX_BYTES=8_000_000
def fingerprint(*parts):
    return hashlib.sha256(json.dumps([SCHEMA_VERSION,*parts],sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()

class ScriptCheckpoint:
    def __init__(self,project,job_key,root="worker/.cache/scripts"):
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,128}",project): raise ValueError("Invalid project identifier")
        self.project,self.job_key=project,job_key
        self.root=Path(root)/project
        self.enabled=(os.getenv("SCRIPT_CACHE_ENABLED") or "true").lower()=="true"
        self.base=os.getenv("SUPABASE_URL","").rstrip("/")
        self.secret=os.getenv("SUPABASE_SERVICE_KEY","").strip()
        self.remote=self.enabled and bool(self.base and self.secret) and (os.getenv("SCRIPT_REMOTE_CACHE") or "true").lower()=="true"
    def _key(self,label): return fingerprint(self.job_key,label)
    def _url(self,key,read=False):
        return self.base+"/storage/v1/object/"+("authenticated/" if read else "")+"video-metadata/"+quote(f"{self.project}/checkpoints/{key}.json",safe="/")
    def _headers(self): return {"Authorization":"Bearer "+self.secret,"apikey":self.secret}
    def _decode(self,raw,key,validator):
        if len(raw)>MAX_BYTES: raise ValueError("Oversized cache")
        item=json.loads(raw)
        if item.get("version")!=SCHEMA_VERSION or item.get("project")!=self.project or item.get("key")!=key: raise ValueError("Cache mismatch")
        return validator(item["value"])
    def _write_local(self,key,raw):
        self.root.mkdir(parents=True,exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=self.root,delete=False) as f:
            f.write(raw);path=f.name
        os.replace(path,self.root/(key+".json"))
    def get(self,label,validator):
        if not self.enabled:return None
        key=self._key(label)
        try:
            value=self._decode((self.root/(key+".json")).read_bytes(),key,validator)
            print("[Checkpoint] Local hit",flush=True);return value
        except (OSError,ValueError,TypeError,KeyError,AttributeError): pass
        if not self.remote:return None
        try:
            with wall_timeout(8):
                r=requests.get(self._url(key,True),headers=self._headers(),timeout=(3,7),allow_redirects=False)
                if r.status_code!=200:return None
                value=self._decode(r.content,key,validator)
            try:self._write_local(key,r.content)
            except OSError:pass
            print("[Checkpoint] Private remote hit",flush=True);return value
        except Exception:
            print("[Checkpoint] Remote read unavailable or invalid; treating as cache miss",flush=True);return None
    def put(self,label,value):
        if not self.enabled:return
        key=self._key(label)
        raw=json.dumps({"version":SCHEMA_VERSION,"project":self.project,"key":key,"value":value},ensure_ascii=False,allow_nan=False).encode()
        if len(raw)>MAX_BYTES:return
        try:self._write_local(key,raw)
        except OSError:print("[Checkpoint] Local write unavailable",flush=True)
        if self.remote:
            try:
                with wall_timeout(8):
                    r=requests.post(self._url(key),headers={**self._headers(),"Content-Type":"application/json","x-upsert":"true"},data=raw,timeout=(3,7),allow_redirects=False)
                    if not r.ok:raise ValueError("Remote storage rejected checkpoint")
                print("[Checkpoint] Saved privately",flush=True)
            except Exception:print("[Checkpoint] Remote save unavailable; continuing with local checkpoint",flush=True)
