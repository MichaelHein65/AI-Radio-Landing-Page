import levels from "./levels.json";

// The same clock drives the audio and the light trails. Each level represents
// 40 ms of the finished recording. Nothing is sampled from the microphone.
export function sampleWave(audio, reduced) {
  let frame;
  function clear() {
    cancelAnimationFrame(frame);
    const canvas = document.querySelector(".sample-wave");
    if (canvas) canvas.hidden = true;
  }
  function draw() {
    clear();
    const canvas = document.querySelector(".sample-wave");
    const envelope = levels[audio.src.split("/").pop().split(".")[0]];
    if (!canvas || !envelope || audio.paused || reduced.matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.hidden = false;
    const { width, height } = canvas;
    const accent = getComputedStyle(canvas).color;
    function tick() {
      const t = audio.currentTime;
      const pos = t * 25;
      const at = i => envelope[i] || 0;
      const lo = Math.floor(pos);
      const power = (at(lo) + (at(lo + 1) - at(lo)) * (pos - lo)) / 100;
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = accent;
      for (let layer = 0; layer < 9; layer++) {
        ctx.beginPath();
        ctx.lineWidth = layer === 0 ? 2 : 1;
        ctx.globalAlpha = Math.min(1, t * 3, Math.max(0, 12 - t)) * (layer === 0 ? .9 : .4);
        for (let x = 0; x <= width; x += 4) {
          const u = x / width;
          const phase = u * 15 - t * 2 + layer * .13;
          const swell = Math.sin(phase) * Math.cos(u * 5 + t * .6);
          const echo = Math.sin(phase * 2.2 + layer * .08) * .23;
          ctx.lineTo(x, height / 2 + (swell + echo) * (22 + 52 * power + layer * 1.8));
        }
        ctx.stroke();
      }
      frame = requestAnimationFrame(tick);
    }
    tick();
  }
  audio.addEventListener("playing", draw);
  for (const event of ["pause", "waiting", "ended", "emptied"]) audio.addEventListener(event, clear);
  reduced.addEventListener("change", draw);
  return { draw, clear };
}
