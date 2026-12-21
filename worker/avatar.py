"""Generate a compact source-audio amplitude track from real decoded narration."""
import array, math, subprocess, sys

def speech_envelope(path, sample_hz=30):
    if sample_hz < 1 or sample_hz > 100: raise ValueError("Invalid envelope rate")
    rate=16000
    raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-vn","-ac","1","-ar",str(rate),"-f","s16le","-"],timeout=60)
    samples=array.array("h"); samples.frombytes(raw)
    if sys.byteorder!="little": samples.byteswap()
    if not samples: raise ValueError("Empty decoded narration")
    values=[]
    for i in range(math.ceil(len(samples)*sample_hz/rate)):
        chunk=samples[round(i*rate/sample_hz):round((i+1)*rate/sample_hz)]
        rms=math.sqrt(sum(float(x)*x for x in chunk)/max(1,len(chunk)))
        values.append(rms)
    peak=max(sorted(values)[int((len(values)-1)*.92)],600)
    return [round(max(0,min(1,(v-100)/peak)),3) for v in values]
