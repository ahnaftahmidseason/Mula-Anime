// ==========================================================================
// MULA ANIME — Theme-Matched Hardware-Accelerated Custom Cursors
// 3 Premium Custom Cursors adapted from user designs to Mula Emerald Dark:
//   1. 'sleek3d' — Sculpted Obsidian-Emerald Soft 3D Dart
//   2. 'pixel'   — 3D Extruded Glossy Emerald Pixel Hand
//   3. 'chrome'  — Beveled Holographic Emerald-Cyan Chrome Arrow
//   4. 'default' — Standard OS System Cursor (Off)
// Uses native CSS hardware cursor plane (zero JS frame lag, 120Hz+ smooth!)
// ==========================================================================

function encodeSvgCursor(svg) {
  const cleaned = svg.replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();
  return `data:image/svg+xml,${encodeURIComponent(cleaned)}`;
}

// 1. Sculpted Obsidian-Emerald Soft 3D Dart (Image 1 adapted to Mula theme)
function makeSleek3DSvg(hover = false) {
  const rimStart = hover ? '#8affc4' : '#52f7a6';
  const rimEnd = hover ? '#22d3ee' : '#19b968';
  const bodyTop = hover ? '#1b3d31' : '#142a22';
  const bodyMid = hover ? '#0d1f19' : '#0a1411';
  const glowOp = hover ? '0.95' : '0.68';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
    <defs>
      <linearGradient id="sBody" x1="4" y1="4" x2="26" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${bodyTop}"/>
        <stop offset="55%" stop-color="${bodyMid}"/>
        <stop offset="100%" stop-color="#050908"/>
      </linearGradient>
      <linearGradient id="sRim" x1="3" y1="3" x2="27" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#d8ffec"/>
        <stop offset="35%" stop-color="${rimStart}"/>
        <stop offset="100%" stop-color="${rimEnd}"/>
      </linearGradient>
      <radialGradient id="sSpec" cx="38%" cy="30%" r="55%">
        <stop offset="0%" stop-color="#6dffb7" stop-opacity="0.48"/>
        <stop offset="60%" stop-color="#2ee58a" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- Soft outer emerald halo -->
    <path d="M5.4 4.2 C7.8 3.6 21.8 8.4 26.8 11.4 C29.4 13.0 29.0 15.8 26.1 16.7 L18.3 19.0 C16.9 19.4 15.8 20.5 15.3 21.9 L12.9 28.4 C11.8 31.1 8.8 30.8 7.8 27.9 L3.8 8.0 C3.3 5.7 4.0 4.6 5.4 4.2 Z"
      fill="none" stroke="${rimStart}" stroke-width="2.4" stroke-opacity="${glowOp}" />
    <!-- Sculpted 3D obsidian dart body -->
    <path d="M5.4 4.2 C7.8 3.6 21.8 8.4 26.8 11.4 C29.4 13.0 29.0 15.8 26.1 16.7 L18.3 19.0 C16.9 19.4 15.8 20.5 15.3 21.9 L12.9 28.4 C11.8 31.1 8.8 30.8 7.8 27.9 L3.8 8.0 C3.3 5.7 4.0 4.6 5.4 4.2 Z"
      fill="url(#sBody)" stroke="url(#sRim)" stroke-width="1.35" stroke-linejoin="round" />
    <!-- Pillowy 3D specular volume sheen -->
    <path d="M6.2 5.4 C9.5 5.4 19.8 9.2 25.0 12.1 C25.9 12.6 25.7 13.7 24.4 14.1 L17.3 16.4 C15.2 17.1 13.6 18.7 12.9 20.8 L10.7 26.5 C10.3 27.3 9.4 27.1 9.1 26.2 L5.4 7.7 C5.1 6.3 5.5 5.4 6.2 5.4 Z"
      fill="url(#sSpec)" />
    <!-- Top studio rim highlight -->
    <path d="M6.5 5.2 C11.0 5.9 19.6 8.9 25.4 12.2" fill="none" stroke="#c8ffe4" stroke-width="1.15" stroke-linecap="round" stroke-opacity="0.88" />
  </svg>`;
}

// 2. 3D Extruded Glossy Emerald Pixel Hand (Image 2 adapted to Mula theme)
function makePixelHandSvg(hover = false) {
  const faceTop = hover ? '#7bffbf' : '#f2fff9';
  const faceBot = hover ? '#2ee58a' : '#bdfce0';
  const outline = hover ? '#6dffb7' : '#2ee58a';
  const sideDark = '#082016';
  const sideMid = '#134931';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" shape-rendering="crispEdges">
    <defs>
      <linearGradient id="pFace" x1="8" y1="4" x2="26" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${faceTop}"/>
        <stop offset="100%" stop-color="${faceBot}"/>
      </linearGradient>
    </defs>
    <!-- 3D Extruded Side Depth Block -->
    <g fill="${sideDark}">
      <rect x="8" y="4" width="2" height="14"/>
      <rect x="4" y="14" width="2" height="6"/>
      <rect x="6" y="18" width="2" height="6"/>
      <rect x="8" y="22" width="2" height="5"/>
      <rect x="10" y="26" width="14" height="3"/>
      <rect x="24" y="24" width="2" height="3"/>
    </g>
    <g fill="${sideMid}">
      <rect x="10" y="25" width="14" height="2"/>
      <rect x="7" y="19" width="2" height="5"/>
      <rect x="5" y="15" width="2" height="4"/>
    </g>
    <!-- Crisp Emerald Pixel Outline -->
    <path fill="${outline}" d="M10 2h4v8h3v1h4v1h3v2h2v8h-1v3h-2v2H11v-2H9v-3H7v-3H5v-5h4v2h1V2z"/>
    <!-- Glossy Mint-White Pixel Palm & Fingers -->
    <path fill="url(#pFace)" d="M11 3h2v11h1v-3h2v4h1v-3h2v4h1v-2h2v3h1v-1h1v6h-1v2h-1v1H12v-2h-2v-3H8v-2H7v-3h2v2h2V3z"/>
    <!-- Finger Separation Pixel Lines -->
    <g fill="#0c2a1d">
      <rect x="14" y="11" width="1" height="4"/>
      <rect x="18" y="12" width="1" height="4"/>
      <rect x="21" y="14" width="1" height="3"/>
    </g>
    <!-- Diagonal Specular Gloss Highlight -->
    <path fill="#ffffff" fill-opacity="0.72" d="M11 4h2v5h-2zM14 13h2v2h-2zM12 16h5v2h-5z"/>
  </svg>`;
}

