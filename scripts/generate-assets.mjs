#!/usr/bin/env node
/**
 * Deterministic zero-dependency SVG generator for GaredJr GitHub profile README.
 * Visual language: GaredJr's 3-piece cerulean/sky-blue profile mark + crisp pixel craft.
 * Generates 8 light/dark SVG plates into assets/.
 *
 * Usage: node scripts/generate-assets.mjs
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "assets");
mkdirSync(OUT_DIR, { recursive: true });

const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace";

const THEMES = {
  light: {
    bg: "#ffffff",
    surface: "#f3f8fd",
    raised: "#e4f0fa",
    rule: "#cde0f0",
    ruleStrong: "#8cb4d6",
    ink: "#0a1929",
    inkMuted: "#3e5770",
    blue: "#0076c6",
    sky: "#00a8e8",
    blueDeep: "#004b87",
    skyDeep: "#0070a3",
    pixelDot: "#cfe1f2",
    onBlue: "#ffffff",
    onSky: "#042033",
    oledBg: "#0a1624",
    oledBarBg: "#1b314a",
    cornerTick: "#0076c6",
  },
  dark: {
    bg: "#0d1117",
    surface: "#111a26",
    raised: "#172435",
    rule: "#21354d",
    ruleStrong: "#335275",
    ink: "#eef6fc",
    inkMuted: "#92adc7",
    blue: "#1a8fe3",
    sky: "#29beff",
    blueDeep: "#0c497a",
    skyDeep: "#0d6c99",
    pixelDot: "#1e3147",
    onBlue: "#eef6fc",
    onSky: "#041a2b",
    oledBg: "#070e17",
    oledBarBg: "#172a40",
    cornerTick: "#29beff",
  },
};

function fmt(n) {
  return Number(n.toFixed(2));
}

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Exact 3-piece GaredJr profile picture emblem inside a 100x100 local box:
 *  - Left tall rounded slab (blue): rounded left corners, flat right edge
 *  - Top-right circle (sky)
 *  - Bottom-right leaf tile (blue): rounded top-left & bottom-right corners
 */
function profileMark(x, y, scale, t, { animated = false } = {}) {
  const circleClass = animated ? ' class="avatar-dot"' : "";
  return `<g transform="translate(${fmt(x)} ${fmt(y)}) scale(${fmt(scale)})">
    <path d="M42 14 H36 A20 20 0 0 0 16 34 V66 A20 20 0 0 0 36 86 H42 Z" fill="${t.blue}"/>
    <circle cx="72" cy="32" r="18" fill="${t.sky}"${circleClass}/>
    <path d="M72 50 H90 V68 A18 18 0 0 1 72 86 H54 V68 A18 18 0 0 1 72 50 Z" fill="${t.blue}"/>
  </g>`;
}

/**
 * Stepped pixel-cornered frame overlay with 4x4 corner notches.
 */
function pixelFrame(x, y, w, h, t, { fill = t.bg, stroke = t.rule, corner = t.cornerTick, step = 4 } = {}) {
  const p = [
    [x + step, y],
    [x + w - step, y],
    [x + w - step, y + step],
    [x + w, y + step],
    [x + w, y + h - step],
    [x + w - step, y + h - step],
    [x + w - step, y + h],
    [x + step, y + h],
    [x + step, y + h - step],
    [x, y + h - step],
    [x, y + step],
    [x + step, y + step],
  ]
    .map((pt) => pt.join(","))
    .join(" ");

  const ticks = `
    <rect x="${x}" y="${y}" width="${step}" height="${step}" fill="${corner}" shape-rendering="crispEdges"/>
    <rect x="${x + w - step}" y="${y}" width="${step}" height="${step}" fill="${corner}" shape-rendering="crispEdges"/>
    <rect x="${x}" y="${y + h - step}" width="${step}" height="${step}" fill="${corner}" shape-rendering="crispEdges"/>
    <rect x="${x + w - step}" y="${y + h - step}" width="${step}" height="${step}" fill="${corner}" shape-rendering="crispEdges"/>`;

  return `<polygon points="${p}" fill="${fill}" stroke="${stroke}" stroke-width="1" shape-rendering="crispEdges"/>${ticks}`;
}

/**
 * Crisp 5x5 bitmap pixel font for the 3D extruded GAREDJR wordmark.
 */
