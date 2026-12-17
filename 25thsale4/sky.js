/* Design 4 (pixel): fills the fixed sky layer (#pxSky) with drifting pixel clouds and twinkling stars.
   The sky's colour bands are a background image (assets/px/sky.png) set in pixel.css.
   Clouds move in small whole-pixel steps (CSS steps()), stars blink on and off: no smooth tweening, like an 8-bit game. */
(function () {
  var sky = document.getElementById("pxSky");
  if (!sky) return;
  var phone = window.matchMedia("(max-width: 767px)").matches;
  var P = phone ? 3 : 4;                       /* one art pixel, in CSS pixels */
  var CLOUDS = [[30, 11], [22, 8], [40, 13]];  /* sprite sizes in art pixels (assets/px/cloud-N.png) */
  var rnd = function (a, b) { return a + Math.random() * (b - a); };

  var nClouds = phone ? 3 : 5;
  for (var i = 0; i < nClouds; i++) {
    var k = i % CLOUDS.length, scale = P * (i % 3 === 0 ? 2 : 1);
    var img = document.createElement("img");
    img.className = "px-cloud";
    img.src = "assets/px/cloud-" + (k + 1) + ".png?v=1";
    img.alt = "";
    img.width = CLOUDS[k][0] * scale;
    img.height = CLOUDS[k][1] * scale;
    img.style.top = rnd(4, 88).toFixed(1) + "%";
    var dur = rnd(90, 170);
    img.style.animationDuration = dur.toFixed(0) + "s";
    img.style.animationDelay = (-rnd(0, dur)).toFixed(1) + "s";   /* start already spread across the screen */
    sky.appendChild(img);
  }

  /* stars only in the dark upper part of the sky */
  var nStars = phone ? 8 : 16;
  for (var j = 0; j < nStars; j++) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    var size = P * (j % 4 === 0 ? 5 : 3);
    s.setAttribute("class", "px-twinkle");
    s.setAttribute("viewBox", "0 0 5 5");
    s.setAttribute("width", size);
    s.setAttribute("height", size);
    s.style.left = rnd(1, 98).toFixed(1) + "%";
    s.style.top = rnd(1, 50).toFixed(1) + "%";
    s.style.animationDuration = rnd(2.8, 5).toFixed(2) + "s";   /* slow blink: less flicker behind text */
    s.style.animationDelay = (-rnd(0, 3)).toFixed(2) + "s";
    var u = document.createElementNS("http://www.w3.org/2000/svg", "use");
    u.setAttribute("href", "#pxSpark");
    s.appendChild(u);
    sky.appendChild(s);
  }
})();
