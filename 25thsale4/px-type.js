/* Design 4 (pixel): real pixel lettering for Hindi headings. No pixel font covers Devanagari, so the browser
   shapes the text into a tiny canvas (a few dozen pixels tall), the soft edges are thresholded away, and the
   bitmap is shown scaled up with hard pixels, plus a dark outline, a stepped 3D side and a lit top edge.

   Use: <h1 data-px="line one|line two">full text</h1>. The real text stays in the element for screen readers
   and search; the canvas is decorative. Sizes and colours come from CSS custom properties on the element:
     --px-glyph  font size in art pixels (how many pixels tall the letters are); the element's own
                 font-size is the on-screen size, so the art scales with the layout
     --px-depth  depth of the 3D side, in art pixels
     --px-outline  outline thickness, in art pixels
     --px-face, --px-face2 (lower half), --px-side, --px-ink (outline)                                    */
(function () {
  var els = Array.prototype.slice.call(document.querySelectorAll("[data-px]"));
  if (!els.length || !document.createElement("canvas").getContext) return;
  var FAMILY = '"Noto Sans Devanagari", "Google Sans Flex", sans-serif';
  var REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function prop(cs, name, fallback) {
    var v = cs.getPropertyValue(name).trim();
    return v || fallback;
  }
  function rgb(c) {
    var p = document.createElement("canvas").getContext("2d");
    p.fillStyle = c; p.fillRect(0, 0, 1, 1);
    var d = p.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }

  function render(el) {
    var cs = getComputedStyle(el);
    var G = Math.max(8, Math.round(parseFloat(prop(cs, "--px-glyph", "20"))));
    var cell = parseFloat(cs.fontSize) / G;   /* the element's font-size sets the on-screen size: one art pixel = font-size / glyph */
    var D = Math.round(parseFloat(prop(cs, "--px-depth", "2")));
    var C = {
      face: rgb(prop(cs, "--px-face", "#f3e6ff")), face2: rgb(prop(cs, "--px-face2", "#c9a6ff")),
      hi: rgb(prop(cs, "--px-hi", "#ffffff")), side: rgb(prop(cs, "--px-side", "#6a3fb5")), ink: rgb(prop(cs, "--px-ink", "#1b0b3a"))
    };
    var key = [G, cell.toFixed(2), D, C.face, C.side].join("/");
    if (el._pxKey === key) return;
    el._pxKey = key;

    var lines = el.getAttribute("data-px").split("|");
    var font = "800 " + G + "px " + FAMILY;
    var m = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    m.font = font;
    var lh = Math.round(G * 1.45), pad = G;
    var widest = Math.max.apply(null, lines.map(function (l) { return Math.ceil(m.measureText(l).width); }));
    var W = widest + pad * 2, H = lh * lines.length + pad * 2;
    m.canvas.width = W; m.canvas.height = H;
    m.font = font; m.textAlign = "center"; m.textBaseline = "alphabetic"; m.fillStyle = "#000";
    var splits = [];
    lines.forEach(function (l, i) {
      var base = pad + lh * i + Math.round(G * 1.05);
      m.fillText(l, W / 2, base);
      splits.push([pad + lh * i, base - Math.round(G * 0.38)]);   /* rows below this get the lower face colour */
    });

    /* threshold: every pixel is fully on or off */
    var a = m.getImageData(0, 0, W, H).data, on = new Uint8Array(W * H);
    var x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      if (a[(y * W + x) * 4 + 3] >= 128) {
        on[y * W + x] = 1;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    if (x1 < 0) return;

    /* output: glyphs + an outline all round (thicker for bigger letters) + the 3D side down-right */
    var O = Math.max(1, Math.round(parseFloat(prop(cs, "--px-outline", String(Math.round(G / 14))))));
    var ow = x1 - x0 + 1 + 2 * O + D, oh = y1 - y0 + 1 + 2 * O + D;
    var glyph = new Uint8Array(ow * oh), body = new Uint8Array(ow * oh), splitRow = new Int32Array(oh);
    for (var gy = y0; gy <= y1; gy++) for (var gx = x0; gx <= x1; gx++) {
      if (!on[gy * W + gx]) continue;
      var ox = gx - x0 + O, oy = gy - y0 + O;
      glyph[oy * ow + ox] = 1;
      for (var d = 0; d <= D; d++) body[(oy + d) * ow + ox + d] = 1;
    }
    for (var r = 0; r < oh; r++) {
      var sy = r + y0 - 1, s = splits[0][1];
      splits.forEach(function (sp) { if (sy >= sp[0]) s = sp[1]; });
      splitRow[r] = s - y0 + O;
    }

    var out = document.createElement("canvas");
    out.width = ow; out.height = oh;
    var o = out.getContext("2d"), img = o.createImageData(ow, oh), px = img.data;
    function put(i, c) { px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255; }
    for (var yy = 0; yy < oh; yy++) for (var xx = 0; xx < ow; xx++) {
      var i = yy * ow + xx;
      if (glyph[i]) {
        /* two clean tones (upper face, lower face): no lit edge or dither seam, they made thin Devanagari strokes noisy */
        put(i, yy > splitRow[yy] ? C.face2 : C.face);
      } else if (body[i]) {
        put(i, C.side);
      } else {
        /* outline: any empty pixel within O pixels of the letters */
        var edge = false;
        for (var ny = -O; ny <= O && !edge; ny++) for (var nx = -O; nx <= O; nx++) {
          var X = xx + nx, Y = yy + ny;
          if (X >= 0 && Y >= 0 && X < ow && Y < oh && body[Y * ow + X]) { edge = true; break; }
        }
        if (edge) put(i, C.ink);
      }
    }
    o.putImageData(img, 0, 0);

    /* optional shine (data-px-shine): every few seconds a white band of light sweeps across the letters
       in pixel steps, like a game title screen. Only the letter faces light up; outline and 3D side stay. */
    if (el.hasAttribute("data-px-shine") && !REDUCE) {
      var base = new Uint8ClampedArray(px), BAND = Math.max(3, Math.round(G / 6)), STEP = 2;
      var span = ow + oh, pos = -BAND, wait = 0;
      clearInterval(el._pxShine);
      el._pxShine = setInterval(function () {
        if (document.hidden) return;
        if (wait > 0) { wait--; return; }
        px.set(base);
        for (var sy2 = 0; sy2 < oh; sy2++) for (var sx2 = 0; sx2 < ow; sx2++) {
          var k = sy2 * ow + sx2, t = sx2 + sy2 * 0.6 - pos;
          if (glyph[k] && t >= 0 && t < BAND) { px[k * 4] = 255; px[k * 4 + 1] = 255; px[k * 4 + 2] = 255; }
        }
        o.putImageData(img, 0, 0);
        pos += STEP;
        if (pos > span) { pos = -BAND; wait = 40; px.set(base); o.putImageData(img, 0, 0); }   /* ~3 s pause */
      }, 70);
    }
    var final = out;   /* the box has O spare pixels on every side, so the outline always fits */
    final.className = "px-type__art";
    final.setAttribute("aria-hidden", "true");
    final.style.width = Math.round(final.width * cell) + "px";
    var old = el.querySelector(".px-type__art");
    if (old) old.replaceWith(final); else el.appendChild(final);
    el.classList.add("px-on");
  }

  function wrapText(el) {
    if (el.querySelector(".px-type__text")) return;
    var span = document.createElement("span");
    span.className = "px-type__text";
    while (el.firstChild) span.appendChild(el.firstChild);
    el.appendChild(span);
  }

  function all() { els.forEach(function (el) { try { render(el); } catch (e) {} }); }

  els.forEach(wrapText);
  var ready = document.fonts && document.fonts.load ? document.fonts.load("800 20px \"Noto Sans Devanagari\"", "किताब") : Promise.resolve();
  ready.then(all, all);
  var t = 0;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(all, 150); });
})();