const PIXEL_FONT = {
  G: ["01110", "10000", "10111", "10001", "01110"],
  A: ["01110", "10001", "11111", "10001", "10001"],
  R: ["11110", "10001", "11110", "10010", "10001"],
  E: ["11111", "10000", "11110", "10000", "11111"],
  D: ["11110", "10001", "10001", "10001", "11110"],
  J: ["00111", "00010", "00010", "10010", "01100"],
};

function pixelWordmark(word, startX, startY, cell, gap, dx, dy, colors) {
  let shadows = "";
  let faces = "";
  let cursorX = startX;

  for (let li = 0; li < word.length; li++) {
    const ch = word[li];
    const glyph = PIXEL_FONT[ch];
    if (!glyph) continue;
    const isHighlight = li >= 5; // "JR" highlighted in sky azure
    const face = isHighlight ? colors.sky : colors.blue;
    const deep = isHighlight ? colors.skyDeep : colors.blueDeep;

    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] !== "1") continue;
        const px = cursorX + c * cell;
        const py = startY + r * cell;
        // 3D stepped extrusion shadow block
        shadows += `<rect x="${px + dx}" y="${py + dy}" width="${cell}" height="${cell}" fill="${deep}" shape-rendering="crispEdges"/>`;
        // Half-step bridge fill for crisp solid extrusion look
        shadows += `<rect x="${px + Math.round(dx * 0.5)}" y="${py + Math.round(dy * 0.5)}" width="${cell}" height="${cell}" fill="${deep}" shape-rendering="crispEdges"/>`;
        // Front face voxel
        faces += `<rect x="${px}" y="${py}" width="${cell}" height="${cell}" fill="${face}" shape-rendering="crispEdges"/>`;
        // Tiny top-left specular pixel bevel
        faces += `<rect x="${px}" y="${py}" width="${cell}" height="2" fill="#ffffff" fill-opacity="0.18" shape-rendering="crispEdges"/>`;
      }
    }
    cursorX += glyph[0].length * cell + gap;
  }

  return `<g class="wordmark-shadow">${shadows}</g><g class="wordmark-face">${faces}</g>`;
}

/**
 * Generates an organic closed procedural blob path (for Blobdle cartridge).
 */
