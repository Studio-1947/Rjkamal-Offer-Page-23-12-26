/* Variant 3 background snow: a live copy of the snow inside the hero video, so the snowfall carries on from
   the hero into the page with the same look and speed. Values mirror book-sleigh-source/render.py
   (make_flakes / draw_snow, SNOW_SLOW=3); change both together.
   Everything is in video pixels (the video is 1440 wide) and scaled by how wide the hero video is shown,
   so flakes look and move the same as the ones in the video on every screen size.
   It carries the .bg-video class so the page's footer fade treats it like the old background. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.createElement("canvas");
  canvas.className = "bg-video bg-snow";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);
  var ctx = canvas.getContext("2d");

  /* ---- the video's snow, in video pixels ---- */
  var VIDEO_W = 1440, VIDEO_H = 810, WRAP = VIDEO_H + 20, LOOP_S = 12;  // 216 frames at 18 fps
  var LAYERS = [
    { count: 220, rMin: 1.0, rMax: 2.6, k: 1 },  // back snow: small, one wrap per loop
    { count: 55,  rMin: 3.0, rMax: 6.5, k: 2 }   // front snow: big, twice as fast
  ];
  var SWAY = 18;           // side-to-side drift, video px
  var MAX_FLAKES = 400;    // keeps phones (small video, so many tiny flakes) light
  var MIN_R = 0.6;         // screen px: flakes never shrink to invisible dust

  /* one soft flake, same radial fall-off as render.py: 0.95 at the centre, 0.8 at 55%, 0 at the edge (1.6 x r) */
  var sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  var sc = sprite.getContext("2d");
  var g = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.55, "rgba(255,255,255,0.8)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  sc.fillStyle = g; sc.fillRect(0, 0, 64, 64);

  var flakes = [], w = 0, h = 0, dpr = 1, scale = 1, raf = 0, last = 0;
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function make(L, startAnywhere) {
    return {
      L: L,
      x: rnd(0, w),
      y: startAnywhere ? rnd(-10, h) : -rnd(4, 20),
      r: rnd(L.rMin, L.rMax),  // video px
      p: Math.random()         // drift phase, as in render.py
    };
  }

  function measure() {
    var v = document.getElementById("heroImg");
    var shown = v ? v.getBoundingClientRect().width : 0;
    scale = (shown || Math.min(w, 1224)) / VIDEO_W;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measure();
    /* same flakes per area as the video: the video's flake density, converted to screen px */
    var area = (w * h) / (VIDEO_W * VIDEO_H * scale * scale);
    var want = LAYERS.map(function (L) { return L.count * area; });
    var total = want[0] + want[1], cap = total > MAX_FLAKES ? MAX_FLAKES / total : 1;
    var next = [];
    LAYERS.forEach(function (L, i) {
      var n = Math.round(want[i] * cap), have = flakes.filter(function (f) { return f.L === L; });
      for (var j = 0; j < n; j++) next.push(have[j] || make(L, true));
    });
    flakes = next;
  }

  function draw(t, dt) {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i], L = f.L;
      if (dt) {
        f.y += (L.k * WRAP / LOOP_S) * scale * dt;
        if (f.y > h + 12) flakes[i] = f = make(L, false);
      }
      var x = f.x + SWAY * scale * Math.sin(2 * Math.PI * (t * L.k / LOOP_S + f.p));
      var R = Math.max(f.r * scale, MIN_R) * 1.6;
      ctx.drawImage(sprite, x - R, f.y - R, R * 2, R * 2);
    }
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
  window.addEventListener("load", function () { resize(); if (reduce) draw(0, 0); });  // hero size is final after layout
  document.addEventListener("visibilitychange", sync);
  sync();
})();
