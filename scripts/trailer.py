"""Cut the 60-second browser trailer from the real-time capture and approved masters."""
from pathlib import Path
from subprocess import run
import sys

FILM = Path(".work/film")
SOUND = Path(".work/sound")
WEB = Path("site/media")
FF = ["ffmpeg", "-nostdin", "-v", "error", "-y"]
fps = 30


def ff(*args):
    run(FF + [str(a) for a in args], check=True)


def plates():
    for name, frame in [("bellmouth", 107), ("lattice", 1599), ("kilns", 657), ("nightwell", 2936)]:
        ff("-threads", 2, "-ss", frame / fps, "-i", FILM / "voyage.mp4",
           "-frames:v", 1, "-c:v", "libwebp", "-quality", 93, WEB / (name + ".webp"))


# Edit out frame (exclusive), source in frame, width of a centred 16:9
# detail. All footage plays at the game's actual speed. No simulated HUD.
CUT = [
    (144,   0, 1600),     # Highwater and the first catch
    (267,   1160, 1376),  # back to open water
    (360,   2790, 1248),  # the hunter
    (450,   406, 1600),   # crossing the veil
    (537,   605, 1440),   # close to the vent
    (645,   1471, 1600),  # into the Lattice
    (844,   1579, 1280),  # flash and graft
    (900,   2185, 1536),  # a comb unfurls
    (1140,  3273, 1408),  # the first words
    (1224,  3595, 1408),  # the line goes out
    (1308,  3900, 1600),  # pass the hunter
    (1389,  4926, 1600),  # hook under the harbour
    (1539,  5040, 1600),  # haul
    (1620,  5502, 1312),  # surf the breath up the flue
    (1800,  None, 1280),  # close
]


def picture():
    args, filters = [], []
    last = 0
    for i, (end, source, width) in enumerate(CUT):
        length = end - last
        if source is not None:
            args += ["-threads", 1, "-ss", source / fps, "-t", (length + 2) / fps, "-i", FILM / "voyage.mp4"]
            height = width * 9 // 16
            processing = f"crop={width}:{height},scale=1280:720:flags=lanczos"
            if not i:
                processing += ",fade=in:n=22:color=0x02162b"
            if end == 1620:
                processing += ",fade=out:s=68:n=13:color=0xabe9dd"
        else:
            args += ["-threads", 1, "-loop", 1, "-framerate", fps, "-t", 6.1, "-i", FILM / "card.png"]
            processing = ("scale=1280:720:out_color_matrix=bt709:flags=lanczos,"
                          "fade=in:n=14:color=0xabe9dd,fade=out:s=165:n=15:color=0x02162b")
        filters.append(f"[{i}:v]{processing},format=yuv420p,setsar=1,"
                       f"trim=end_frame={length},setpts=N/({fps}*TB)[cut{i}]")
        last = end
    filters.append("".join(f"[cut{i}]" for i in range(len(CUT))) + f"concat=n={len(CUT)}:v=1:a=0[v]")
    ff(*args, "-filter_complex_threads", 3, "-filter_complex", ";".join(filters), "-map", "[v]",
       "-c:v", "libx264", "-profile:v", "high", "-level:v", "3.1", "-preset", "medium",
       "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
       "-r", 30, "-threads", 4, "-crf", 21.5, "-maxrate", "3500k", "-bufsize", "6600k", "-g", 60,
       "-map_metadata", -1, FILM / "cut.mp4")


