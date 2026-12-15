/* card art comes in one set per design option (assets/cards/zine-1.jpg ... storybook-9.jpg) */
const XMAS_STYLE = window.RK_XMAS_STYLE || "zine";
const XMAS_BASE = window.RK_XMAS_BASE || "";
const cardImg = (n) => `${XMAS_BASE}assets/cards/${XMAS_STYLE}-${n}.jpg?v=1`;

/* Kitabon Wale Santa 2026: the 9 product-discount groups from the sales programme, with Christmas names.
   "cat" is the real group name, shown small under the title. Images were made with Magnific for each design option. */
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

const treeIcon = `
<svg class="diya-icon xmas-tree" viewBox="0 0 64 76" width="52" height="62" aria-hidden="true">
  <path class="xt-leaf" d="M32 13 19 32h6L13 49h8L8 66h48L43 49h8L39 32h6z"/>
  <rect class="xt-trunk" x="27" y="66" width="10" height="8" rx="1.5"/>
  <path class="xt-star" d="M32 1l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>
  <circle class="xt-light xt-light-1" cx="29" cy="28" r="2.1"/>
  <circle class="xt-light xt-light-2" cx="37" cy="40" r="2.1"/>
  <circle class="xt-light xt-light-3" cx="23" cy="45" r="2.1"/>
  <circle class="xt-light xt-light-4" cx="41" cy="56" r="2.1"/>
  <circle class="xt-light xt-light-5" cx="22" cy="60" r="2.1"/>
</svg>`;

const sparkleSizes = ["sm", "md", "lg"];

cards.forEach((c, i) => {
  const card = document.createElement("div");
  card.className = "book-card";
  const tl = sparkleSizes[i % 3];
  const tr = sparkleSizes[(i + 1) % 3];
  card.innerHTML = `
    <div class="card-art">
      <img src="${c.img}" alt="${c.title}" loading="lazy">
      <span class="corner-sparkle corner-sparkle--tl corner-sparkle--${tl}">✦</span>
      <span class="corner-sparkle corner-sparkle--tr corner-sparkle--${tr}">✦</span>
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
