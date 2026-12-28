#!/usr/bin/env python3
"""Puts the sound under a rendered film: mix.py <film.mp4> <cues.json> <audio folder> <out.mp4>

The audio folder is not in this repo (its music, effects and voices are licensed): voice/<line>.mp3, sfx/<name>.mp3
and music.mp3. The music steps back while somebody speaks. Needs ffmpeg (or FFMPEG=<path>)."""
import json, os, pathlib, subprocess, sys

film, cues, audio, out = sys.argv[1:5]; audio = pathlib.Path(audio); c = json.load(open(cues)); L = c["length"]
# effect: where its first hit is in the file, how much of it is used, its gain
SFX = {"boom": (0.0, 2.6, 0.5), "impact": (0.06, 3.0, 0.8), "click": (0.0, 0.2, 3.2), "pop": (0.03, 0.35, 1.5), "swish": (0.03, 0.4, 1.0), "whoosh": (1.4, 1.4, 1.6), "riser": (4.05, 4.3, 2.0), "typing": (0.19, 3.0, 0.8), "chime": (0.0, 1.2, 3.0), "ding": (0.0, 2.2, 1.5)}
LEAD = {"whoosh": 0.45, "riser": 1.2}
inputs, graph, voices, effects = ["-i", film], [], [], []
def add(path): inputs.extend(["-i", str(path)]); return inputs.count("-i") - 1
for name, at, length in c["voice"]:
    i = add(audio / "voice" / f"{name}.mp3"); graph.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={round(at * 1000)}:all=1[v{i}]"); voices.append(f"[v{i}]")
for name, at, gain, length in c["effects"]:
    hit, use, own = SFX[name]; lead = LEAD.get(name, hit); a = hit - lead; b = min(use, a + lead + length) if length else use
    i = add(audio / "sfx" / f"{name}.mp3"); fade = min(0.12, (b - a) / 3)
    graph.append(f"[{i}:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,afade=t=out:st={b - a - fade:.3f}:d={fade:.3f},volume={gain * own:.3f},adelay={max(0, round((at - lead) * 1000))}:all=1[e{i}]"); effects.append(f"[e{i}]")
m = add(audio / "music.mp3"); s = c["music"]["start"]
graph += [
    f"{''.join(voices)}amix={len(voices)}:normalize=0,highpass=f=80,acompressor=threshold=0.1:ratio=2.5:attack=8:release=120:makeup=1.6,apad=whole_dur={L},atrim=0:{L},asplit[voice][key]",
    f"{''.join(effects)}amix={len(effects)}:normalize=0,volume=0.55,apad=whole_dur={L},atrim=0:{L}[fx]",
    f"[{m}:a]atrim={s}:{s + L},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.4,afade=t=out:st={L - 2.6:.2f}:d=2.6,volume=0.62[bed]",
    "[bed][key]sidechaincompress=threshold=0.02:ratio=5:attack=25:release=380[low]",
    "[voice][low][fx]amix=3:normalize=0,loudnorm=I=-14.5:TP=-2:LRA=9,aresample=48000,alimiter=limit=0.8:level=false[a]",
]
subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-v", "error", "-y", *inputs, "-filter_complex", ";".join(graph), "-map", "0:v", "-map", "[a]", "-map_chapters", "-1", "-dn", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-t", str(L), "-movflags", "+faststart", out], check=True)
