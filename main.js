(function () {
  "use strict";

  const body = document.body;
  const giftHit = document.getElementById("giftHit");
  const snowContainer = document.getElementById("snow");
  const sparklesContainer = document.getElementById("sparkles");
  const footerText = document.getElementById("footerText");

  // 两个小游戏、圣诞介绍视频页与松松 IP 互动页已复制进本项目，使用相对路径，便于整体部署
  const SLEIGH_GAME_URL = "games/sleigh/index.html";
  const FRUIT_GAME_URL = "games/fruit/index.html";
  const CASSETTE_VIDEO_URL = "videos/index.html";
  const TREE_MODEL_URL = "games/tree/index.html";
  const FINALE_URL = "games/finale/index.html";

  let state = "idle"; // idle | opening | open
  let openTimer = null;
  let sparkleTimer = null;
  let poppedOrnament = null;
  let transitioning = false;

  const IDLE_TIP = "点击画面中央的红色礼盒，开启圣诞惊喜";
  const OPEN_TIP = "旋转城堡，戳破泡泡，开启圣诞之旅";

  /* ---------- 生成飘雪 ---------- */
  function createSnow() {
    const fragment = document.createDocumentFragment();
    const count = window.innerWidth < 1280 ? 65 : 95;

    for (let i = 0; i < count; i += 1) {
      const flake = document.createElement("span");
      flake.className = "snowflake";
      flake.style.setProperty("--x", `${Math.random() * 100}vw`);
      flake.style.setProperty("--size", `${(2 + Math.random() * 5).toFixed(1)}px`);
      flake.style.setProperty("--opacity", (0.25 + Math.random() * 0.65).toFixed(2));
      flake.style.setProperty("--duration", `${(8 + Math.random() * 14).toFixed(1)}s`);
      flake.style.setProperty("--delay", `-${(Math.random() * 22).toFixed(1)}s`);
      flake.style.setProperty("--drift", `${((Math.random() * 2 - 1) * 18).toFixed(1)}vw`);
      fragment.appendChild(flake);
    }

    snowContainer.appendChild(fragment);
  }

  /* ---------- 开盒时的星光迸发 ---------- */
  function burstSparkles() {
    window.clearTimeout(sparkleTimer);
    sparklesContainer.textContent = "";

    const fragment = document.createDocumentFragment();
    const colors = ["#fff6dc", "#f6d98a", "#ffffff", "#ff9f7d", "#ffe7b3"];
    const spread = Math.min(window.innerWidth, 1600) * 0.34;
    const count = 46;

    for (let i = 0; i < count; i += 1) {
      const spark = document.createElement("span");
      spark.className = "spark";
      const angle = Math.random() * Math.PI * 2;
      const distance = spread * (0.35 + Math.random() * 0.85);

      spark.style.setProperty("--tx", `${(Math.cos(angle) * distance).toFixed(1)}px`);
      spark.style.setProperty("--ty", `${(Math.sin(angle) * distance * 0.82).toFixed(1)}px`);
      spark.style.setProperty("--size", `${(3 + Math.random() * 6).toFixed(1)}px`);
      spark.style.setProperty("--color", colors[i % colors.length]);
      spark.style.setProperty("--duration", `${Math.round(700 + Math.random() * 700)}ms`);
      spark.style.setProperty("--delay", `${Math.round(Math.random() * 180)}ms`);
      spark.style.setProperty("--end-scale", (0.2 + Math.random() * 0.6).toFixed(2));
      fragment.appendChild(spark);
    }

    sparklesContainer.appendChild(fragment);
    sparkleTimer = window.setTimeout(() => {
      sparklesContainer.textContent = "";
    }, 1900);
  }

  /* ---------- 3D 模型加载完成后才淡入，避免空壳画面 ---------- */
  function revealOnLoad(model, target) {
    if (!model || !target) return;
    if (model.loaded) {
      target.classList.add("model-ready");
    } else {
      model.addEventListener("load", () => target.classList.add("model-ready"), { once: true });
    }
  }

  function loadOrnamentModels() {
    document.querySelectorAll(".ornament-model[data-src]").forEach((model) => {
      const ornament = model.closest(".ornament");
      revealOnLoad(model, ornament);
      model.setAttribute("src", model.dataset.src);
      model.removeAttribute("data-src");
    });
  }

  function scheduleOrnamentModels() {
    const castle = document.getElementById("sceneCastle");
    revealOnLoad(castle, castle);
    if (!castle || castle.loaded) {
      window.setTimeout(loadOrnamentModels, 180);
      return;
    }
    castle.addEventListener("load", () => window.setTimeout(loadOrnamentModels, 180), { once: true });
  }

  /* ---------- 打开礼盒 ---------- */
  function openGift() {
    if (state !== "idle") return;

    scheduleOrnamentModels();
    state = "opening";
    body.classList.add("is-opening");
    footerText.textContent = "惊喜正在开启…";
    burstSparkles();

    window.clearTimeout(openTimer);
    openTimer = window.setTimeout(() => {
      body.classList.remove("is-opening");
      body.classList.add("is-open");
      state = "open";
      footerText.textContent = OPEN_TIP;
    }, 2600);
  }

  giftHit.addEventListener("click", openGift);

  /* 从雪橇小游戏返回时，直接进入已点亮的城堡场景，跳过开盒动画 */
  function enterCastleDirectly() {
    if (state !== "idle") return;
    scheduleOrnamentModels();
    state = "open";
    body.classList.add("is-open", "is-direct-open");
    footerText.textContent = OPEN_TIP;
  }

  if (window.location.hash === "#castle") enterCastleDirectly();

  /* ---------- 四个泡泡装饰环绕城堡悬浮 ---------- */
  function setupOrnaments() {
    const stage = document.getElementById("stage");
    const ornaments = Array.from(document.querySelectorAll(".ornament"));
    if (!stage || ornaments.length !== 4) return;
    const visuals = ornaments.map((el) => el.querySelector(".ornament-visual"));
    const interactive = ["apple", "sleigh", "cassette", "tree"]
      .map((name) => ({
        el: ornaments.find((item) => item.dataset.ornament === name),
        tap: document.getElementById(`${name}TapTarget`)
      }))
      .filter((item) => item.el && item.tap);

    interactive.forEach(({ el, tap }) => {
      const setHover = (on) => el.classList.toggle("is-hovered", on);
      tap.addEventListener("pointerenter", () => setHover(true));
      tap.addEventListener("pointerleave", () => setHover(false));
      tap.addEventListener("focus", () => setHover(true));
      tap.addEventListener("blur", () => setHover(false));
    });

    // 顺时针顺序：苹果 → 雪橇 → 磁带 → 圣诞树
    const phases = [225, 315, 45, 135].map((deg) => (deg * Math.PI) / 180);
    const speed = 0.07; // 约 90 秒环绕一圈
    const metrics = { cx: 0, cy: 0, rx: 0, ry: 0 };

    function measure() {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      metrics.cx = w * 0.58;
      metrics.cy = h * 0.52;
      metrics.rx = Math.min(w * 0.195, 300);
      metrics.ry = Math.min(h * 0.18, 175);
    }

    function place(time) {
      const seconds = time / 1000;
      ornaments.forEach((el, i) => {
        if (el === poppedOrnament) {
          el.style.transform = "";
          return;
        }
        const angle = phases[i] + seconds * speed;
        const depth = Math.sin(angle); // 负=后半圈，正=前半圈
        const x = metrics.cx + metrics.rx * Math.cos(angle);
        const bob = Math.sin(seconds * 1.1 + i * 1.6) * 9;
        const y = metrics.cy + metrics.ry * depth + bob;
        const depthRatio = (depth + 1) / 2;
        const scale = 0.84 + 0.16 * depthRatio;
        const opacity = 0.82 + 0.18 * depthRatio;

        el.style.left = `${x.toFixed(1)}px`;
        el.style.top = `${y.toFixed(1)}px`;
        el.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        el.style.zIndex = depth > -0.05 ? "5" : "3";
        if (visuals[i]) visuals[i].style.opacity = opacity.toFixed(3);

        // 透明热区跟随当前泡泡位置，尺寸略大一点便于点击
        const entry = interactive.find((item) => item.el === el);
        if (entry && el !== poppedOrnament) {
          const size = el.offsetWidth * scale * 1.08;
          entry.tap.style.left = `${x.toFixed(1)}px`;
          entry.tap.style.top = `${y.toFixed(1)}px`;
          entry.tap.style.width = `${size.toFixed(1)}px`;
          entry.tap.style.height = `${size.toFixed(1)}px`;
        }
      });
    }

    measure();
    window.addEventListener("resize", measure, { passive: true });

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      place(0);
      return;
    }

    function tick(time) {
      place(time);
      window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  /* ---------- 全屏泡泡破裂转场 ---------- */
  function buildBubbleField(originEl) {
    const overlay = document.createElement("div");
    overlay.className = "bubble-transition";
    overlay.setAttribute("aria-hidden", "true");

    const rect = originEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    // .bt-flash 相对自身（inset:-20%）定位，需换算坐标
    overlay.style.setProperty("--ox", `${(centerX + window.innerWidth * 0.2).toFixed(0)}px`);
    overlay.style.setProperty("--oy", `${(centerY + window.innerHeight * 0.2).toFixed(0)}px`);

    const field = document.createElement("div");
    field.className = "bt-bubbles";
    const colors = [
      "rgba(255,255,255,.96)",
      "rgba(255,238,196,.94)",
      "rgba(186,226,248,.94)",
      "rgba(255,201,186,.9)"
    ];

    const w = window.innerWidth;
    const h = window.innerHeight;
    const count = w < 900 ? 16 : 26;
    const cols = Math.max(3, Math.round(Math.sqrt(count * w / h)));
    const rows = Math.max(2, Math.ceil(count / cols));
    const cellW = w / cols;
    const cellH = h / rows;

    const fragments = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const isOrigin = i === 0;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = isOrigin ? centerX : (col + 0.15 + Math.random() * 0.7) * cellW;
      const y = isOrigin ? centerY : (row + 0.15 + Math.random() * 0.7) * cellH;
      const size = isOrigin
        ? Math.max(rect.width * 1.9, 160)
        : Math.max(78, Math.min(cellW, cellH) * (0.52 + Math.random() * 0.5));

      const bubble = document.createElement("span");
      bubble.className = "bt-bubble";
      bubble.style.setProperty("--bx", `${x.toFixed(0)}px`);
      bubble.style.setProperty("--by", `${y.toFixed(0)}px`);
      bubble.style.setProperty("--bs", `${size.toFixed(0)}px`);
      bubble.style.setProperty("--in-delay", `${Math.round(Math.random() * 190)}ms`);
      bubble.style.setProperty("--pop-delay", `${Math.round(Math.random() * 220)}ms`);

      const ring = document.createElement("span");
      ring.className = "bt-ring";
      bubble.appendChild(ring);

      const shardCount = 7 + Math.floor(Math.random() * 3);
      for (let s = 0; s < shardCount; s += 1) {
        const shard = document.createElement("span");
        shard.className = "bt-shard";
        shard.style.setProperty("--rot", `${Math.round(Math.random() * 360)}deg`);
        shard.style.setProperty("--dist", `${Math.round(size * (0.72 + Math.random() * 0.95))}px`);
        shard.style.setProperty("--sw", `${(4 + Math.random() * 7).toFixed(1)}px`);
        shard.style.setProperty("--sh", `${(3 + Math.random() * 5).toFixed(1)}px`);
        shard.style.setProperty("--sc", colors[s % colors.length]);
        bubble.appendChild(shard);
      }
      fragments.appendChild(bubble);
    }

    field.appendChild(fragments);
    const flash = document.createElement("div");
    flash.className = "bt-flash";
    const curtain = document.createElement("div");
    curtain.className = "bt-curtain";
    overlay.append(field, flash, curtain);
    document.body.appendChild(overlay);
    return overlay;
  }

  function launchGame(ornamentName, url, tip) {
    if (transitioning || state !== "open") return;
    transitioning = true;

    const ornament = document.querySelector(`.ornament[data-ornament="${ornamentName}"]`);
    poppedOrnament = ornament;
    if (ornament) ornament.classList.add("is-popping");
    document.body.classList.add("is-transitioning");
    footerText.textContent = tip;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.setTimeout(() => { window.location.href = url; }, 180);
      return;
    }

    const overlay = buildBubbleField(ornament || document.body);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => overlay.classList.add("is-in"));
    });
    window.setTimeout(() => overlay.classList.add("is-pop"), 850);
    window.setTimeout(() => { window.location.href = url; }, 2050);
  }

  const sleighTap = document.getElementById("sleighTapTarget");
  if (sleighTap) {
    sleighTap.addEventListener("click", () => launchGame("sleigh", SLEIGH_GAME_URL, "泡泡破裂，正在前往雪橇冒险…"));
  }
  const appleTap = document.getElementById("appleTapTarget");
  if (appleTap) {
    appleTap.addEventListener("click", () => launchGame("apple", FRUIT_GAME_URL, "泡泡破裂，正在前往切水果冒险…"));
  }
  const cassetteTap = document.getElementById("cassetteTapTarget");
  if (cassetteTap) {
    cassetteTap.addEventListener("click", () => launchGame("cassette", CASSETTE_VIDEO_URL, "泡泡破裂，正在播放圣诞介绍视频…"));
  }
  const treeTap = document.getElementById("treeTapTarget");
  if (treeTap) {
    treeTap.addEventListener("click", () => launchGame("tree", TREE_MODEL_URL, "泡泡破裂，正在前往松松的圣诞奇境…"));
  }

  /* ---------- 结束旅程：整页渐黑后进入粒子圣诞树 ---------- */
  const endJourney = document.getElementById("endJourney");
  const fadeToBlack = document.getElementById("fadeToBlack");
  if (endJourney) {
    endJourney.addEventListener("click", () => {
      if (transitioning || state !== "open") return;
      transitioning = true;
      footerText.textContent = "旅程即将落幕，许下最后一个愿望…";
      document.body.classList.add("is-ending");

      if (fadeToBlack) {
        window.requestAnimationFrame(() => fadeToBlack.classList.add("is-on"));
      }

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.setTimeout(() => { window.location.href = FINALE_URL; }, reduced ? 180 : 1720);
    });
  }

  setupOrnaments();
  createSnow();
})();
