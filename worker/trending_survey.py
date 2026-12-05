import os, json, time, urllib.request, xml.etree.ElementTree as ET
from google import genai
from pydantic import BaseModel
from supabase import create_client

NICHES = [
    {
        "slug": "salesforce_agentforce",
        "label": "Salesforce & Agentforce",
        "feed": "https://developer.salesforce.com/blogs/feed",
        "seed_topics": [
            "How Agentforce Reasoning Engine chooses Apex Actions",
            "Salesforce Data Cloud Zero-Copy architecture explained",
            "Governor Limits in Salesforce Apex triggers made simple",
        ],
    },
    {
        "slug": "microsoft",
        "label": "Microsoft & Azure",
        "feed": "https://devblogs.microsoft.com/feed/",
        "seed_topics": [
            "How Microsoft Semantic Kernel orchestrates AI agents",
            "Azure Functions cold start vs Flex Consumption explained",
            "How .NET Minimal APIs handle high-throughput microservices",
        ],
    },
    {
        "slug": "ai_llm_ml",
        "label": "AI, LLMs & Machine Learning",
        "feed": "https://huggingface.co/blog/feed.xml",
        "seed_topics": [
            "How KV-Cache speeds up LLM token generation",
            "RAG vs Fine-Tuning: which one your app actually needs",
            "How LoRA fine-tunes billion-parameter models on 1 GPU",
        ],
    },
    {
        "slug": "claude_agents",
        "label": "Claude & Agentic Workflows",
        "feed": "https://www.anthropic.com/news/rss.xml",
        "seed_topics": [
            "How Claude Model Context Protocol (MCP) connects tools",
            "Prompt Caching in Claude: cut API latency by 80%",
            "Building deterministic guardrails for Claude coding agents",
        ],
    },
    {
        "slug": "dev_math",
        "label": "Math for Software Developers",
        "feed": "https://hnrss.org/newest?q=mathematics+programming",
        "seed_topics": [
            "Cosine Similarity explained visually for Vector Databases",
            "Big-O Time Complexity: O(1) vs O(log n) vs O(n log n)",
            "Modular Arithmetic behind HTTPS encryption and hashing",
        ],
    },
    {
        "slug": "fresher_guide",
        "label": "Tech Industry Guide for Freshers",
        "feed": "https://dev.to/feed/tag/beginners",
        "seed_topics": [
            "REST vs GraphQL vs gRPC: what freshers must know",
            "How Git Rebase vs Git Merge works in real teams",
            "What happens in the 50ms after you hit Enter on a URL",
        ],
    },
]

class SurveyPick(BaseModel):
    niche_slug: str
    niche_label: str
    topic: str
    youtube_title: str
    youtube_description: str
    youtube_tags: list[str]

def fetch_headlines(url: str, limit: int = 5) -> list[str]:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            xml_data = resp.read()
        root = ET.fromstring(xml_data)
        titles = [item.text.strip() for item in root.findall(".//item/title") if item.text]
        if not titles:
            titles = [entry.text.strip() for entry in root.findall(".//{http://www.w3.org/2005/Atom}entry/{http://www.w3.org/2005/Atom}title") if entry.text]
        return titles[:limit]
    except Exception:
        return []

def run_survey():
    sb = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])
    past = sb.table("video_projects").select("topic").order("created_at", desc=True).limit(50).execute()
    past_topics = [row["topic"] for row in (past.data or [])]

    # Rotate niche by day-of-year so all niches get balanced coverage
    day_index = int(time.time() // 86400)
    chosen_niche = NICHES[day_index % len(NICHES)]
    live_headlines = fetch_headlines(chosen_niche["feed"]) or chosen_niche["seed_topics"]

    client = genai.Client(api_key=os.environ["GEMINI_API_KEY"].strip())
    prompt = f"""You are a viral tech YouTube Shorts producer for the channel 'Cloud & Code 60'.
    Target Niche: {chosen_niche['label']} (slug: {chosen_niche['slug']})
    Live Trending Headlines: {json.dumps(live_headlines)}
    Seed Backup Ideas: {json.dumps(chosen_niche['seed_topics'])}
    Already Covered Topics (DO NOT REPEAT): {json.dumps(past_topics)}

    Pick ONE high-demand, beginner-friendly 60-second visual tutorial topic from the live headlines (or synthesize a fresh trending topic in this exact niche).
    Generate:
    - niche_slug: exact string "{chosen_niche['slug']}"
    - niche_label: "{chosen_niche['label']}"
    - topic: clear 6-10 word video prompt
    - youtube_title: catchy Shorts title under 70 chars with #Shorts
    - youtube_description: 3-line SEO summary + relevant hashtags
    - youtube_tags: 8 relevant search tags"""

    for model_name in ["gemini-3.8-flash", "gemini-3.5-flash-lite"]:
        try:
            res = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config={"response_mime_type": "application/json", "response_schema": SurveyPick},
            )
            pick = json.loads(res.text)
            break
        except Exception as e:
            print(f"[Survey warning] {model_name}: {e}")
            time.sleep(5)
    else:
        pick = {
            "niche_slug": chosen_niche["slug"],
            "niche_label": chosen_niche["label"],
            "topic": chosen_niche["seed_topics"][0],
            "youtube_title": f"{chosen_niche['seed_topics'][0]} in 60s #Shorts",
            "youtube_description": f"Learn {chosen_niche['seed_topics'][0]} in 60 seconds! #Shorts #Tech",
            "youtube_tags": ["tech", "programming", "shorts", chosen_niche["slug"]],
        }

    # Insert tracking row into Supabase so it also shows in your web dashboard
    row = sb.table("video_projects").insert({
        "topic": pick["topic"],
        "voice_id": "en-US-AndrewNeural",
        "aspect_ratio": "9:16",
        "status": "QUEUED",
        "progress": 5,
    }).execute()
    pick["project_id"] = row.data[0]["id"]

    with open("selected_topic.json", "w") as f:
        json.dump(pick, f, indent=2)

    print(f"[Survey Selected] Niche={pick['niche_label']} | Topic={pick['topic']} | ID={pick['project_id']}")

if __name__ == "__main__":
    run_survey()