function blobPath(cx, cy, baseR, seed = 42, steps = 28) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const mod =
      1 +
      0.16 * Math.sin(a * 3 + seed * 0.17) +
      0.1 * Math.cos(a * 5 - seed * 0.31) +
      0.06 * Math.sin(a * 2 + seed * 0.7);
    const r = baseR * mod;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9]);
  }
  let d = "";
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const p3 = pts[(i + 2) % pts.length];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    if (i === 0) d = `M${fmt(p1[0])} ${fmt(p1[1])}`;
    d += ` C${fmt(cp1x)} ${fmt(cp1y)} ${fmt(cp2x)} ${fmt(cp2y)} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return d + " Z";
}

function generateHero(mode) {
  const t = THEMES[mode];
  const W = 920;
  const H = 310;

  // Subtle 20px pixel dot matrix background
  let dots = "";
  for (let x = 22; x < W - 16; x += 22) {
    for (let y = 22; y < H - 16; y += 22) {
      dots += `<rect x="${x}" y="${y}" width="2" height="2" fill="${t.pixelDot}" shape-rendering="crispEdges"/>`;
    }
  }

  // Stepped pixel vertical divider between hero lockup (0..626) and right diorama (640..904)
  let divider = "";
  for (let y = 24; y < H - 24; y += 12) {
    divider += `<rect x="631" y="${y}" width="2" height="6" fill="${t.ruleStrong}" shape-rendering="crispEdges"/>`;
  }

  // Pixel focus chips row (y=246)
  const chips = [
    { x: 36, w: 108, label: "PLANCK", sq: t.sky, stroke: t.blue, textFill: t.ink },
    { x: 156, w: 132, label: "MANAGETIC", sq: t.blue, stroke: t.sky, textFill: t.ink },
    { x: 300, w: 184, label: "PIXELS & PROCEDURAL", sq: t.ruleStrong, stroke: t.ruleStrong, textFill: t.inkMuted },
  ];
  let chipSvg = "";
  for (const c of chips) {
    chipSvg += `
    <rect x="${c.x}" y="246" width="${c.w}" height="28" fill="${t.surface}" stroke="${c.stroke}" stroke-width="1" shape-rendering="crispEdges"/>
    <rect x="${c.x + 10}" y="256" width="8" height="8" fill="${c.sq}" shape-rendering="crispEdges"/>
    <text x="${c.x + 26}" y="264" class="mono" font-size="10.5" font-weight="600" letter-spacing="0.8" fill="${c.textFill}">${escapeXml(c.label)}</text>`;
  }

  // Right Diorama: sculptural remix of GaredJr's avatar shapes + floating pixel voxels + pixel wave bars
  const barHeights = [14, 22, 32, 26, 38, 20, 12];
  let waveBars = "";
  barHeights.forEach((bh, i) => {
    const bx = 674 + i * 28;
    const by = 276 - bh;
    const isSky = i === 2 || i === 4;
    const color = isSky ? t.sky : t.blue;
    const cls = isSky ? ` class="bar-bob-${i}"` : "";
    // Stacked pixel-block bars
    let blocks = "";
    const steps = Math.floor(bh / 6);
    for (let s = 0; s < steps; s++) {
      const sy = 270 - s * 6;
      const op = s === steps - 1 ? 1 : 0.72 + s * 0.05;
      blocks += `<rect x="${bx}" y="${sy}" width="20" height="4" fill="${color}" fill-opacity="${fmt(Math.min(1, op))}" shape-rendering="crispEdges"/>`;
    }
    waveBars += `<g${cls}>${blocks}</g>`;
  });

  // Floating pixel voxels around right sculpture
  const voxels = [
    { x: 668, y: 54, s: 10, fill: t.sky, cls: "vox-a" },
    { x: 684, y: 42, s: 6, fill: t.blue, cls: "vox-b" },
    { x: 850, y: 66, s: 8, fill: t.sky, cls: "vox-b" },
    { x: 866, y: 122, s: 12, fill: t.blue, cls: "vox-a" },
    { x: 666, y: 168, s: 8, fill: t.blueDeep, cls: "vox-a" },
    { x: 834, y: 182, s: 10, fill: t.sky, cls: "vox-b" },
    { x: 760, y: 38, s: 8, fill: t.raised, stroke: t.ruleStrong, cls: "vox-b" },
  ];
  let voxelSvg = "";
  for (const v of voxels) {
    const strokeAttr = v.stroke ? ` stroke="${v.stroke}" stroke-width="1"` : "";
    voxelSvg += `<rect x="${v.x}" y="${v.y}" width="${v.s}" height="${v.s}" fill="${v.fill}"${strokeAttr} class="${v.cls}" shape-rendering="crispEdges"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="GaredJr — Planck and Managetic">
  <style>
    .sans { font-family: ${SANS}; }
    .mono { font-family: ${MONO}; }
    .avatar-dot, .vox-a, .vox-b, .bar-bob-2, .bar-bob-4, .diorama-float { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .avatar-dot { animation: floatSm 4.4s ease-in-out infinite; }
      .diorama-float { animation: floatMd 6.2s ease-in-out infinite; }
      .vox-a { animation: floatSm 5s ease-in-out infinite; }
      .vox-b { animation: floatSm 5.8s ease-in-out -1.8s infinite; }
      .bar-bob-2 { animation: pulseBar 3.6s ease-in-out infinite; }
      .bar-bob-4 { animation: pulseBar 4.2s ease-in-out -1.2s infinite; }
      @keyframes floatSm {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-2.5px); }
      }
      @keyframes floatMd {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-4px); }
      }
      @keyframes pulseBar {
        0%, 100% { transform: translateY(0px); opacity: 1; }
        50% { transform: translateY(-3px); opacity: 0.85; }
      }
    }
  </style>

  <!-- Pixel-cornered outer sheet -->
  ${pixelFrame(0.5, 0.5, W - 1, H - 1, t, { fill: t.bg, stroke: t.rule, corner: t.cornerTick, step: 6 })}

  <!-- Subtle dot matrix -->
  <g opacity="0.5">${dots}</g>

  <!-- Right diorama panel backdrop -->
  <rect x="646" y="16" width="258" height="278" fill="${t.surface}" stroke="${t.rule}" stroke-width="1" shape-rendering="crispEdges"/>
  ${divider}

  <!-- Top utility row -->
  <text x="36" y="36" class="mono" font-size="10.5" font-weight="600" letter-spacing="1.6" fill="${t.inkMuted}">GITHUB.COM / GAREDJR</text>
  <rect x="572" y="28" width="8" height="8" fill="${t.blueDeep}" shape-rendering="crispEdges"/>
  <rect x="584" y="28" width="8" height="8" fill="${t.blue}" shape-rendering="crispEdges"/>
  <rect x="596" y="28" width="8" height="8" fill="${t.sky}" shape-rendering="crispEdges"/>
  <line x1="36" y1="50" x2="604" y2="50" stroke="${t.rule}" stroke-width="1"/>

  <!-- Exact GaredJr profile mark inside clean elevated pixel tile -->
  ${pixelFrame(36, 70, 98, 98, t, { fill: t.surface, stroke: t.ruleStrong, corner: t.sky, step: 4 })}
  ${profileMark(33, 70, 0.98, t, { animated: true })}

  <!-- 3D Extruded Pixel Wordmark GAREDJR -->
  ${pixelWordmark("GAREDJR", 156, 92, 10, 9, 4, 4, t)}

  <!-- Short playful subtitle line -->
  <text x="36" y="200" class="sans" font-size="14.5" font-weight="500" fill="${t.ink}">Building tools, apps, and random ideas that escalate into real projects.</text>
  <text x="36" y="222" class="sans" font-size="13.5" fill="${t.inkMuted}">Right now mostly locked in on <tspan fill="${t.blue}" font-weight="600">Planck</tspan> and <tspan fill="${t.sky}" font-weight="600">Managetic</tspan>.</text>

  <!-- Stepped pixel focus chips -->
  ${chipSvg}

  <!-- Right Creative Pixel-Bauhaus Diorama -->
  <!-- Stepped pixel platform plinth -->
  <rect x="692" y="204" width="166" height="8" fill="${t.raised}" stroke="${t.ruleStrong}" stroke-width="1" shape-rendering="crispEdges"/>
  <rect x="708" y="212" width="134" height="6" fill="${t.blueDeep}" shape-rendering="crispEdges"/>

  <!-- Floating Bauhaus avatar sculpture -->
  <g class="diorama-float">
    ${profileMark(703, 62, 1.36, t, { animated: false })}
    <!-- Crisp pixel sparkle accents hugging the sculpture -->
    <rect x="698" y="138" width="6" height="6" fill="${t.sky}" shape-rendering="crispEdges"/>
    <rect x="832" y="96" width="6" height="6" fill="${t.blue}" shape-rendering="crispEdges"/>
  </g>
  ${voxelSvg}

  <!-- Procedural pixel wave bars -->
  <line x1="668" y1="276" x2="884" y2="276" stroke="${t.ruleStrong}" stroke-width="1" shape-rendering="crispEdges"/>
  ${waveBars}
