(() => {
  const quiet = matchMedia(
    "(prefers-reduced-motion: reduce), (pointer:coarse), (max-width:768px)",
  ).matches;
  if (!quiet && matchMedia("(pointer:fine)").matches)
    document.querySelectorAll(".interactive-card").forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
        c.style.setProperty("--ry", `${(x - 0.5) * 8}deg`);
        c.style.setProperty("--mx", `${x * 100}%`);
        c.style.setProperty("--my", `${y * 100}%`);
      });
      c.addEventListener("pointerleave", () => {
        c.style.setProperty("--rx", "0deg");
        c.style.setProperty("--ry", "0deg");
      });
    });
  // One-shot counters; no scroll listener or continuous animation loop.
  if (
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    "IntersectionObserver" in window
  ) {
    const counters = [...document.querySelectorAll("[data-count]")];
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target,
            n = Number(el.dataset.count),
            suffix = el.dataset.suffix || "";
          observer.unobserve(el);
          if (!Number.isFinite(n)) return;
          const duration = quiet ? 450 : 900;
          let start = null,
            last = -1;
          el.textContent = "0" + suffix;
          function tick(t) {
            if (start === null) start = t;
            const p = document.hidden ? 1 : Math.min(1, (t - start) / duration);
            const value = Math.floor(n * (1 - (1 - p) ** 3));
            if (value !== last) {
              el.textContent = value + suffix;
              last = value;
            }
            if (p < 1) requestAnimationFrame(tick);
            else el.textContent = n + suffix;
          }
          requestAnimationFrame(tick);
        }),
      { threshold: 0.4 },
    );
    counters.forEach((el) => observer.observe(el));
  }

  const panel = document.querySelector(".globe-layout");
  const buttons = panel.querySelectorAll("button");
  buttons.forEach((b) => (b.disabled = true));
  function loadMap() {
    const script = document.createElement("script");
    script.src = "world.js";
    script.onload = () => {
      initGlobe();
      buttons.forEach((b) => (b.disabled = false));
    };
    script.onerror = () => {
      panel.querySelector(".globe-panel").hidden = true;
      buttons.forEach((b) => b.replaceWith(b.textContent));
    };
    document.head.append(script);
  }
  if ("IntersectionObserver" in window) {
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          near.disconnect();
          loadMap();
        }
      },
      { rootMargin: "400px" },
    );
    near.observe(panel);
  } else loadMap();
  function initGlobe() {
    const c = document.querySelector("#work-globe"),
      g = c.getContext("2d"),
      tip = document.querySelector("#globe-tip"),
      places = [
        ["Delhi", 77.1, 28.7],
        ["Noida", 77.39, 28.54],
        ["Uttar Pradesh (Anywhere)", 80.95, 26.85],
        ["Punjab (Anywhere)", 75.3, 31.1],
        ["Gujarat (Anywhere)", 71.5, 22.3],
        ["Sikkim (Anywhere)", 88.5, 27.5],
        ["Assam (Anywhere)", 92.9, 26.2],
        ["Bihar (Anywhere)", 85.3, 25.7],
        ["Goa (Anywhere)", 74.1, 15.3],
        ["Nepal (Anywhere)", 84.1, 28.3],
      ];
    let lon = 80,
      lat = 23,
      zoom = 1.25,
      w,
      h,
      r,
      paused = true,
      drag = false,
      lastX,
      lastY,
      visible = true,
      selected = -1,
      markers = [];
    const rad = Math.PI / 180;
    function project(x, y) {
      let a = (x - lon) * rad,
        b = y * rad,
        t = lat * rad;
      return [
        w / 2 + r * Math.cos(b) * Math.sin(a),
        h / 2 -
          r *
            (Math.cos(t) * Math.sin(b) -
              Math.sin(t) * Math.cos(b) * Math.cos(a)),
        Math.sin(t) * Math.sin(b) + Math.cos(t) * Math.cos(b) * Math.cos(a),
      ];
    }
    function line(points, color) {
      g.beginPath();
      let pen = false;
      for (const [x, y] of points) {
        const p = project(x, y);
        if (p[2] < 0) {
          pen = false;
          continue;
        }
        if (pen) g.lineTo(p[0], p[1]);
        else g.moveTo(p[0], p[1]);
        pen = true;
      }
      g.strokeStyle = color;
      g.stroke();
    }
    function draw() {
      g.clearRect(0, 0, w, h);
      r = Math.min(w, h) * 0.39 * zoom;
      g.save();
      g.beginPath();
      g.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      g.clip();
      let gr = g.createRadialGradient(
        w / 2 - r * 0.35,
        h / 2 - r * 0.4,
        0,
        w / 2,
        h / 2,
        r,
      );
      gr.addColorStop(0, "#39296b");
      gr.addColorStop(1, "#100b24");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.lineWidth = 0.7;
      for (let a = -60; a <= 60; a += 30)
        line(
          Array.from({ length: 181 }, (_, i) => [i * 2 - 180, a]),
          "#a78bfa38",
        );
      for (let a = -180; a < 180; a += 30)
        line(
          Array.from({ length: 91 }, (_, i) => [a, i * 2 - 90]),
          "#a78bfa38",
        );
      for (const ring of worldRings) line(ring, "#b9a5f6a0");
      markers = [];
      places.forEach(([name, x, y], i) => {
        let p = project(x, y);
        if (p[2] < 0) return;
        markers.push({ i, x: p[0], y: p[1] });
        g.beginPath();
        g.arc(p[0], p[1], i === selected ? 6 : 3.5, 0, Math.PI * 2);
        g.fillStyle = i === selected ? "#fff" : "#d6b8ff";
        g.shadowColor = "#a855f7";
        g.shadowBlur = 12;
        g.fill();
        g.shadowBlur = 0;
      });
      g.restore();
      g.beginPath();
      g.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      g.strokeStyle = "#a78bfa99";
      g.lineWidth = 1.4;
      g.stroke();
    }
    function resize() {
      w = c.clientWidth;
      h = c.clientHeight;
      let d = Math.min(devicePixelRatio, quiet ? 1 : 1.5);
      c.width = w * d;
      c.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      draw();
    }
    new ResizeObserver(resize).observe(c);
    resize();
    function focus(i) {
      selected = i;
      lon = places[i][1];
      lat = places[i][2];
      paused = true;
      tip.textContent = places[i][0];
      document.querySelector("#globe-pause").textContent = "Rotate";
      document
        .querySelectorAll("[data-place]")
        .forEach((b) => b.classList.toggle("active", +b.dataset.place === i));
      draw();
    }
    document
      .querySelectorAll("[data-place]")
      .forEach((b) => (b.onclick = () => focus(+b.dataset.place)));
    function change(z) {
      zoom = Math.max(0.8, Math.min(2.4, zoom + z));
      draw();
    }
    document.querySelector("#globe-plus").onclick = () => change(0.2);
    document.querySelector("#globe-minus").onclick = () => change(-0.2);
    document.querySelector("#globe-reset").onclick = () => {
      lon = 80;
      lat = 23;
      zoom = 1.25;
      selected = -1;
      tip.textContent = "India & Nepal";
      document
        .querySelectorAll("[data-place]")
        .forEach((b) => b.classList.remove("active"));
      draw();
    };
    const pause = document.querySelector("#globe-pause");
    pause.textContent = paused ? "Rotate" : "Pause";
    pause.onclick = () => {
      paused = !paused;
      pause.textContent = paused ? "Rotate" : "Pause";
      schedule();
    };
    c.onpointerdown = (e) => {
      drag = true;
      lastX = e.clientX;
      lastY = e.clientY;
      c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (drag) {
        lon -= (e.clientX - lastX) * 0.5;
        lat = Math.max(-80, Math.min(80, lat + (e.clientY - lastY) * 0.5));
        lastX = e.clientX;
        lastY = e.clientY;
        draw();
      } else {
        let b = c.getBoundingClientRect(),
          m = markers.find(
            (m) =>
              Math.hypot(m.x - e.clientX + b.left, m.y - e.clientY + b.top) < 9,
          );
        tip.textContent = m
          ? places[m.i][0]
          : selected < 0
            ? "India & Nepal"
            : places[selected][0];
      }
    };
    c.onpointerup = c.onpointercancel = () => (drag = false);
    c.onkeydown = (e) => {
      if (
        ![
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "+",
          "-",
          "=",
        ].includes(e.key)
      )
        return;
      e.preventDefault();
      if (e.key === "ArrowLeft") lon -= 8;
      if (e.key === "ArrowRight") lon += 8;
      if (e.key === "ArrowUp") lat = Math.min(80, lat + 8);
      if (e.key === "ArrowDown") lat = Math.max(-80, lat - 8);
      if (e.key === "+" || e.key === "=") change(0.2);
      if (e.key === "-") change(-0.2);
      draw();
    };
    let prev = 0,
      raf = 0;
    function schedule() {
      cancelAnimationFrame(raf);
      raf = 0;
      if (visible && !paused && !document.hidden)
        raf = requestAnimationFrame(frame);
    }
    function frame(t) {
      raf = 0;
      if (!visible || paused || document.hidden) return;
      if (!drag && t - prev > 100) {
        lon += 0.3;
        draw();
        prev = t;
      }
      raf = requestAnimationFrame(frame);
    }
    if ("IntersectionObserver" in window)
      new IntersectionObserver((es) => {
        visible = es[0].isIntersecting;
        schedule();
      }).observe(c);
    document.addEventListener("visibilitychange", schedule);
  }
})();
