"""Rebuild normalized music samples from the local podcast archive (ffmpeg, numpy)."""
from pathlib import Path
import json
import subprocess
import numpy as np

root = Path(__file__).resolve().parents[1] / "public"
episodes = root / "podcast/ai-radio/episodes"
out = root / "assets/worlds"
out.mkdir(parents=True, exist_ok=True)
files = json.loads((root.parent / "src/episodes.json").read_text())
for genre, filename in files.items():
    source = episodes / filename
    ffmpeg = ["ffmpeg", "-nostdin", "-loglevel", "error", "-y"]
    # Look for a sustained musical passage inside the first song. Prefer stereo
    # energy over mono narration and reject quiet gaps or announcements.
    raw = subprocess.check_output(ffmpeg + ["-ss", "70", "-i", str(source), "-t", "110",
                                            "-vn", "-ar", "8000", "-ac", "2", "-f", "f32le", "-"])
    frames = np.frombuffer(raw, dtype="<f4").reshape(-1, 2000, 2)
    power = np.mean(frames**2, axis=(1, 2))
    side = np.mean((frames[:,:,0] - frames[:,:,1])**2, axis=1)
    score = power * (side + 0.00001)**0.4
    start = 70 + max(range(99), key=lambda s: np.quantile(score[s*4:s*4+48], 0.15))
    print(genre, start, flush=True)
    subprocess.run(ffmpeg + ["-ss", str(start), "-i", str(source), "-t", "12", "-vn",
        "-map_metadata", "-1", "-af", "atrim=duration=12,loudnorm=I=-17:TP=-2:LRA=8,afade=t=in:d=0.45,afade=t=out:st=10.6:d=1.4",
        "-ar", "44100", "-b:a", "128k", str(out / f"{genre}.mp3")], check=True)

# Measure the encoded samples for the travelling wave. Using these envelopes
# avoids routing Safari audio through a second, gesture-gated AudioContext.
levels = {}
for genre in files:
    raw = subprocess.check_output(["ffmpeg", "-loglevel", "error", "-i", str(out / f"{genre}.mp3"),
                                   "-ar", "8000", "-ac", "1", "-f", "f32le", "-"])
    frames = np.frombuffer(raw, dtype="<f4")[:96000].reshape(300, 320)
    rms = np.mean(frames**2, axis=1)**0.5
    levels[genre] = np.round(rms / np.max(rms) * 100).astype(int).tolist()
(root.parent / "src/levels.json").write_text(json.dumps(levels, separators=(",", ":")) + "\n")
