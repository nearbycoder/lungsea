"""Encode the approved takes from a local Sound export. See docs/sound.md."""
import re
import subprocess as sp
from pathlib import Path
from shutil import copyfile

source = Path(".work/sound")
dest = Path("site/sound")
dest.mkdir(parents=True, exist_ok=True)


def encode(take, name, start, end, target, rate, mono=False, loop=0):
    duration = end - start
    input_args = ["ffmpeg", "-hide_banner", "-nostats", "-ss", str(start),
                  "-t", str(duration), "-i", str(source / (take + ".wav"))]
    level = sp.run(input_args + ["-af", "ebur128=peak=true", "-f", "null", "-"],
                   capture_output=True, check=True, text=True).stderr.split("Summary:")[-1]
    integrated = float(re.search(r"I:\s*([-.\d]+)", level)[1])
    gain = target - integrated
    fade = min(0.24, duration / 12)
    filters = f"[0:a]volume={gain:.2f}dB,alimiter=limit=0.86:level=false:latency=true"
    if loop:
        # Shift the seam into the middle and blend the original tail and head.
        mid = duration / 2
        filters += (f",asplit=2[a][b];[a]atrim=start={mid},asetpts=PTS-STARTPTS[c];"
                    f"[b]atrim=end={mid}[d];[c][d]acrossfade=d={loop}:c1=qsin:c2=qsin")
    else:
        filters += f",afade=t=in:d=0.008,afade=t=out:st={duration - fade}:d={fade}"
    path = dest / (name + ".mp3")
    sp.run(input_args + ["-v", "error", "-filter_complex", filters, "-map_metadata", "-1",
                         "-ac", "1" if mono else "2", "-ar", "44100", "-codec:a", "libmp3lame",
                         "-b:a", f"{rate}k", "-y", str(path)], check=True)


for take, length in [("tide", 96), ("umbra", 108), ("return", 80)]:
    # Preserve the composed openings. The runtime schedules fade envelopes.
    encode(take, take, 0, length, -19, 128)

encode("water", "water", 0, 27, -24, 96, loop=2)
encode("motor", "motor", 0.3, 8.65, -22, 96, loop=0.9)
for take, start, end in [
    ("flash", 0, 3.4), ("bloom", 0, 4.4), ("winch", 0.05, 1.68),
    ("impact", 0, 0.9), ("exhale", 0.24, 6), ("jet", 0, 1.3),
    ("pip", 0, 2.65), ("glass", 0, 4.3), ("drum", 0.53, 4.25), ("pulse", 0, 1.5)
]:
    encode(take, take, start, end, -20, 96, mono=True)

for prefix, actor, segments in [
    ("n", "ruth1", [(0.28, 4.65), (5.25, 10.1), (10.88, 15.6), (16.52, 20.38), (21.48, 24.72)]),
    ("m", "ruth2", [(0.3, 4.98), (5.45, 10.76), (11.28, 16.56), (17.09, 21.45), (22.45, 27.83)]),
    ("r", "ruth3", [(0.1, 5.58), (6.25, 12.56), (13.18, 18.18), (19.1, 24.84), (25.61, 31.79)]),
    ("i", "island", [(0.39, 5.25), (5.74, 10.99), (11.86, 16.62), (17.45, 22.85)])
]:
    for i, (start, end) in enumerate(segments):
        encode(actor, prefix + str(i), start, end, -17, 96, mono=True)
# Optional return to the heart. Alternate voices and leave a little silence.
encode("homecoming", "i4", 0.22, 4.70, -17, 96, mono=True)
encode("farewell", "i5", 7.58, 9.90, -17, 96, mono=True)
encode("farewell", "i6", 12.04, 14.96, -17, 96, mono=True)
encode("pipline", "r5", 1.81, 5.74, -17, 96, mono=True)
encode("pipline", "r6", 6.03, 9.03, -17, 96, mono=True)
copyfile(dest / "n4.mp3", dest.parent / "media" / "voice.mp3")
