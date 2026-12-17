import episodes from "./episodes.json";
import { HOUR, airtimes, localTimes } from "./airtimes.js";
import { sampleWave } from "./sample-wave.js";
import { tourLabels, worldsFor } from "./worlds.js";

const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`;
const pad = number => String(number).padStart(2, "0");
const asset = key => `/assets/worlds/${key}`;

export function renderJourney({ config, locale, t, description, escape, textbook }) {
  const ui = tourLabels(locale);
  const worlds = worldsFor(config.shows, locale, description);
  function more(key, id) {
    const url = new URL(`episodes/${episodes[key]}`, config.station.podcastUrl);
    const book = textbook({ showId: id }, false);
    return `<a class="full-show" target="_blank" rel="noopener" href="${escape(url.href)}">
      ${icon("podcast")}<span>${ui.full}</span>${icon("arrow-up-right")}
    </a>
    ${book ? `<a class="read" target="_blank" rel="noopener" href="${escape(book)}"
     aria-label="Textbook" title="Textbook">${icon("book-open")}</a>` : ""}`;
  }
  return `
    <section class="journey" id="radio" style="--count:${worlds.length}" aria-label="${ui.worlds}">
      <div class="stage">
        <article inert class="scene intro">
          <img class="scenery" fetchpriority="high" src="${asset("studio")}.webp" alt="">
          <div class="scene-copy">
            <div class="eyebrow"><span></span>High Quality AI Music</div>
            <h1>Mike’s <em>AI Radio</em></h1>
            <p>${worlds.length} ${ui.worlds}. ${ui.line}</p>
            <div class="scene-actions">
              <button type="button" class="listen" data-play-toggle>${icon("play")}<span>${ui.live}</span></button>
              <button type="button" class="tour-start" id="startTour">${icon("headphones")}${ui.start}</button>
            </div>
          </div>
          <button type="button" class="scroll-hint" data-goto="1">${icon("arrow-down")}${ui.scroll}</button>
        </article>
        ${worlds.map(({key, id, genre, title, copy, accent}, i) => `
          <article inert class="scene chapter" data-show="${escape(id)}" style="--accent:${accent}" data-clip="${asset(key)}.mp3">
            <img class="scenery" data-src="${asset(key)}.webp" alt="" decoding="async">
            <div class="scene-copy">
              <div class="eyebrow"><span></span>${pad(i + 1)} / ${worlds.length} &nbsp; · &nbsp; ${genre}<b class="on-air" hidden>${t("hero.now")}</b></div>
              <h2 tabindex="-1" class="${title.length > 17 ? "long" : ""}">${escape(title)}</h2>
              <p>${escape(copy)}</p>
              <div class="airtime">${icon("calendar-days")}<span></span><time></time></div>
              <div class="scene-actions">
                <button class="sample" type="button">${icon("play")}${icon("pause")}<span>${ui.sample}</span> <small>0:12</small></button>
                ${more(key, id)}
              </div>
            </div>
          </article>`).join("")}
        <canvas aria-hidden="true" class="sample-wave" width="1600" height="220" hidden></canvas>
        <div class="fireflies" aria-hidden="true">${Array.from({ length: 28 }, (_,i) =>
          `<i style="left:${i*47%99}%;top:${i*29%91+7}%;animation-delay:-${i*0.71}s;animation-duration:${5+i%6}s"></i>`).join("")}</div>
        <div class="tour-controls" hidden>
          <button type="button" class="auto-sound" aria-pressed="false">${icon("volume-x")}${icon("volume-2")}${ui.auto}</button>
          <div class="steps">${worlds.map(({title},i)=>`<button type="button" data-goto="${i+1}" aria-label="${escape(title)}" title="${escape(title)}"></button>`).join("")}</div>
          <button type="button" class="step" data-relative="-1" aria-label="${t("program.prev")}">${icon("arrow-up")}</button>
          <button type="button" class="step" data-relative="1" aria-label="${t("program.next")}">${icon("arrow-down")}</button>
        </div>
      </div>
    </section>`;
}

// Keep one audio element unlocked by a user gesture, including on mobile Safari.
export function createJourney({ beforeAudio, volume, t }) {
  const audio = new Audio();
  audio.preload = "none";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wave = sampleWave(audio, reduced);
  let scenes, root, controls, steps, ui;
  let active = 0, automatic = false, playing = null, failed = null;
  let pending, frame, stepSize, settling, tourTop, radius;
  let wheelStart = null;
  const swipeThreshold = 48; // CSS pixels, regardless of display size
  const restDelay = 90;

  function updateButtons() {
    controls.querySelector(".auto-sound").setAttribute("aria-pressed", automatic);
    scenes.slice(1).forEach((scene, i) => {
      const current = playing === i+1;
      const button = scene.querySelector(".sample");
      button.classList.toggle("running", current);
      button.querySelector("span").textContent = current ? t("player.pause") : failed === i+1 ? ui.retry : ui.sample;
      button.querySelector("small").textContent = current ? `0:${pad(Math.ceil(Math.max(0, 12 - audio.currentTime)))}` : "0:12";
    });
  }
  audio.ontimeupdate = () => {
    if (!playing) return;
    const button = scenes[playing].querySelector(".sample");
    button.querySelector("small").textContent = `0:${pad(Math.ceil(Math.max(0, 12 - audio.currentTime)))}`;
    button.style.setProperty("--elapsed", `${Math.min(100, audio.currentTime / 12 * 100)}%`);
  };
  audio.onended = () => { playing = null; updateButtons(); };

  function stop(disarm = true) {
    clearTimeout(pending);
    if (!root) return;
    if (disarm) automatic = false;
    playing = null;
    audio.pause();
    updateButtons();
  }

  async function play(index) {
    clearTimeout(pending);
    const src = scenes[index].dataset.clip;
    failed = null;
    playing = index;
    audio.muted = volume() === 0;
    audio.volume = volume();
    scenes[index].querySelector(".sample").style.setProperty("--elapsed", "0%");
    audio.src = src;
    updateButtons();
    try {
      await audio.play();
    } catch (error) {
      if (playing !== index || error.name === "AbortError") return;
      failed = index;
      stop();
    }
  }

  function go(index) {
    clearTimeout(settling);
    wheelStart = null;
    if (index >= scenes.length) {
      document.querySelector("#programm").scrollIntoView();
      return;
    }
    const distance = Math.abs(index - active);
    window.scrollTo({ top: tourTop + stepSize * index, behavior: reduced.matches || distance > 1 ? "instant" : "smooth" });
  }

  function activate(index) {
    const movedFocus = scenes[active]?.contains(document.activeElement);
    if (scenes[active]) scenes[active].inert = true;
    active = index;
    scenes[index].inert = false;
    controls.hidden = !index;
    steps.forEach((step, i) => step.setAttribute("aria-current", index === i+1));
    root.style.setProperty("--current", scenes[index].style.getPropertyValue("--accent") || "#ff872f");
    if (movedFocus) {
      scenes[index].hidden = false;
      scenes[index].querySelector("h2, .listen").focus({preventScroll:true});
    }
    if (playing !== index && (playing || automatic)) {
      stop(!index);
      if (automatic) pending = setTimeout(() => play(index), 230);
    }
  }

  // Observe the actual native scroll, including momentum. Never consume a
  // wheel event: pinch zoom, menus and the page below the tour stay native.
  function onWheel(event) {
    if (!root || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    if (position() < 0 || position() > scenes.length - 1) return;
    if (event.target.closest?.("details, .playlist-items")) return;
    if (wheelStart === null) wheelStart = active;
    clearTimeout(settling);
    settling = setTimeout(finishScroll, restDelay);
  }

  function position() {
    return (window.scrollY - tourTop) / stepSize;
  }

  function finishScroll() {
    const start = wheelStart;
    wheelStart = null;
    const pos = position();
    if (pos < 0 || pos > scenes.length - 1) return;
    const nearest = Math.round(pos);
    if (start !== null) {
      // A short deliberate swipe advances one chapter. A longer fling
      // lands on the closest chapter, without adding an extra step.
      const distance = (pos - start) * stepSize;
      const target = nearest === start && Math.abs(distance) >= swipeThreshold
        ? start + Math.sign(distance) : nearest;
      if (Math.abs(pos - target) * stepSize > 1) go(target);
      else reveal(target);
      return;
    }
    // Leave keyboard, touch and scrollbar positions alone. Finish just the
    // visual transition when they come to rest between two chapters.
    const begin = performance.now();
    function finish(now) {
      const t = Math.min(1, (now - begin) / 170);
      reveal(nearest + (pos - nearest) * (1 - t) ** 3);
      frame = t < 1 ? requestAnimationFrame(finish) : null;
    }
    if (!reduced.matches && pos !== nearest) frame = requestAnimationFrame(finish);
  }

  function paint() {
    frame = null;
    if (!root) return;
    const pos = position();
    const last = scenes.length - 1;
    const progress = Math.max(0, Math.min(last, pos));
    const index = Math.round(progress);
    if (index !== active) activate(index);
    if ((pos > last + .6 || pos < -.5) && (automatic || playing)) stop();
    document.querySelector(".site-header").classList.toggle("solid", index !== 0);
    clearTimeout(settling);
    if (pos !== progress) wheelStart = null;
    if (wheelStart !== null || progress !== index) settling = setTimeout(finishScroll, restDelay);
    reveal(reduced.matches ? index : progress);
  }

  function reveal(progress) {
    const from = Math.floor(progress);
    const amount = progress - from;
    scenes.forEach((scene, i) => {
      if (i < from-1 || i > from+2) {
        if (!scene.hidden) scene.hidden = true;
        return;
      }
      const art = scene.querySelector(".scenery");
      if (!art.hasAttribute("src")) art.src = art.dataset.src;
      const incoming = i === from+1;
      const hide = i !== from && !(incoming && amount > 0);
      if (scene.hidden !== hide) scene.hidden = hide;
      if (scene.hidden) return;
      const visible = incoming ? amount : 1-amount;
      scene.style.clipPath = incoming && amount < 1 ? `circle(${amount * radius}px at 73% 37%)` : "none";
      scene.style.setProperty("--shift", incoming ? 1-amount : -amount);
      scene.style.setProperty("--opacity", Math.min(1, Math.max(0, visible * 2.5 - 1)));
    });
  }

  function schedule() {
    clearTimeout(settling);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(paint);
  }
  function resize() {
    if (!root) return;
    wheelStart = null;
    const stage = root.querySelector(".stage");
    tourTop = root.offsetTop;
    stepSize = (root.offsetHeight - stage.offsetHeight) / (scenes.length - 1);
    // Fit the reveal to the farthest corner so reverse swipes respond immediately.
    radius = Math.hypot(stage.offsetWidth * .73, stage.offsetHeight * .63);
    schedule();
  }
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", resize);
  reduced.addEventListener("change", schedule);
  document.addEventListener("visibilitychange", () => { if (document.hidden && root) stop(); });
  window.addEventListener("pagehide", () => { if (root) stop(); });

  let program, times, renderedHour;
  function updateAirtimes() {
    const now = Date.now();
    const hour = Math.floor(now / HOUR);
    if (!root || hour === renderedHour) return;
    renderedHour = hour;
    const { live, next } = airtimes(program, now);
    for (const scene of scenes.slice(1)) {
      const id = scene.dataset.show;
      const timestamp = next.get(id);
      const time = scene.querySelector(".airtime time");
      scene.querySelector(".on-air").hidden = id !== live;
      scene.querySelector(".airtime span").textContent = timestamp ? ui.next : ui.archive;
      time.hidden = !timestamp;
      if (timestamp) {
        time.dateTime = new Date(timestamp).toISOString();
        time.textContent = times.appointment(timestamp);
      }
    }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) updateAirtimes(); });

  function bind(locale, config) {
    ui = tourLabels(locale);
    root = document.querySelector(".journey");
    scenes = [...root.querySelectorAll(".scene")];
    program = config;
    times = localTimes(locale);
    renderedHour = null;
    updateAirtimes();
    controls = root.querySelector(".tour-controls");
    steps = [...root.querySelectorAll(".steps button")];
    root.querySelector("#startTour").onclick = () => {
      beforeAudio();
      automatic = true;
      play(1);
      go(1);
    };
    root.querySelector(".auto-sound").onclick = () => {
      if (automatic) return stop();
      beforeAudio();
      automatic = true;
      play(active);
    };
    root.querySelectorAll(".full-show").forEach(link => {
      link.onclick = () => {
        stop();
        beforeAudio();
      };
    });
    root.querySelectorAll(".sample").forEach((button, i) => {
      button.onclick = () => {
        if (playing === i+1) return stop(false);
        beforeAudio();
        play(i+1);
      };
    });
    root.querySelectorAll("[data-goto]").forEach(button => button.onclick = () => go(Number(button.dataset.goto)));
    root.querySelectorAll("[data-relative]").forEach(button => button.onclick = () => go(active + Number(button.dataset.relative)));
    resize();
    cancelAnimationFrame(frame);
    active = -1;
    paint();
    updateButtons();
    wave.draw();
  }
  return { bind, stop, go, updateAirtimes, isPreviewing: () => Boolean(playing), setVolume(value) { audio.volume = value; audio.muted = value === 0; } };
}
