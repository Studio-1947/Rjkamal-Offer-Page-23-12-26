/* Design 4 (pixel): 8-bit snowfall. Square flakes (1 or 2 art pixels) snapped to the pixel grid, so they
   fall and sway in whole-pixel steps like sprites in an old game. Drawn on one fixed canvas behind the content.
   It carries the .bg-video class so the page's footer fade treats it like the other designs' snow. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.createElement("canvas");
  canvas.className = "bg-video bg-snow";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext("2d");
  var COLORS = ["#ffffff", "#ffffff", "#e9e4ff", "#ffe9f4"];
  var flakes = [], w = 0, h = 0, dpr = 1, P = 4, raf = 0, last = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function make(startAnywhere) {
    var big = Math.random() < 0.15;
    return {
      x: rnd(0, w),
      y: startAnywhere ? rnd(0, h) : rnd(-40, -P),
      s: big ? 2 : 1,                          /* size in art pixels */
      vy: big ? rnd(26, 38) : rnd(14, 24),     /* CSS px per second: bigger flakes are closer, so a bit faster */
      sway: rnd(1, 3),                         /* sway in art pixels */
      swaySpeed: rnd(0.4, 1),
      phase: rnd(0, Math.PI * 2),
      c: COLORS[(Math.random() * COLORS.length) | 0],
      a: big ? 0.8 : rnd(0.35, 0.6)       /* softer, so text over the sky stays the brightest thing */
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    P = window.innerWidth <= 720 ? 3 : 4;
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(70, (w * h) / 20000));   /* about half the old density: calmer behind text */
    while (flakes.length < n) flakes.push(make(true));
    flakes.length = n;
  }

  function snap(v) { return Math.round(v / P) * P; }

  function draw(t, dt) {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      if (dt) {
        f.y += f.vy * dt;
        if (f.y > h + 8) flakes[i] = f = make(false);
      }
      var sway = Math.round(Math.sin(t * f.swaySpeed + f.phase) * f.sway) * P;
      var size = f.s * P;
      ctx.globalAlpha = f.a;
      ctx.fillStyle = f.c;
      ctx.fillRect(snap(f.x) + sway, snap(f.y), size, size);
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
  sync();
})();
