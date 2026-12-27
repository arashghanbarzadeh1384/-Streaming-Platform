import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const palettes = [
  ["#1b0b0b", "#7a1f1f", "#ff8a5b", "#ffd39b"],
  ["#06141b", "#0b4f6c", "#20a4b8", "#b8f2e6"],
  ["#120b2e", "#4b1f8f", "#8d5cf6", "#f0c4ff"],
  ["#101a0c", "#315b2a", "#86b84f", "#f1ffd6"],
  ["#1a1004", "#8a4b0f", "#f4a62a", "#fff0c2"],
  ["#160b16", "#7a2459", "#e0559a", "#ffd2e8"],
  ["#07131f", "#173b67", "#4f8cff", "#d7e7ff"],
  ["#161616", "#4a4a4a", "#b8b8b8", "#ffffff"],
  ["#190b0b", "#591515", "#d33f3f", "#ffd0c2"],
  ["#071916", "#0e5045", "#1fc7a3", "#d7fff6"],
];

const posterTitles = [
  "TEHRAN NOIR",
  "THE LAST FRAME",
  "ORBIT 9",
  "SILENT TIDE",
  "KAVEH",
  "MIDNIGHT LINE",
  "THE GLASS CITY",
  "BEYOND DUNE",
  "RED HORIZON",
  "ECHOES",
  "THE ARCHITECT",
  "NORTH WIND",
  "SEVEN LETTERS",
  "AFTER RAIN",
  "THE KEEPER",
  "NEON HEART",
  "BLACK MIRROR",
  "THE SUMMIT",
  "PARALLEL",
  "WINTER SUN",
  "THE LAST CARAVAN",
  "SHADOW GAME",
  "DREAMSCAPE",
  "THE SIGNAL",
  "PAPER MOON",
  "THE INVESTIGATOR",
  "LOST FREQUENCY",
  "GOLDEN HOUR",
  "THE WITNESS",
  "NIGHT SHIFT",
];

const backdropTitles = [
  "TEHRAN NOIR",
  "ORBIT 9",
  "THE GLASS CITY",
  "KAVEH",
  "MIDNIGHT LINE",
  "SILENT TIDE",
  "THE LAST FRAME",
  "RED HORIZON",
  "THE SIGNAL",
  "AFTER RAIN",
];