</svg>\n`;
}

function generateFlagships(mode) {
  const t = THEMES[mode];
  const W = 920;
  const H = 342;
  const CARD_W = 452;
  const RX = 468;

  // PLANCK isometric-inspired stacked pixel-module tower (4 crisp layers)
  const layers = [
    { y: 158, w: 292, x: 40, tag: "PHOTON", desc: "18 browser QA gates", fill: t.sky, ledge: t.skyDeep, text: t.onSky, sub: t.onSky, stroke: t.sky },
    { y: 200, w: 320, x: 40, tag: "ELECTRON", desc: "50 anti-slop lint rules", fill: t.blue, ledge: t.blueDeep, text: t.onBlue, sub: t.onBlue, stroke: t.blue },
    { y: 242, w: 348, x: 40, tag: "PROTON", desc: "11 deterministic forges", fill: t.bg, ledge: t.ruleStrong, text: t.ink, sub: t.inkMuted, stroke: t.sky },
    { y: 284, w: 376, x: 40, tag: "QUARK", desc: "50 design modules · O(1) route", fill: t.raised, ledge: t.blue, text: t.ink, sub: t.inkMuted, stroke: t.blue },
  ];
  let towerSvg = "";
  layers.forEach((l, i) => {
    // 3D pixel bottom ledge
    towerSvg += `<rect x="${l.x + 4}" y="${l.y + 30}" width="${l.w}" height="5" fill="${l.ledge}" shape-rendering="crispEdges"/>`;
    // 3D pixel right ledge
    towerSvg += `<rect x="${l.x + l.w}" y="${l.y + 4}" width="4" height="31" fill="${l.ledge}" shape-rendering="crispEdges"/>`;
    // Front face
    towerSvg += `<rect x="${l.x}" y="${l.y}" width="${l.w}" height="30" fill="${l.fill}" stroke="${l.stroke}" stroke-width="1" shape-rendering="crispEdges"/>`;
    // Left connector pixel tick
    towerSvg += `<rect x="24" y="${l.y + 12}" width="10" height="5" fill="${i < 2 ? t.sky : t.blue}" shape-rendering="crispEdges"/>`;
    towerSvg += `<text x="${l.x + 14}" y="${l.y + 19}" class="mono" font-size="10.5" font-weight="700" letter-spacing="1.1" fill="${l.text}">${l.tag}</text>`;
    towerSvg += `<text x="${l.x + l.w - 14}" y="${l.y + 19}" text-anchor="end" class="mono" font-size="10" fill="${l.sub}" fill-opacity="${i < 2 ? 0.92 : 1}">${escapeXml(l.desc)}</text>`;
  });

  // Rising pixel voxel particles beside top layers of Planck tower
  const planckVoxels = `
    <g class="planck-vox">
      <rect x="352" y="156" width="8" height="8" fill="${t.sky}" shape-rendering="crispEdges"/>
      <rect x="366" y="168" width="6" height="6" fill="${t.blue}" shape-rendering="crispEdges"/>
      <rect x="380" y="150" width="6" height="6" fill="${t.sky}" shape-rendering="crispEdges"/>
      <rect x="384" y="196" width="8" height="8" fill="${t.blueDeep}" shape-rendering="crispEdges"/>
      <rect x="404" y="212" width="6" height="6" fill="${t.sky}" shape-rendering="crispEdges"/>
      <rect x="408" y="248" width="8" height="8" fill="${t.blue}" shape-rendering="crispEdges"/>
    </g>`;

  // Vertical pixel rail linking Planck tower ticks
  const rail = `<line x1="28" y1="164" x2="28" y2="304" stroke="${t.ruleStrong}" stroke-width="1.5" stroke-dasharray="3 3"/>`;

  // MANAGETIC miniature pixel app preview (right card, inside x=492..896, y=154..318)
  const wx = RX + 24;
  const wy = 154;
  const ww = 404;
  const wh = 164;

  const days = ["MON", "TUE", "WED", "THU", "FRI"];
  const shifts = [
    { d: 0, x: 0.04, w: 0.44, c: t.blue },
    { d: 1, x: 0.24, w: 0.56, c: t.sky },
    { d: 2, x: 0.1, w: 0.48, c: t.blue },
    { d: 3, x: 0.34, w: 0.6, c: t.blueDeep },
    { d: 4, x: 0.06, w: 0.68, c: t.sky },
  ];
  let shiftRows = "";
  shifts.forEach((s, idx) => {
    const sy = wy + 34 + idx * 14;
    shiftRows += `<text x="${wx + 102}" y="${sy + 8}" class="mono" font-size="7.5" fill="${t.inkMuted}">${days[s.d]}</text>`;
    shiftRows += `<rect x="${wx + 126}" y="${sy}" width="264" height="9" fill="${t.raised}" shape-rendering="crispEdges"/>`;
    shiftRows += `<rect x="${fmt(wx + 126 + s.x * 264)}" y="${sy}" width="${fmt(s.w * 264)}" height="9" fill="${s.c}" shape-rendering="crispEdges"/>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Main projects: Planck and Managetic">
  <style>
    .sans { font-family: ${SANS}; }
    .mono { font-family: ${MONO}; }
    .planck-vox, .chat-dot { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      .planck-vox { animation: rise 5.6s ease-in-out infinite; }
      .chat-dot { animation: blip 3.4s ease-in-out infinite; }
      @keyframes rise {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-3px); }
      }
      @keyframes blip {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.45; }
      }
    }
  </style>

  <!-- LEFT STAGE: PLANCK -->
  ${pixelFrame(0.5, 0.5, CARD_W, H - 1, t, { fill: t.surface, stroke: t.ruleStrong, corner: t.sky, step: 6 })}
  <line x1="24" y1="42" x2="${CARD_W - 24}" y2="42" stroke="${t.rule}" stroke-width="1"/>
  <text x="24" y="28" class="mono" font-size="9.5" font-weight="700" letter-spacing="1.4" fill="${t.sky}">MAIN PROJECT · OPEN SOURCE</text>
  <text x="${CARD_W - 24}" y="28" text-anchor="end" class="mono" font-size="9.5" letter-spacing="0.9" fill="${t.inkMuted}">MCP · NODE</text>

  <!-- Small pixel-cube Planck emblem -->
  <rect x="24" y="61" width="12" height="12" fill="${t.blue}" shape-rendering="crispEdges"/>
  <rect x="30" y="55" width="12" height="12" fill="${t.sky}" shape-rendering="crispEdges"/>
  <rect x="30" y="61" width="6" height="6" fill="${t.blueDeep}" shape-rendering="crispEdges"/>

  <text x="52" y="75" class="sans" font-size="26" font-weight="800" letter-spacing="-0.6" fill="${t.ink}">PLANCK</text>
  <text x="${CARD_W - 24}" y="72" text-anchor="end" class="mono" font-size="10.5" font-weight="600" fill="${t.blue}">web-design-book</text>

  <text x="24" y="106" class="sans" font-size="13" fill="${t.inkMuted}">Frontend design intelligence system for AI agents —</text>
  <text x="24" y="125" class="sans" font-size="13" fill="${t.inkMuted}">craft modules, deterministic forge, and anti-slop linting.</text>

  ${rail}
  ${towerSvg}
  ${planckVoxels}

  <!-- RIGHT STAGE: MANAGETIC -->
  ${pixelFrame(RX, 0.5, CARD_W - 0.5, H - 1, t, { fill: t.surface, stroke: t.ruleStrong, corner: t.blue, step: 6 })}
  <line x1="${RX + 24}" y1="42" x2="${W - 24}" y2="42" stroke="${t.rule}" stroke-width="1"/>
  <text x="${RX + 24}" y="28" class="mono" font-size="9.5" font-weight="700" letter-spacing="1.4" fill="${t.blue}">MAIN PROJECT · SHIPPED APP</text>
  <text x="${W - 24}" y="28" text-anchor="end" class="mono" font-size="9.5" letter-spacing="0.9" fill="${t.inkMuted}">MANAGETIC.APP</text>

  <!-- Mini modular avatar-style icon for Managetic -->
  ${profileMark(RX + 20, 50, 0.3, t, { animated: false })}
  <text x="${RX + 54}" y="75" class="sans" font-size="26" font-weight="800" letter-spacing="-0.6" fill="${t.ink}">MANAGETIC</text>
  <text x="${W - 24}" y="72" text-anchor="end" class="mono" font-size="10.5" font-weight="600" fill="${t.sky}">managetic.app</text>

  <text x="${RX + 24}" y="106" class="sans" font-size="13" fill="${t.inkMuted}">Shifts, time tracking, and team chat in one fast app —</text>
  <text x="${RX + 24}" y="125" class="sans" font-size="13" fill="${t.inkMuted}">built to replace clunky workplace software.</text>

  <!-- Miniature pixel-crafted Managetic app preview -->
  <rect x="${wx + 4}" y="${wy + 4}" width="${ww}" height="${wh}" fill="${t.blueDeep}" fill-opacity="0.35" shape-rendering="crispEdges"/>
  <rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="${t.bg}" stroke="${t.ruleStrong}" stroke-width="1" shape-rendering="crispEdges"/>

  <!-- Top window bar with 3 GaredJr-blue geometric shapes -->
  <rect x="${wx}" y="${wy}" width="${ww}" height="24" fill="${t.raised}" stroke="${t.rule}" stroke-width="1" shape-rendering="crispEdges"/>
  <rect x="${wx + 10}" y="${wy + 8}" width="8" height="8" fill="${t.blue}" shape-rendering="crispEdges"/>
  <circle cx="${wx + 28}" cy="${wy + 12}" r="4" fill="${t.sky}"/>
  <path d="M${wx + 40} ${wy + 8} H${wx + 44} V${wy + 12} A4 4 0 0 1 ${wx + 40} ${wy + 16} H${wx + 36} V${wy + 12} A4 4 0 0 1 ${wx + 40} ${wy + 8} Z" fill="${t.blue}"/>
  <text x="${wx + ww - 10}" y="${wy + 16}" text-anchor="end" class="mono" font-size="8.5" font-weight="600" fill="${t.inkMuted}">WEEK 52 · TEAM</text>

  <!-- Left navigation rail -->
  <line x1="${wx + 90}" y1="${wy + 24}" x2="${wx + 90}" y2="${wy + wh}" stroke="${t.rule}" stroke-width="1"/>
  <rect x="${wx + 8}" y="${wy + 34}" width="74" height="22" fill="${t.blue}" shape-rendering="crispEdges"/>
  <rect x="${wx + 15}" y="${wy + 41}" width="8" height="8" fill="${t.sky}" shape-rendering="crispEdges"/>
  <text x="${wx + 29}" y="${wy + 49}" class="mono" font-size="9" font-weight="700" fill="${t.onBlue}">Shifts</text>

  <rect x="${wx + 15}" y="${wy + 67}" width="8" height="8" fill="${t.ruleStrong}" shape-rendering="crispEdges"/>
  <text x="${wx + 29}" y="${wy + 75}" class="mono" font-size="9" fill="${t.inkMuted}">Hours</text>

  <rect x="${wx + 15}" y="${wy + 93}" width="8" height="8" fill="${t.ruleStrong}" shape-rendering="crispEdges"/>
  <text x="${wx + 29}" y="${wy + 101}" class="mono" font-size="9" fill="${t.inkMuted}">Chat</text>

  <rect x="${wx + 15}" y="${wy + 140}" width="6" height="6" fill="${t.sky}" class="chat-dot" shape-rendering="crispEdges"/>
  <text x="${wx + 26}" y="${wy + 146}" class="mono" font-size="8" fill="${t.inkMuted}">3 online</text>

  <!-- Shift blocks grid -->
  ${shiftRows}

  <!-- Divider + mini team chat strip -->
  <line x1="${wx + 90}" y1="${wy + 108}" x2="${wx + ww}" y2="${wy + 108}" stroke="${t.rule}" stroke-width="1"/>
  <!-- Bubble 1 -->
  <rect x="${wx + 102}" y="${wy + 116}" width="10" height="10" fill="${t.sky}" shape-rendering="crispEdges"/>
  <rect x="${wx + 118}" y="${wy + 115}" width="146" height="13" fill="${t.surface}" stroke="${t.rule}" stroke-width="1" shape-rendering="crispEdges"/>
  <text x="${wx + 125}" y="${wy + 124.5}" class="mono" font-size="7.5" fill="${t.ink}">Swapping Tue shift -> ok!</text>
  <!-- Bubble 2 -->
  <rect x="${wx + 102}" y="${wy + 137}" width="10" height="10" fill="${t.blue}" shape-rendering="crispEdges"/>
  <rect x="${wx + 118}" y="${wy + 136}" width="178" height="13" fill="${t.raised}" stroke="${t.ruleStrong}" stroke-width="1" shape-rendering="crispEdges"/>
  <text x="${wx + 125}" y="${wy + 145.5}" class="mono" font-size="7.5" fill="${t.ink}">Hours approved for Friday.</text>
