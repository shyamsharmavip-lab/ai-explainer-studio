"""Store production sidecars privately; never print prompt or sidecar contents."""
import os,mimetypes
from pathlib import Path
from urllib.parse import quote
import requests
root=Path("worker/video-engine/out/metadata")
def upload_metadata():
    key=os.environ["SUPABASE_SERVICE_KEY"]
    project=os.environ["PROJECT_ID"]
    base=os.environ["SUPABASE_URL"].rstrip("/")+"/storage/v1/object/video-metadata/"
    if not root.is_dir():raise RuntimeError("No metadata to upload")
    for file in root.iterdir():
        if not file.is_file():continue
        url=base+quote(f"{project}/{file.name}",safe="/")
        headers={"Authorization":f"Bearer {key}","apikey":key,"Content-Type":mimetypes.guess_type(file.name)[0] or "application/octet-stream","x-upsert":"true"}
        with file.open("rb") as f: response=requests.post(url,headers=headers,data=f,timeout=45)
        response.raise_for_status()
if __name__=="__main__":upload_metadata()
