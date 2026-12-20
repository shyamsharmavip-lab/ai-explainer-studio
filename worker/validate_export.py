import sys, json, subprocess


def validate_mp4(path: str):
    cmd = [
        "ffprobe", "-v", "error", "-print_format", "json",
        "-show_streams", "-show_format", path,
    ]
    data = json.loads(subprocess.check_output(cmd, text=True))
    streams = data.get("streams", [])
    v = next((s for s in streams if s.get("codec_type") == "video"), None)
    a = next((s for s in streams if s.get("codec_type") == "audio"), None)

    assert v is not None, "Missing video stream"
    assert a is not None, "Missing audio stream"
    assert v.get("width") == 1080, f"Expected width 1080, got {v.get('width')}"
    assert v.get("height") == 1920, f"Expected height 1920, got {v.get('height')}"
    assert v.get("codec_name") == "h264", f"Expected h264, got {v.get('codec_name')}"
    assert a.get("codec_name") == "aac", f"Expected aac, got {a.get('codec_name')}"
    print(f"PASS: {path} -> {v['width']}x{v['height']} {v['codec_name']}/{a['codec_name']}")


if __name__ == "__main__":
    validate_mp4(sys.argv[1])