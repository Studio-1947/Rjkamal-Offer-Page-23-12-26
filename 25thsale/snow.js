/* Christmas background: soft snowflakes drifting down, drawn on a canvas.
   Shown in both themes: white flakes on the dark winter-night page, pale blue-grey flakes on the white light page.
   It carries the .bg-video class so the page's footer fade treats it like the old background. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.createElement("canvas");
  canvas.className = "bg-video bg-snow";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext("2d");
  var flakes = [], w = 0, h = 0, dpr = 1, raf = 0, last = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function make(startAnywhere) {
    var r = rnd(0.8, 3.4);
    return {
      x: rnd(0, w),
      y: startAnywhere ? rnd(0, h) : rnd(-30, -4),
      r: r,
      vy: 14 + r * rnd(8, 14),        // bigger flakes fall a little faster (feels closer)
      sway: rnd(8, 30),
      swaySpeed: rnd(0.3, 0.9),
      phase: rnd(0, Math.PI * 2),
      alpha: rnd(0.35, 0.9)
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(160, (w * h) / 9000));
    while (flakes.length < n) flakes.push(make(true));
    flakes.length = n;
  }

  function isLight() { return root.getAttribute("data-theme") === "light"; }

  function draw(t, dt) {
    ctx.clearRect(0, 0, w, h);
    var cls = root.classList;
    ctx.fillStyle = cls.contains("style-zine") ? "#f3e6c8"     /* cream flakes, like the banner's snowflakes */
                  : cls.contains("style-storybook") ? "#eef4ff" /* cool white flakes, like the banner's snowfall */
                  : isLight() ? "#9fb6cc" : "#ffffff";
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      if (dt) {
        f.y += f.vy * dt;
        if (f.y > h + 6) flakes[i] = f = make(false);
      }
      var x = f.x + Math.sin(t * f.swaySpeed + f.phase) * f.sway;
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(now / 1000, dt);
  }

  function sync() {
    if (!w) resize();
    if (reduce) { draw(0, 0); return; }
    if (!document.hidden) {
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    } else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  window.addEventListener("resize", function () { resize(); if (reduce) draw(0, 0); });
  document.addEventListener("visibilitychange", sync);
  /* redraw straight away on a theme switch so the flake colour changes even when motion is reduced */
  new MutationObserver(function () { if (reduce) draw(0, 0); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  sync();
})();
