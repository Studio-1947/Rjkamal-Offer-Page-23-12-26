/* Variant 3: the sections below the hero.
   - builds the collection tiles (9 real ones + 3 placeholders for now) (same groups, names, discounts and artwork as ../25thsale/script.js),
     each a real link to its book catalogue (same URLs as ../kt/cards-link.js);
   - discount filter chips over the grid;
   - the offer ladder reacts to what the visitor has already picked (cart + wishlist), like the old offer tiers:
     progress bar, which tier is unlocked, how much more is needed, and an "Avail this offer" button;
   - a gentle reveal as sections scroll in.
   Needs ../books/books-data.js (prices) and ../kt/mobile-nav.js (window.RKStore) for the ladder; works without them. */
(function () {
  var STYLE = window.RK_XMAS_STYLE || "storybook";
  var BASE = window.RK_XMAS_BASE || "../25thsale/";
  var grid = document.getElementById("sbGrid");
  /* the other designs reuse these sections on phones with their own artwork: data-art="path/name-{n}.png" on #sbGrid */
  var ART = grid && grid.getAttribute("data-art");
  function art(n) { return ART ? ART.replace("{n}", n) : BASE + "assets/cards/" + STYLE + "-" + n + ".jpg?v=1"; }

  /* Kitabon Wale Santa 2026: the 9 product-discount groups, with Christmas names; "cat" is the real group name */
  var CARDS = [
    { title: "सांता की पसन्द",          cat: "रॉयल्टी पुस्तकें",                 off: 35 },
    { title: "सम्पादक की पसन्द",         cat: "चुनिंदा अनमोल किताबें",            off: 35 },
    { title: "रचनाओं का पिटारा",      cat: "रचनावली",                          off: 35 },
    { title: "सर्दियों के लिए किताबें",       cat: "प्रतिनिधि कहानियाँ (पेपरबैक)",       off: 25 },
    { title: "पाठकों की पसन्द",   cat: "प्रतिनिधि कवितायन (पेपरबैक)",       off: 25 },
    { title: "तोहफ़े के लिए किताबें",       cat: "गिफ़्टिंग सेट और किताबें",            off: 30 },
    { title: "सांता के उपहार",       cat: "सुपर सेविंग बॉक्स सेट",             off: 30 },
    { title: "नए साल के लिए किताबें",   cat: "नई किताबें (पेपरबैक / हार्डकवर)",    off: 30 },
    { title: "क्रिसमस ट्री के नीचे",     cat: "बाकी सभी किताबें",                 off: 20 },
    /* placeholders until the real collections are ready: no artwork, no link, no discount (so no filter chip matches them) */
    { title: "संग्रह का नाम", cat: "श्रेणी का नाम", off: null, ph: true },
    { title: "संग्रह का नाम", cat: "श्रेणी का नाम", off: null, ph: true },
    { title: "संग्रह का नाम", cat: "श्रेणी का नाम", off: null, ph: true }
  ];
  /* phones: every small tile's title is set on exactly two lines, split at a natural break ("|"),
     so short and long names match (sections.css: .sb-tl) */
  var SPLIT = {
    "सांता की पसन्द": "सांता की|पसन्द",
    "सम्पादक की पसन्द": "सम्पादक की|पसन्द",
    "रचनाओं का पिटारा": "रचनाओं का|पिटारा",
    "सर्दियों के लिए किताबें": "सर्दियों के लिए|किताबें",
    "पाठकों की पसन्द": "पाठकों की|पसन्द",
    "तोहफ़े के लिए किताबें": "तोहफ़े के लिए|किताबें",
    "सांता के उपहार": "सांता के|उपहार",
    "नए साल के लिए किताबें": "नए साल के लिए|किताबें",
    "क्रिसमस ट्री के नीचे": "क्रिसमस ट्री|के नीचे",
    "संग्रह का नाम": "संग्रह का|नाम"
  };
  function titleHtml(t) {
    var s = SPLIT[t];
    return s ? s.split("|").map(function (l) { return '<span class="sb-tl">' + esc(l) + "</span>"; }).join(" ") : esc(t);
  }
  /* focal point of each storybook picture [x%, y%] (from ../kt/card-focus.js, "Set 2 + Set 3 artwork"):
     phones crop the tiles to portrait, centred on these */
  var FOCAL = [[46, 55], [55, 45], [46, 48], [50, 50], [56, 68], [72, 55], [50, 45], [60, 46], [55, 44]];
  /* other artwork: data-focal="center" on #sbGrid crops every tile around the middle of its picture */
  if (ART && grid.getAttribute("data-focal") === "center") FOCAL = FOCAL.map(function () { return [50, 50]; });
  /* catalogue each tile opens, by position (as in ../kt/cards-link.js) */
  var SLUGS = ["khud-se-judein", "mitti-se-judein", "vicharon-se-judein", "bhasha-se-judein", "sawalon-se-dudein",
    "yatraon-se-judein", "virasat-se-judein", "nai-kalam-se-judein", "geeton-se-judein"];
  var m = location.pathname.match(/\/(25thsale\d?|kt\d?|hp|mobile)\/?(?:index\.html)?$/);
  var FROM = m ? m[1] : "kt";
  function url(i, title) {
    return "https://rkpoffers.vercel.app/books/?c=" + SLUGS[i % SLUGS.length] + "&t=" + encodeURIComponent(title) + "&from=" + FROM;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- collections grid ---------- */
  var empty = null;
  if (grid) {
    var shown = grid.offsetParent !== null;  /* hidden (other designs on tablets/desktop): every picture waits, lazily */
    CARDS.forEach(function (c, i) {
      var a = document.createElement(c.ph ? "div" : "a");
      /* every tile the same size (12 tiles = full rows of 4, 3 or 2); the big "feature" tile (sections.css: .sb-card--feature) is not used */
      a.className = "sb-card sb-reveal" + (c.ph ? " sb-card--ph" : "");
      if (!c.ph) a.href = url(i, c.title);
      a.setAttribute("data-off", c.off == null ? "" : c.off);
      a.style.setProperty("--d", (i % 4) * 0.06 + "s");
      var f = FOCAL[i] || [50, 50];
      a.innerHTML =
        (c.ph
          ? '<span class="sb-card__media sb-card__media--ph" aria-hidden="true"><svg viewBox="0 0 48 48"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M24 3v42M5.8 13.5l36.4 21M5.8 34.5l36.4-21"/><path d="M24 3l-5 5M24 3l5 5M24 45l-5-5M24 45l5-5"/><circle cx="24" cy="24" r="3.2"/></g></svg></span>'
          : '<span class="sb-card__media"><img src="' + art(i + 1) + '" alt="" width="900" height="675"' + (i > 1 || !shown ? ' loading="lazy"' : "") +
            ' style="--fx:' + f[0] + "%;--fy:" + f[1] + '%"></span>') +
        '<span class="sb-card__tag">' + (c.off == null ? "XX" : c.off) + "% OFF</span>" +
        '<div class="sb-card__body">' +
          '<h3 class="sb-card__title">' + titleHtml(c.title) + "</h3>" +
          '<span class="sb-card__cat">' + esc(c.cat) + "</span>" +
          '<span class="sb-card__cta">किताबें देखें <i aria-hidden="true">→</i></span>' +
        "</div>";
      grid.appendChild(a);
    });
    empty = document.createElement("p");
    empty.className = "sb-empty"; empty.hidden = true;
    empty.textContent = "इस छूट में कोई संग्रह नहीं है।";
    grid.appendChild(empty);
  }

  /* ---------- discount chips ---------- */
  var chips = document.getElementById("sbChips");
  if (chips && grid) {
    var offs = CARDS.map(function (c) { return c.off; })
      .filter(function (v, i, a) { return v != null && a.indexOf(v) === i; })
      .sort(function (a, b) { return b - a; });
    var opts = [{ v: "all", label: "सभी संग्रह" }].concat(offs.map(function (v) { return { v: String(v), label: v + "% OFF" }; }));
    opts.forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "sb-chip";
      b.setAttribute("data-v", o.v);
      b.setAttribute("aria-pressed", o.v === "all" ? "true" : "false");
      b.textContent = o.label;
      chips.appendChild(b);
    });
    chips.addEventListener("click", function (e) {
      var b = e.target.closest(".sb-chip"); if (!b) return;
      var v = b.getAttribute("data-v"), shown = 0;
      chips.querySelectorAll(".sb-chip").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      grid.querySelectorAll(".sb-card").forEach(function (c) {
        var on = v === "all" || c.getAttribute("data-off") === v;
        c.hidden = !on; if (on) { shown++; c.classList.add("is-in"); }
      });
      grid.classList.toggle("is-filtered", v !== "all");
      if (empty) empty.hidden = shown > 0;
    });
  }

  /* ---------- offer ladder: reacts to the visitor's picks (cart + wishlist) ---------- */
  var tiers = document.querySelectorAll(".sb-tier");
  var hint = document.getElementById("sbHint");
  var fill = document.getElementById("sbFill");
  var ticks = document.querySelectorAll(".sb-progress__tick");
  var availBtn = document.getElementById("sbAvail");
  var LIMITS = [2000, 3000, 5000], PCT = [3, 5, 7], TOP = LIMITS[LIMITS.length - 1];
  function fmt(n) { return "₹" + Math.round(n).toLocaleString("en-IN"); }
  function prices() {
    var p = {}, C = window.RK_COLLECTIONS || {};
    Object.keys(C).forEach(function (k) { C[k].books.forEach(function (b) { p[b[4]] = b[2]; }); });
    return p;
  }
  function picked(p) {
    var S = window.RKStore; if (!S) return [];
    var seen = {}, out = [];
    S.wish().concat(Object.keys(S.counts())).forEach(function (id) { if (p[id] != null && !seen[id]) { seen[id] = 1; out.push(id); } });
    return out;
  }
  function renderLadder() {
    if (!tiers.length || !hint) return;
    var p = prices(), ids = picked(p);
    var total = ids.reduce(function (a, id) { return a + p[id]; }, 0);
    var best = -1; LIMITS.forEach(function (l, i) { if (total >= l) best = i; });
    if (fill) fill.style.width = Math.min(100, (total / TOP) * 100) + "%";
    ticks.forEach(function (t, i) { t.classList.toggle("is-reached", total >= LIMITS[i]); });
    tiers.forEach(function (t, i) { t.classList.toggle("is-unlocked", i === best); });
    var count = ids.length + (ids.length === 1 ? " book" : " books"), msg;
    if (!ids.length) {
      msg = "Add books worth <b>" + fmt(LIMITS[0]) + "</b> to unlock Extra " + PCT[0] + "% off.";
    } else if (best === LIMITS.length - 1) {
      msg = "You have already added <b>" + count + " worth " + fmt(total) + "</b> — you can avail the special <b>Extra " + PCT[best] + "% off</b> offer.";
    } else if (best >= 0) {
      msg = "Extra " + PCT[best] + "% off unlocked on <b>" + fmt(total) + "</b>. Add <b>" + fmt(LIMITS[best + 1] - total) + "</b> more to unlock Extra " + PCT[best + 1] + "% off.";
    } else {
      msg = "Your picks are worth <b>" + fmt(total) + "</b>. Add <b>" + fmt(LIMITS[0] - total) + "</b> more to unlock Extra " + PCT[0] + "% off.";
    }
    if (hint.innerHTML !== msg) hint.innerHTML = msg;  // only touch the live region when the text really changes
    if (availBtn) availBtn.hidden = best < 0;
    /* phones: the tiers are a swipeable row; bring the unlocked one into view (once per change) */
    var row = tiers[0].parentNode;
    if (best >= 0 && row.scrollWidth > row.clientWidth && row.getAttribute("data-shown") !== String(best)) {
      row.setAttribute("data-shown", best);
      row.scrollTo({ left: tiers[best].offsetLeft - parseFloat(getComputedStyle(row).paddingLeft || 0), behavior: "smooth" });
    }
  }
  if (availBtn) availBtn.addEventListener("click", function () {
    var S = window.RKStore; if (!S) return;
    var p = prices(), inCart = S.counts();
    picked(p).forEach(function (id) { if (!inCart[id]) S.addToCart(id); });
    if (S.openCart) S.openCart(window.matchMedia("(max-width: 767px)").matches);
  });
  document.addEventListener("rk-store", renderLadder);
  window.addEventListener("storage", renderLadder);
  window.addEventListener("load", renderLadder);
  renderLadder();

  /* ---------- phones: the chip bar turns solid once it sticks to the top ---------- */
  if (chips && "IntersectionObserver" in window) {
    var stick = new IntersectionObserver(function (es) {
      var r = es[0].boundingClientRect;
      chips.classList.toggle("is-stuck", es[0].intersectionRatio < 1 && r.top <= 1 && r.bottom > 0);
    }, { threshold: [0, 1], rootMargin: "-1px 0px 0px 0px" });
    stick.observe(chips);
  }

  /* ---------- reveal on scroll ---------- */
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    document.documentElement.classList.add("sb-anim");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, d = parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0;
        el.classList.add("is-in"); io.unobserve(el);
        /* once revealed, drop the reveal classes so the element's own hover/transition rules apply again */
        setTimeout(function () { el.classList.remove("sb-reveal", "is-in"); }, 800 + d * 1000);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll(".sb-reveal").forEach(function (el) { io.observe(el); });
  }

  /* ---------- links to a hidden section ----------
     On phones the other designs hide their own card grid (#cardGrid) and show these sections instead,
     so the hero button "किताबें देखें" (href="#cardGrid") would do nothing: send it to the collections here. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute("href").length < 2) return;
    var target = document.getElementById(a.getAttribute("href").slice(1));
    if (!target || target.offsetParent !== null) return;         /* missing, or visible: leave it alone */
    var alt = document.getElementById("sbCollections");
    if (!alt || alt.offsetParent === null) return;
    e.preventDefault();
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    alt.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });
})();