function esc(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function poster(index, title) {
  const [base, mid, accent, light] = palettes[index % palettes.length];
  const cx = 100 + ((index * 47) % 220);
  const cy = 180 + ((index * 31) % 180);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${base}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${accent}"/></linearGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="55%"><stop stop-color="${light}" stop-opacity=".72"/><stop offset=".45" stop-color="${accent}" stop-opacity=".3"/><stop offset="1" stop-color="${base}" stop-opacity="0"/></radialGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".88"/></linearGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .11"/></feComponentTransfer></filter>
  </defs>
  <rect width="600" height="900" fill="url(#bg)"/>
  <circle cx="${cx}" cy="${cy}" r="300" fill="url(#glow)"/>
  <g opacity=".34" fill="none" stroke="${light}" stroke-width="1.5">
    <circle cx="${cx}" cy="${cy}" r="120"/><circle cx="${cx}" cy="${cy}" r="190"/><circle cx="${cx}" cy="${cy}" r="260"/>
  </g>
  <path d="M0 650 L120 ${470 + (index % 5) * 22} L230 590 L350 ${410 + (index % 4) * 35} L475 610 L600 480 L600 900 L0 900Z" fill="${base}" opacity=".86"/>
  <path d="M0 730 L150 590 L290 710 L420 560 L600 720 L600 900 L0 900Z" fill="#050506" opacity=".74"/>
  <rect width="600" height="900" filter="url(#grain)" opacity=".55"/>
  <rect width="600" height="900" fill="url(#shade)"/>
  <g fill="${light}">
    <rect x="42" y="46" width="46" height="6" rx="3"/>
    <text x="42" y="82" font-family="Arial, sans-serif" font-size="17" font-weight="700" letter-spacing="5">PARDEH ORIGINAL</text>
  </g>
  <text x="42" y="768" font-family="Arial Black, Arial, sans-serif" font-size="${title.length > 15 ? 54 : 66}" font-weight="900" letter-spacing="-2" fill="#fff">${esc(title.split(" ")[0])}</text>
  <text x="42" y="830" font-family="Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="5" fill="${light}">${esc(title.split(" ").slice(1).join(" "))}</text>
  <rect x="42" y="858" width="74" height="4" rx="2" fill="${accent}"/>
</svg>`;
}

function backdrop(index, title) {
  const [base, mid, accent, light] = palettes[(index + 2) % palettes.length];
  const x = 820 + ((index * 173) % 560);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2=".8"><stop stop-color="${base}"/><stop offset=".48" stop-color="${mid}"/><stop offset="1" stop-color="${accent}"/></linearGradient>
    <radialGradient id="glow" cx="72%" cy="40%" r="48%"><stop stop-color="${light}" stop-opacity=".82"/><stop offset=".38" stop-color="${accent}" stop-opacity=".42"/><stop offset="1" stop-color="${base}" stop-opacity="0"/></radialGradient>
    <linearGradient id="left" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#050506" stop-opacity=".96"/><stop offset=".48" stop-color="#050506" stop-opacity=".35"/><stop offset="1" stop-color="#050506" stop-opacity="0"/></linearGradient>
    <linearGradient id="bottom" x1="0" y1="0" x2="0" y2="1"><stop offset=".54" stop-color="#050506" stop-opacity="0"/><stop offset="1" stop-color="#050506" stop-opacity=".96"/></linearGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .1"/></feComponentTransfer></filter>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <circle cx="${x}" cy="390" r="390" fill="url(#glow)"/>
  <g opacity=".28" fill="none" stroke="${light}" stroke-width="2">
    <circle cx="${x}" cy="390" r="170"/><circle cx="${x}" cy="390" r="270"/><circle cx="${x}" cy="390" r="370"/>
  </g>
  <path d="M0 820 L260 640 L480 760 L730 470 L980 740 L1230 520 L1500 720 L1740 510 L1920 680 L1920 1080 L0 1080Z" fill="${base}" opacity=".9"/>
  <path d="M0 920 L330 710 L620 860 L910 630 L1200 870 L1480 680 L1920 880 L1920 1080 L0 1080Z" fill="#050506" opacity=".72"/>
  <rect width="1920" height="1080" filter="url(#grain)" opacity=".45"/>
  <rect width="1920" height="1080" fill="url(#left)"/>
  <rect width="1920" height="1080" fill="url(#bottom)"/>
  <text x="110" y="118" font-family="Arial, sans-serif" font-weight="700" font-size="22" letter-spacing="8" fill="${light}" opacity=".72">PARDEH ORIGINAL · ${esc(title)}</text>
</svg>`;
}

function avatar(index) {
  const [base, mid, accent] = palettes[(index * 3) % palettes.length];
  const initials = ["آ", "س", "م", "ن", "ر", "ک", "پ", "ش"][index % 8];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${mid}"/><stop offset="1" stop-color="${accent}"/></linearGradient></defs>
  <rect width="256" height="256" rx="128" fill="${base}"/><circle cx="128" cy="128" r="112" fill="url(#g)" opacity=".9"/>
  <circle cx="128" cy="100" r="44" fill="${base}" opacity=".7"/><path d="M42 238c10-58 44-88 86-88s76 30 86 88" fill="${base}" opacity=".7"/>
  <text x="128" y="148" text-anchor="middle" font-family="Tahoma, Arial, sans-serif" font-size="68" font-weight="700" fill="#fff">${initials}</text>
</svg>`;
}

mkdirSync(join(root, "public/images/posters"), { recursive: true });
mkdirSync(join(root, "public/images/backdrops"), { recursive: true });
mkdirSync(join(root, "public/images/avatars"), { recursive: true });

posterTitles.forEach((title, index) => {
  const id = String(index + 1).padStart(2, "0");
  writeFileSync(
    join(root, `public/images/posters/poster-${id}.svg`),
    poster(index, title),
  );
});
backdropTitles.forEach((title, index) => {
  const id = String(index + 1).padStart(2, "0");
  writeFileSync(
    join(root, `public/images/backdrops/backdrop-${id}.svg`),
    backdrop(index, title),
  );
});
for (let index = 0; index < 8; index += 1) {
  writeFileSync(
    join(root, `public/images/avatars/avatar-${index + 1}.svg`),
    avatar(index),
  );
}
console.log("Generated local artwork.");
