import os, json
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

def upload_to_youtube():
    with open("selected_topic.json") as f:
        meta = json.load(f)

    creds = Credentials(
        token=None,
        refresh_token=os.environ["YOUTUBE_REFRESH_TOKEN"].strip(),
        token_uri="https://oauth2.googleapis.com/token",
        client_id=os.environ["YOUTUBE_CLIENT_ID"].strip(),
        client_secret=os.environ["YOUTUBE_CLIENT_SECRET"].strip(),
        scopes=["https://www.googleapis.com/auth/youtube.upload"],
    )

    youtube = build("youtube", "v3", credentials=creds)

    body = {
        "snippet": {
            "title": meta["youtube_title"][:95],
            "description": meta["youtube_description"],
            "tags": meta.get("youtube_tags", ["Shorts", "Tech"]),
            "categoryId": "28",  # Science & Technology
        },
        "status": {
            "privacyStatus": "public",
            "selfDeclaredMadeForKids": False,
            "hasPaidProductPlacement": False,
        },
    }

    media = MediaFileUpload("worker/video-engine/out/video.mp4", mimetype="video/mp4", resumable=True)
    request = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"[YouTube Upload] {int(status.progress() * 100)}%")

    print(f"[YouTube Published] https://youtube.com/shorts/{response['id']}")

if __name__ == "__main__":
    upload_to_youtube()