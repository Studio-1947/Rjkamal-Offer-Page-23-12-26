/* Design 4 (pixel): the same 9 collections as the zine page (/25thsale/script.js), with pixel art card pictures
   (assets/cards/card-1.webp ... card-9.webp) and pixel trees and sparkles. */
const cardImg = (n) => `assets/cards/card-${n}.webp?v=2`;   /* 960x720 copies of the art in assets/cards/ (card-2 = gift box, card-3 = book bundle) */

const cards = [
  { title: "सांता की पसंद",          cat: "रॉयल्टी पुस्तकें",                 off: "35% OFF", img: cardImg(1) },
  { title: "छुपे हुए तोहफ़े",         cat: "चुनिंदा अनमोल किताबें",            off: "35% OFF", img: cardImg(2) },
  { title: "रचनावली की पोटली",      cat: "रचनावली",                          off: "35% OFF", img: cardImg(3) },
  { title: "अलाव की कहानियाँ",       cat: "प्रतिनिधि कहानियाँ (पेपरबैक)",       off: "25% OFF", img: cardImg(4) },
  { title: "सर्द रातों की कविताएँ",   cat: "प्रतिनिधि कवितायन (पेपरबैक)",       off: "25% OFF", img: cardImg(5) },
  { title: "क्रिसमस गिफ़्ट सेट",       cat: "गिफ़्टिंग सेट और किताबें",            off: "30% OFF", img: cardImg(6) },
  { title: "सांता का बड़ा थैला",       cat: "सुपर सेविंग बॉक्स सेट",             off: "30% OFF", img: cardImg(7) },
  { title: "नए साल की नई किताबें",   cat: "नई किताबें (पेपरबैक / हार्डकवर)",    off: "30% OFF", img: cardImg(8) },
  { title: "क्रिसमस ट्री के नीचे",     cat: "बाकी सभी किताबें",                 off: "20% OFF", img: cardImg(9) },
];

const grid = document.getElementById("cardGrid");

const treeIcon = `<svg class="diya-icon px-tree" viewBox="0 0 13 16" aria-hidden="true"><path class="pt-star" d="M6 0h1v1h-1zM5 1h3v1h-3z"/><path class="pt-leaf" d="M6 2h1v1h-1zM5 3h3v1h-3zM4 4h1v1h-1zM6 4h3v1h-3zM3 5h7v1h-7zM5 6h3v1h-3zM4 7h4v1h-4zM9 7h1v1h-1zM3 8h1v1h-1zM5 8h6v1h-6zM2 9h7v1h-7zM10 9h2v1h-2zM4 10h5v1h-5zM3 11h2v1h-2zM6 11h5v1h-5zM2 12h7v1h-7zM10 12h2v1h-2zM1 13h12v1h-12zM0 14h3v1h-3zM4 14h6v1h-6zM11 14h2v1h-2z"/><path class="pt-trunk" d="M5 15h3v1h-3z"/><path class="pt-light pt-light-1" d="M5 4h1v1h-1zM9 12h1v1h-1z"/><path class="pt-light pt-light-2" d="M8 7h1v1h-1zM10 14h1v1h-1z"/><path class="pt-light pt-light-3" d="M4 8h1v1h-1zM3 14h1v1h-1z"/><path class="pt-light pt-light-4" d="M9 9h1v1h-1z"/><path class="pt-light pt-light-5" d="M5 11h1v1h-1z"/></svg>`;  /* drawn inline so pixel.css can colour it */
const spark = (pos, size) =>
  `<svg class="corner-sparkle corner-sparkle--${pos} corner-sparkle--${size}" viewBox="0 0 5 5" aria-hidden="true"><use href="#pxSpark"/></svg>`;

const sparkleSizes = ["sm", "md", "lg"];

cards.forEach((c, i) => {
  const card = document.createElement("div");
  card.className = "book-card";
  card.innerHTML = `
    <div class="card-art">
      <img src="${c.img}" alt="${c.title}" width="960" height="720" loading="lazy">
      ${spark("tl", sparkleSizes[i % 3])}
      ${spark("tr", sparkleSizes[(i + 1) % 3])}
    </div>
    <div class="card-body">
      <h3>${c.title}</h3>
      <p class="card-cat">${c.cat}</p>
      <span class="badge">${c.off} <span class="arrow"><i>→</i></span></span>
      <div class="diya-wrap">${treeIcon}</div>
    </div>
  `;
  grid.appendChild(card);
});

/* phones: the shared sections (../25thsale3/sections.js) build the tiles. Every small tile's title is set on
   exactly two lines, split at a natural break, so short and long names match (pixel.css: .px-tl). */
document.addEventListener("DOMContentLoaded", () => {
  const SPLIT = {
    "सांता की पसंद": "सांता की|पसंद",
    "छुपे हुए तोहफ़े": "छुपे हुए|तोहफ़े",
    "रचनावली की पोटली": "रचनावली की|पोटली",
    "अलाव की कहानियाँ": "अलाव की|कहानियाँ",
    "सर्द रातों की कविताएँ": "सर्द रातों की|कविताएँ",
    "क्रिसमस गिफ़्ट सेट": "क्रिसमस|गिफ़्ट सेट",
    "सांता का बड़ा थैला": "सांता का|बड़ा थैला",
    "नए साल की नई किताबें": "नए साल की|नई किताबें",
    "क्रिसमस ट्री के नीचे": "क्रिसमस ट्री|के नीचे",
  };
  document.querySelectorAll("#sbGrid .sb-card__title").forEach((h) => {
    const s = SPLIT[h.textContent.trim()];
    if (!s) return;
    const [a, b] = s.split("|");
    h.innerHTML = `<span class="px-tl">${a}</span> <span class="px-tl">${b}</span>`;
  });
});
