"""Original procedural ambient score and soft transition cue; no external music."""
import math,wave,struct
from pathlib import Path

def generate_assets(output):
    output=Path(output); output.mkdir(parents=True,exist_ok=True)
    rate=48000
    def write(name, seconds, func):
        n=int(rate*seconds)
        with wave.open(str(output/name),"wb") as f:
            f.setparams((1,2,rate,0,"NONE","not compressed"))
            f.writeframes(b"".join(struct.pack("<h",int(max(-1,min(1,func(i/rate)))*32767)) for i in range(n)))
    write("ambient.wav",8,lambda t:.19*sum(math.sin(2*math.pi*f*t) for f in (110,164.75,220))/3*(.75+.25*math.cos(2*math.pi*t/4)))
    write("cue.wav",.32,lambda t:.40*math.sin(2*math.pi*(210*t+900*t*t))*math.sin(math.pi*t/.32)**2)
if __name__=="__main__":
    generate_assets("worker/video-engine/public/sound")