</svg>\n`;
}

function generateLabStrip(mode) {
  const t = THEMES[mode];
  const W = 920;
  const H = 148;
  const GAP = 16;
  const CW = (W - GAP * 3) / 4; // 218px

  const cards = [
    {
      title: "BLOBDLE",
      tag: "BLOBDLE.COM",
      sub: "Daily luck game",
      corner: t.sky,
      art: (cx) => {
        const d = blobPath(cx, 54, 21, 19, 24);
        return `
          <path d="${d}" fill="${t.sky}" fill-opacity="0.24" stroke="${t.sky}" stroke-width="1.8"/>
          <rect x="${cx - 9}" y="48" width="5" height="5" fill="${t.ink}" shape-rendering="crispEdges"/>
          <rect x="${cx + 4}" y="48" width="5" height="5" fill="${t.ink}" shape-rendering="crispEdges"/>
          <rect x="${cx - 4}" y="58" width="8" height="2" fill="${t.ink}" shape-rendering="crispEdges"/>`;
      },
    },
    {
      title: "VORTEX + ZERO",
      tag: "RUST · TS",
      sub: "Custom lang & IDE",
      corner: t.blue,
      art: (cx) => `
        <rect x="${cx - 38}" y="30" width="76" height="46" fill="${t.bg}" stroke="${t.ruleStrong}" stroke-width="1" shape-rendering="crispEdges"/>
        <text x="${cx}" y="59" text-anchor="middle" class="mono" font-size="16" font-weight="700"><tspan fill="${t.blue}">{</tspan><tspan fill="${t.sky}"> &gt;_ </tspan><tspan fill="${t.blue}">}</tspan></text>`,
    },
    {
      title: "gESP ZERO",
      tag: "ESP32 · OLED",
      sub: "USB-C pocket display",
      corner: t.sky,
      art: (cx) => `
        <rect x="${cx - 34}" y="32" width="62" height="40" fill="${t.raised}" stroke="${t.ruleStrong}" stroke-width="1.2" shape-rendering="crispEdges"/>
        <rect x="${cx - 28}" y="38" width="50" height="28" fill="${t.oledBg}" shape-rendering="crispEdges"/>
        <rect x="${cx - 23}" y="45" width="40" height="4" fill="${t.oledBarBg}" shape-rendering="crispEdges"/>
        <rect x="${cx - 23}" y="45" width="26" height="4" fill="${t.sky}" shape-rendering="crispEdges"/>
        <rect x="${cx - 23}" y="54" width="40" height="4" fill="${t.oledBarBg}" shape-rendering="crispEdges"/>
        <rect x="${cx - 23}" y="54" width="32" height="4" fill="${t.blue}" shape-rendering="crispEdges"/>
        <rect x="${cx + 28}" y="46" width="6" height="12" fill="${t.blue}" shape-rendering="crispEdges"/>`,
    },
    {
      title: "PROCEDURAL LAB",
      tag: "PERLIN · KEYS",
      sub: "Math & web toys",
      corner: t.blue,
      art: (cx) => {
        const hs = [14, 24, 34, 22, 38, 28, 18, 12];
        let bars = "";
        hs.forEach((h, i) => {
          const bx = cx - 39 + i * 10;
          bars += `<rect x="${bx}" y="${74 - h}" width="7" height="${h}" fill="${i % 2 === 0 ? t.blue : t.sky}" shape-rendering="crispEdges"/>`;
        });
        return bars + `<line x1="${cx - 42}" y1="74" x2="${cx + 42}" y2="74" stroke="${t.ruleStrong}" stroke-width="1" shape-rendering="crispEdges"/>`;
      },
    },
  ];

  let out = "";
  cards.forEach((c, idx) => {
    const x0 = idx * (CW + GAP);
    const cx = x0 + CW / 2;
    out += `
    ${pixelFrame(x0 + 0.5, 0.5, CW - 1, H - 1, t, { fill: t.surface, stroke: t.rule, corner: c.corner, step: 4 })}
    <text x="${x0 + 14}" y="20" class="mono" font-size="8.5" font-weight="600" letter-spacing="1.1" fill="${c.corner}">${escapeXml(c.tag)}</text>
    ${c.art(cx)}
    <line x1="${x0 + 14}" y1="92" x2="${x0 + CW - 14}" y2="92" stroke="${t.rule}" stroke-width="1"/>
    <text x="${x0 + 14}" y="114" class="sans" font-size="14" font-weight="700" fill="${t.ink}">${escapeXml(c.title)}</text>
    <text x="${x0 + 14}" y="132" class="sans" font-size="11.5" fill="${t.inkMuted}">${escapeXml(c.sub)}</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Side quests: Blobdle, Vortex and Zero, gESP Zero, Procedural Lab">
  <style>
    .sans { font-family: ${SANS}; }
    .mono { font-family: ${MONO}; }
  </style>
  ${out}