def mix():
    args, filters, tracks = [], [], []

    def clip(take, at, start, end, gain, fade=.08, extra="", roll=.015):
        # Gains are dB relative to the delivered 48 kHz masters, before encoding.
        i = len(tracks)
        length = end - start
        args.extend(["-threads", 1, "-ss", start, "-t", length, "-i", SOUND / (take + ".wav")])
        delay = round(at * 1000)
        tail = max(0, length - fade)
        filters.append(f"[{i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,"
                       f"asetpts=PTS-STARTPTS,volume={gain}dB,afade=in:d={roll},afade=out:st={tail}:d={fade},"
                       f"{extra}adelay=delays={delay}:all=1[x{i}]")
        tracks.append(f"[x{i}]")

    def envelope(stops):
        # Continuous level rides preserve the dynamics between voice cues.
        expr = str(stops[-1][1])
        for (a, x), (b, y) in reversed(list(zip(stops, stops[1:]))):
            expr = f"if(lt(t,{b}),{x}+({y-x})*(t-{a})/{b-a},{expr})"
        return "volume='pow(10,(" + expr + ")/20)':eval=frame,"

    clip("trailer", 0, 0, 60, 0, extra=envelope([
        (0, 20), (4, 16), (7, 12), (11.7, 12), (12, 11), (12.9, 8), (20, 8), (22.5, 4),
        (25.4, 0), (26.9, 5), (30.1, 6), (32, 3), (36.7, 4), (37.95, 1), (38.6, 1),
        (39.1, -7), (48.1, -7), (49.8, -6), (50.6, 0), (53.8, -1.5), (57, 4), (60, 5)
    ]))
    # Ruth. Silent handles keep the starts of aspirated words intact.
    for start, end, level in [(1.21, 5, 17.5), (5.2, 8.9, 18), (9.1, 12.24, 20.5),
                              (12.6, 17.91, 18.8)]:
        clip("logA", start, start, end, level, extra="highpass=f=72,")
    clip("grove", 19.04, 2.05, 8.91, 23, extra="highpass=f=72,")
    for at, start, end, level in [(38.82, 6.95, 12, 18.65),
                                  (44, 12.32, 15.12, 19.2), (46.95, 15.25, 19.1, 17),
                                  (54.75, 19.45, 21.75, 15.5)]:
        clip("logB", at, start, end, level, extra="highpass=f=72,")
    clip("island", 32, .39, 5.25, 19.7, extra="lowpass=f=5000,aecho=.92:.97:226:.19,")

    # Water and motors, then one-shots locked to the corresponding actions.
    clip("water", 0, 0, 24.8, -9, fade=2.1, roll=.36)
    clip("water", 22.7, 2.1, 24, -11, fade=2.5, roll=2)
    clip("water", 42.1, 3, 20.8, -10, fade=2, roll=1.8)
    for t, length in [(4.18, 4.1), (12.1, 5.5), (18, 4.35), (38.05, 5.5), (44.55, 6.4)]:
        clip("motor", t, .3, length + .3, 12, fade=.6, roll=.24)
    for t, gain in [(3.2, 5.5), (13.05, 4), (24.8, 2), (44.24, 5.1)]:
        clip("winch", t, .05, 1.68, gain)
    clip("pip", 5.09, .14, 2.53, -3.1)
    clip("drum", 8.87, .51, 4.1, 3.35)
    clip("jet", 11.93, 0, 1.3, -.5)
    clip("flash", 14.32, 0, 2.94, -15)
    clip("exhale", 15.36, .24, 3.35, -10.2, fade=.75)
    clip("glass", 18.19, .2, 4.3, .4)
    clip("flash", 24.62, .02, 3.25, -11)
    clip("bloom", 25.86, 0, 4.4, .55)
    clip("jet", 28.18, 0, 1.28, -.45)
    clip("pulse", 30.1, 0, 1.44, 2.5)
    for t in [31.32, 33.7, 36.1]:
        clip("pulse", t, 0, 1.42, -1.8)
    clip("drum", 37.84, .53, 4.25, 5.15)
    clip("jet", 41.03, 0, 1.28, -5.5)
    for t in [47, 49.43, 51.23]:
        clip("impact", t, .02, .89, 6.8)
    clip("exhale", 50.82, .24, 5.97, -5.2, fade=1.5)
    clip("jet", 52.28, 0, 1.29, .75)
    clip("glass", 54, .03, 4.28, 3.2, fade=1.1)
    filters.append("".join(tracks) + f"amix=inputs={len(tracks)}:normalize=0:duration=first,"
                   "alimiter=limit=.81:level=false:latency=true,atrim=end=60[mix]")
    ff(*args, "-filter_complex_threads", 2, "-filter_complex", ";".join(filters), "-map", "[mix]",
       "-c:a", "pcm_s24le", FILM / "mix.wav")


def mux():
    ff("-i", FILM / "cut.mp4", "-i", FILM / "mix.wav", "-map", "0:v:0", "-map", "1:a:0",
       "-map_metadata", -1, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", 48000,
       "-movflags", "+faststart", WEB / "trailer-720.mp4")


if __name__ == "__main__":
    jobs = {"plates": plates, "picture": picture, "mix": mix, "mux": mux}
    for name in (sys.argv[1:] or jobs):
        jobs[name]()
