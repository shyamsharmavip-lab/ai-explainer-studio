"""Fit a rendered MP4 into a configured storage object budget, without resizing."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import tempfile


def fit_video(source, limit):
    source = Path(source).resolve()
    if limit <= 0 or not source.is_file() or source.stat().st_size == 0:
        raise ValueError('Invalid storage limit or missing/empty MP4')
    original = source.stat().st_size
    print(f'MP4 size: {original} bytes; storage budget: {limit} bytes', flush=True)
    if original <= limit:
        return False
    info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(source)]))
    duration = float(info['format']['duration'])
    if duration <= 0:
        raise ValueError('Invalid MP4 duration')
    audio = next(s for s in info['streams'] if s['codec_type'] == 'audio')
    audio_rate = int(audio.get('bit_rate') or 192000)
    # Copy audio to preserve narration and synchronization. Reserve mux overhead.
    video_rate = int(limit * 0.94 * 8 / duration - audio_rate)
    with tempfile.TemporaryDirectory(dir=source.parent) as tmp:
        output = Path(tmp) / 'fitted.mp4'
        for attempt in range(3):
            if video_rate < 100000:
                raise ValueError('Storage budget too small for this duration; increase limit or shorten video.')
            base = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(source), '-map', '0:v:0', '-c:v', 'libx264', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-b:v', str(video_rate), '-passlogfile', str(Path(tmp)/'pass')]
            subprocess.run(base + ['-pass', '1', '-an', '-f', 'null', os.devnull], check=True)
            subprocess.run(base + ['-pass', '2', '-map', '0:a:0', '-c:a', 'copy', '-movflags', '+faststart', str(output)], check=True)
            size = output.stat().st_size
            print(f'Compression attempt {attempt+1}: {size} bytes', flush=True)
            if 0 < size <= limit:
                os.replace(output, source)
                return True
            video_rate = int(video_rate * min(0.85, limit / size * 0.9))
    raise ValueError('Could not fit MP4 within storage budget; original retained.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('path')
    parser.add_argument('--limit', type=int, default=int(os.environ.get('VIDEO_MAX_BYTES') or '47000000'))
    args = parser.parse_args()
    try:
        fit_video(args.path, args.limit)
    except Exception as exc:
        error = Path('worker/.cache/job_error.txt')
        error.parent.mkdir(parents=True, exist_ok=True)
        error.write_text(f'Video storage preparation failed: {exc}', encoding='utf-8')
        raise