// 3. Beveled Holographic Emerald-Cyan Chrome Arrow (Image 3 adapted to Mula theme)
function makeChromeArrowSvg(hover = false) {
  const edgeBright = hover ? '#ffffff' : '#d2ffea';
  const leftMid = hover ? '#52f7a6' : '#2ee58a';
  const leftDeep = hover ? '#0891b2' : '#0f5c52';
  const rightMid = hover ? '#164e63' : '#10282a';
  const rimColor = hover ? '#6dffb7' : '#35eb92';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
    <defs>
      <linearGradient id="cLeft" x1="4" y1="3" x2="17" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${edgeBright}"/>
        <stop offset="28%" stop-color="${leftMid}"/>
        <stop offset="68%" stop-color="${leftDeep}"/>
        <stop offset="100%" stop-color="#22d3ee"/>
      </linearGradient>
      <linearGradient id="cRight" x1="5" y1="4" x2="27" y2="25" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#b8ffe0"/>
        <stop offset="32%" stop-color="${rightMid}"/>
        <stop offset="72%" stop-color="#071216"/>
        <stop offset="100%" stop-color="#2ee58a"/>
      </linearGradient>
      <linearGradient id="cRim" x1="3" y1="2" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="40%" stop-color="${rimColor}"/>
        <stop offset="75%" stop-color="#22d3ee"/>
        <stop offset="100%" stop-color="#c4ffe3"/>
      </linearGradient>
    </defs>
    <!-- Metallic Beveled Outer Arrow Silhouette -->
    <path d="M4.2 3.2 L26.8 13.4 C28.1 14.0 28.0 15.8 26.6 16.3 L19.8 18.6 L24.6 25.0 C25.4 26.1 25.1 27.6 23.9 28.3 L22.0 29.4 C20.8 30.1 19.3 29.7 18.6 28.5 L14.2 21.8 L10.6 26.8 C9.7 28.0 7.8 27.6 7.5 26.1 L3.3 4.8 C3.1 3.7 3.6 2.9 4.2 3.2 Z"
      fill="url(#cRight)" stroke="url(#cRim)" stroke-width="1.5" stroke-linejoin="round" />
    <!-- Faceted Left Iridescent Plane -->
    <path d="M4.8 4.4 L14.5 20.6 L10.0 26.0 C9.5 26.6 8.6 26.4 8.4 25.6 L4.4 5.2 Z"
      fill="url(#cLeft)" />
    <!-- Glossy Stem Highlight -->
    <path d="M14.7 19.5 L18.5 18.2 L23.5 25.3 C24.0 26.0 23.8 26.9 23.1 27.3 L21.4 28.3 C20.7 28.7 19.8 28.4 19.4 27.7 Z"
      fill="url(#cLeft)" fill-opacity="0.72" />
    <!-- Razor Specular Spine Ridge -->
    <path d="M4.9 4.5 L14.7 20.4" stroke="#ffffff" stroke-width="1.15" stroke-linecap="round" stroke-opacity="0.92" />
    <path d="M5.2 4.3 L25.6 14.2" stroke="#e4fff2" stroke-width="0.95" stroke-linecap="round" stroke-opacity="0.82" />
  </svg>`;
}

export const CURSOR_STYLES = [
  {
    id: 'chrome',
    label: 'Chrome',
    desc: 'Holographic Metal Arrow',
    hotspot: '4 3',
    svg: makeChromeArrowSvg(false),
    hoverSvg: makeChromeArrowSvg(true),
  },
  {
    id: 'sleek3d',
    label: 'Sleek 3D',
    desc: 'Obsidian Emerald Dart',
    hotspot: '4 4',
    svg: makeSleek3DSvg(false),
    hoverSvg: makeSleek3DSvg(true),
  },
  {
    id: 'pixel',
    label: 'Pixel Hand',
    desc: '3D Glossy Retro Hand',
    hotspot: '11 3',
    svg: makePixelHandSvg(false),
    hoverSvg: makePixelHandSvg(true),
  },
  {
    id: 'default',
    label: 'System',
    desc: 'Standard OS Cursor (Off)',
    hotspot: null,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M8 5v20l5.5-5.2 3.8 7.4 2.8-1.4-3.7-7.2H24L8 5z" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
    hoverSvg: null,
  },
];

let styleEl = null;

function ensureCursorStylesheet() {
  if (styleEl) return;
  styleEl = document.createElement('style');
  styleEl.id = 'mula-custom-cursors';

  const rules = CURSOR_STYLES.filter((c) => c.id !== 'default').map((c) => {
    const baseUrl = encodeSvgCursor(c.svg);
    const hoverUrl = encodeSvgCursor(c.hoverSvg || c.svg);
    return `
      html[data-cursor="${c.id}"],
      html[data-cursor="${c.id}"] body {
        cursor: url("${baseUrl}") ${c.hotspot}, auto;
      }
      html[data-cursor="${c.id}"] a,
      html[data-cursor="${c.id}"] button,
      html[data-cursor="${c.id}"] [role="button"],
      html[data-cursor="${c.id}"] select,
      html[data-cursor="${c.id}"] label,
      html[data-cursor="${c.id}"] .anime-card,
      html[data-cursor="${c.id}"] .cat-pill,
      html[data-cursor="${c.id}"] .cw-card,
      html[data-cursor="${c.id}"] .notif-item,
      html[data-cursor="${c.id}"] .ai-anime-card {
        cursor: url("${hoverUrl}") ${c.hotspot}, pointer;
      }
      html[data-cursor="${c.id}"] input[type="text"],
      html[data-cursor="${c.id}"] input[type="search"],
      html[data-cursor="${c.id}"] input[type="url"],
      html[data-cursor="${c.id}"] input[type="number"],
      html[data-cursor="${c.id}"] textarea {
        cursor: text;
      }
    `;
  });

  styleEl.textContent = rules.join('\n');
  document.head.appendChild(styleEl);
}

export function applyCursorStyle(modeId) {
  ensureCursorStylesheet();
  const valid = CURSOR_STYLES.some((c) => c.id === modeId) ? modeId : 'chrome';
  if (valid === 'default') {
    document.documentElement.removeAttribute('data-cursor');
  } else {
    document.documentElement.setAttribute('data-cursor', valid);
  }
  return valid;
}