</svg>\n`;
}

function generateFooter(mode) {
  const t = THEMES[mode];
  const W = 920;
  const H = 68;

  // 9 alternating pixel tiles in the middle
  const tileColors = [t.blueDeep, t.blue, t.sky, t.blue, t.raised, t.sky, t.blue, t.sky, t.blueDeep];
  let tiles = "";
  tileColors.forEach((col, i) => {
    const tx = 414 + i * 10;
    const ty = i % 2 === 0 ? 30 : 34;
    tiles += `<rect x="${tx}" y="${ty}" width="6" height="6" fill="${col}" shape-rendering="crispEdges"/>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="GaredJr footer">
  <style>
    .mono { font-family: ${MONO}; }
  </style>
  ${pixelFrame(0.5, 0.5, W - 1, H - 1, t, { fill: t.surface, stroke: t.rule, corner: t.blue, step: 4 })}
  ${profileMark(20, 20, 0.28, t, { animated: false })}
  <text x="54" y="39" class="mono" font-size="12" font-weight="700" letter-spacing="1.6" fill="${t.ink}">GAREDJR</text>
  ${tiles}
  <text x="${W - 24}" y="38" text-anchor="end" class="mono" font-size="10.5" letter-spacing="0.8" fill="${t.inkMuted}">HOYEM.DEV · DISCORD: GARDJR · GITHUB</text>
</svg>\n`;
}

const generators = {
  hero: generateHero,
  flagships: generateFlagships,
  "lab-strip": generateLabStrip,
  footer: generateFooter,
};

const written = [];
for (const [name, fn] of Object.entries(generators)) {
  for (const mode of ["dark", "light"]) {
    const file = `${name}-${mode}.svg`;
    const outPath = join(OUT_DIR, file);
    const svg = fn(mode);
    if (svg.includes("<script") || svg.includes("@import")) {
      throw new Error(`Forbidden construct detected in ${file}`);
    }
    writeFileSync(outPath, svg, "utf8");
    written.push(`${file} (${svg.length} B)`);
  }
}

console.log(`Generated ${written.length} SVGs:\n  ${written.join("\n  ")}`);
