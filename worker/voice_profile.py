"""Stable narration presets. WPM targets are planner targets, not provider guarantees."""
PROFILES={
 "indian-tech-mentor":{"label":"Indian Tech Mentor","pitch":"-3Hz","wpm":155,"direction":"Warm, confident, friendly urban Indian male engineer. Conversational technical delivery; lively hook, clear explanations, natural punctuation and short pauses, emphasize English technical keywords without exaggeration."},
 "energetic-tech-creator":{"label":"Energetic Tech Creator","pitch":"+1Hz","wpm":165,"direction":"Energetic but clear, friendly Indian software engineer; use quick hooks, crisp clauses, restrained enthusiasm and short pauses."},
 "premium-ai-explainer":{"label":"Premium AI Explainer","pitch":"-5Hz","wpm":145,"direction":"Calm authoritative Indian technology mentor; warm, measured, thoughtful sentence rhythm and well-placed pauses."}
}
def voice_profile(key):return PROFILES.get(key,PROFILES["indian-tech-mentor"])
