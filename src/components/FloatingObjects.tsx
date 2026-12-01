import { useEffect, useRef } from 'react';

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
function hex2(a: number): string {
  return Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, '0');
}

// ─── Colour palettes ─────────────────────────────────────────────────────────
const PETAL_COLORS: [string, string][] = [
  ['#F7A8BB', '#BE2A52'],
  ['#F4C2D0', '#D4617A'],
  ['#FADADD', '#BE2A52'],
  ['#E8637F', '#9E1F42'],
  ['#FFB6C1', '#C94070'],
];

const HEART_COLORS: [string, string, string][] = [
  ['#FF8FAB', '#BE2A52', '#6B0F2A'], // vivid pink
  ['#FF4D6D', '#9E1F42', '#560D1F'], // deep red
  ['#FADADD', '#D4617A', '#7A1F3A'], // pale blush
  ['#FF6B8A', '#C94070', '#7A1535'], // coral
  ['#FFB3C6', '#E05070', '#8B1A30'], // soft pink
];

const BALLOON_COLORS: [string, string][] = [
  ['#FFB3C6', '#FF4D6D'], // pink
  ['#FF8FAB', '#BE2A52'], // rose
  ['#FADADD', '#F4C2D0'], // blush
  ['#FF6B8A', '#C94070'], // coral
  ['#FFD6E0', '#FF8FAB'], // pale pink
  ['#E8637F', '#9E1F42'], // deep rose
];

const SNOW_COLORS = ['#FFFFFF', '#A6E5FF', '#64BCE8'];
const GIFT_COLORS = ['#E63946', '#168A56', '#F4A261', '#7B2CBF'];
const FIREWORK_COLORS = ['#FF3B5C', '#FFD166', '#63D471', '#73D2FF'];

type Kind = 'petal' | 'heart' | 'balloon' | 'snowflake' | 'snow' | 'gift' | 'firework';

interface Particle {
  kind: Kind;
  x: number; y: number; z: number;
  // 3-D angles
  rx: number; ry: number; rz: number;
  drx: number; dry: number; drz: number;
  vy: number; vx: number; vz: number;
  wobble: number; wobbleAmp: number;
  size: number;
  colorIdx: number;
  opacity: number;
  age: number;
  life: number;
}

// ─── Path builders ────────────────────────────────────────────────────────────

function petalPath(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const hw = w / 2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.5);
  ctx.bezierCurveTo(-hw * 1.1, h * 0.3, -hw * 0.9, -h * 0.4, 0, -h * 0.5);
  ctx.bezierCurveTo(hw * 0.9, -h * 0.4, hw * 1.1, h * 0.3, 0, h * 0.5);
  ctx.closePath();
}

/**
 * Heart centred at (0,0) using 4 bezier curves.
 * Fits roughly in ±s×±s.  Bottom tip at (0, +s).
 */
function heartPath(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, s);                              // bottom tip ▼
  // left side up
  ctx.bezierCurveTo(-s * 0.1, s * 0.6, -s * 1.15, s * 0.25, -s, -s * 0.1);
  // left lobe arc to centre cleft
  ctx.bezierCurveTo(-s, -s * 0.72, -s * 0.38, -s, 0, -s * 0.5);
  // centre cleft to right lobe arc
  ctx.bezierCurveTo(s * 0.38, -s, s, -s * 0.72, s, -s * 0.1);
  // right side down to tip
  ctx.bezierCurveTo(s * 1.15, s * 0.25, s * 0.1, s * 0.6, 0, s);
  ctx.closePath();
}

/**
 * Balloon body — slightly teardrop oval.
 * Knot is a small rounded triangle at the bottom.
 */
function balloonBodyPath(ctx: CanvasRenderingContext2D, rw: number, rh: number) {
  // Main body: squashed circle, wider at middle, tapering at bottom
  ctx.beginPath();
  ctx.moveTo(0, rh);                       // bottom-centre knot attachment
  ctx.bezierCurveTo(-rw * 0.35, rh * 0.85, -rw, rh * 0.5, -rw, 0);
  ctx.bezierCurveTo(-rw, -rh * 0.75, -rw * 0.5, -rh, 0, -rh);
  ctx.bezierCurveTo(rw * 0.5, -rh, rw, -rh * 0.75, rw, 0);
  ctx.bezierCurveTo(rw, rh * 0.5, rw * 0.35, rh * 0.85, 0, rh);
  ctx.closePath();
}

// ─── Render helpers ───────────────────────────────────────────────────────────

function drawPetal(ctx: CanvasRenderingContext2D, p: Particle, t: number) {
  const perspScale = 0.5 + 0.5 * p.z;
  const scaleX = Math.cos(p.ry) * perspScale;
  const scaleY = Math.cos(p.rx) * perspScale;
  const bright  = 0.75 + 0.25 * Math.cos(p.rx + p.ry);
  const sway    = Math.sin(t * 0.0007 + p.wobble) * p.wobbleAmp;
  const [c0, c1] = PETAL_COLORS[p.colorIdx % PETAL_COLORS.length];
  const pw = p.size, ph = p.size * 1.6;

  ctx.save();
  ctx.translate(p.x + sway, p.y);
  ctx.rotate(p.rz);
  ctx.scale(scaleX, scaleY);

  const grd = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
  grd.addColorStop(0,    c0 + hex2(p.opacity * bright));
  grd.addColorStop(0.55, c1 + hex2(p.opacity * bright * 0.9));
  grd.addColorStop(1,    c0 + hex2(p.opacity * bright * 0.6));
  petalPath(ctx, pw, ph);
  ctx.fillStyle = grd;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, -ph * 0.42);
  ctx.lineTo(0,  ph * 0.42);
  ctx.strokeStyle = c1 + hex2(p.opacity * 0.2);
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, p: Particle, t: number) {
  // Hearts: only gentle rz spin + mild ry tilt — never go fully edge-on
  const clampedRy  = Math.sin(p.ry) * 0.55;   // softer depth tilt
  const perspScale = 0.6 + 0.4 * p.z;
  const scaleX     = (1 - Math.abs(clampedRy) * 0.5) * perspScale;
  const scaleY     = perspScale;
  const sway       = Math.sin(t * 0.0006 + p.wobble) * p.wobbleAmp * 0.7;

  const [c0, c1, c2] = HEART_COLORS[p.colorIdx % HEART_COLORS.length];
  const s = p.size;

  ctx.save();
  ctx.translate(p.x + sway, p.y);
  ctx.rotate(p.rz);
  ctx.scale(scaleX, scaleY);

  // 3-D radial gradient: bright highlight upper-left → mid colour → deep shadow
  const gr = ctx.createRadialGradient(
    -s * 0.25, -s * 0.5, s * 0.05,
     s * 0.1,   s * 0.1, s * 1.4,
  );
  gr.addColorStop(0,    '#FFE0EA' + hex2(p.opacity));        // specular
  gr.addColorStop(0.25, c0        + hex2(p.opacity * 0.98));
  gr.addColorStop(0.65, c1        + hex2(p.opacity * 0.95));
  gr.addColorStop(1,    c2        + hex2(p.opacity * 0.80));

  heartPath(ctx, s);
  ctx.fillStyle = gr;
  ctx.fill();

  // Thin rose outline for crispness
  ctx.strokeStyle = c2 + hex2(p.opacity * 0.35);
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Specular glint — small white oval upper-left
  ctx.save();
  ctx.globalAlpha = p.opacity * 0.45;
  ctx.translate(-s * 0.3, -s * 0.55);
  ctx.scale(1, 0.55);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawBalloon(ctx: CanvasRenderingContext2D, p: Particle, t: number) {
  const perspScale = 0.55 + 0.45 * p.z;
  // Balloons face forward — only gentle rz sway
  const sway = Math.sin(t * 0.00055 + p.wobble) * p.wobbleAmp * 0.5;

  const [c0, c1] = BALLOON_COLORS[p.colorIdx % BALLOON_COLORS.length];
  const rw = p.size;         // half-width
  const rh = p.size * 1.3;  // half-height

  ctx.save();
  ctx.translate(p.x + sway, p.y);
  ctx.scale(perspScale, perspScale);
  ctx.rotate(p.rz * 0.3); // subtle lean

  // ── String ───────────────────────────────────────────────────────────────
  const stringLen = rh * 2.8;
  ctx.beginPath();
  ctx.moveTo(0, rh);
  ctx.quadraticCurveTo(
    rw * 0.5, rh + stringLen * 0.5,
    rw * 0.1, rh + stringLen,
  );
  ctx.strokeStyle = c1 + hex2(p.opacity * 0.55);
  ctx.lineWidth = 1;
  ctx.stroke();

  // ── Balloon body ─────────────────────────────────────────────────────────
  // 3-D radial gradient: bright top-left → mid → dark bottom
  const gr = ctx.createRadialGradient(
    -rw * 0.28, -rh * 0.42, rw * 0.08,
     rw * 0.1,   rh * 0.1,  rw * 1.6,
  );
  gr.addColorStop(0,    '#FFE8EF' + hex2(p.opacity));
  gr.addColorStop(0.3,  c0        + hex2(p.opacity * 0.95));
  gr.addColorStop(0.75, c1        + hex2(p.opacity * 0.9));
  gr.addColorStop(1,    '#5A0A1E' + hex2(p.opacity * 0.65));

  balloonBodyPath(ctx, rw, rh);
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.strokeStyle = c1 + hex2(p.opacity * 0.3);
  ctx.lineWidth = 0.6;
  ctx.stroke();

  // Specular highlight
  ctx.save();
  ctx.globalAlpha = p.opacity * 0.5;
  ctx.translate(-rw * 0.3, -rh * 0.45);
  ctx.scale(1, 1.3);
  ctx.beginPath();
  ctx.arc(0, 0, rw * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();

  // Knot — tiny dark teardrop at bottom
  ctx.beginPath();
  ctx.arc(0, rh + 4, 4, 0, Math.PI * 2);
  ctx.fillStyle = c1 + hex2(p.opacity * 0.9);
  ctx.fill();

  ctx.restore();
}

function drawSnowflake(ctx: CanvasRenderingContext2D, p: Particle, t: number) {
  const sway = Math.sin(t * 0.0005 + p.wobble) * p.wobbleAmp * 0.15;
  const color = SNOW_COLORS[p.colorIdx % SNOW_COLORS.length];
  const scale = 0.65 + 0.35 * p.z;

  ctx.save();
  ctx.translate(p.x + sway, p.y);
  ctx.rotate(p.rz);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color + hex2(p.opacity);
  ctx.lineWidth = Math.max(1, p.size * 0.07);
  ctx.lineCap = 'round';
  ctx.shadowColor = '#B8D9F5';
  ctx.shadowBlur = p.size * 0.3;

  for (let arm = 0; arm < 6; arm += 1) {
    ctx.save();
    ctx.rotate((arm * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -p.size);

    for (const distance of [0.55, 0.8]) {
      const branchLength = p.size * 0.28;
      ctx.moveTo(0, -p.size * distance);
      ctx.lineTo(-branchLength, -p.size * (distance - 0.12));
      ctx.moveTo(0, -p.size * distance);
      ctx.lineTo(branchLength, -p.size * (distance - 0.12));
    }

    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawSnow(ctx: CanvasRenderingContext2D, p: Particle) {
  const color = SNOW_COLORS[p.colorIdx % SNOW_COLORS.length];
  const scale = 0.65 + 0.35 * p.z;

  ctx.save();
  ctx.globalAlpha = p.opacity;
  ctx.fillStyle = color;
  ctx.shadowColor = '#B8D9F5';
  ctx.shadowBlur = p.size * 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGift(ctx: CanvasRenderingContext2D, p: Particle, t: number) {
  const size = p.size;
  const sway = Math.sin(t * 0.0007 + p.wobble) * p.wobbleAmp * 0.12;
  const boxColor = GIFT_COLORS[p.colorIdx % GIFT_COLORS.length];

  ctx.save();
  ctx.translate(p.x + sway, p.y);
  ctx.rotate(p.rz * 0.2);
  ctx.globalAlpha = p.opacity;
  ctx.shadowColor = '#7A1535';
  ctx.shadowBlur = 10;

  ctx.fillStyle = boxColor;
  ctx.fillRect(-size, -size * 0.05, size * 2, size * 1.25);
  ctx.fillRect(-size * 1.12, -size * 0.32, size * 2.24, size * 0.34);

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#FFF1B8';
  ctx.fillRect(-size * 0.11, -size * 0.32, size * 0.22, size * 1.52);
  ctx.fillRect(-size * 1.12, -size * 0.2, size * 2.24, size * 0.12);

  ctx.lineWidth = Math.max(1.5, size * 0.12);
  ctx.strokeStyle = '#FFF1B8';
  ctx.beginPath();
  ctx.ellipse(-size * 0.2, -size * 0.42, size * 0.2, size * 0.12, -0.5, 0, Math.PI * 2);
  ctx.ellipse(size * 0.2, -size * 0.42, size * 0.2, size * 0.12, 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFirework(ctx: CanvasRenderingContext2D, p: Particle) {
  const progress = p.age / p.life;
  const brightness = Math.sin(progress * Math.PI);
  const radius = p.size * (0.3 + progress * 0.7);
  const color = FIREWORK_COLORS[p.colorIdx % FIREWORK_COLORS.length];

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.globalAlpha = p.opacity * brightness;
  ctx.strokeStyle = color;
  ctx.fillStyle = '#FFF7D6';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;

  for (let ray = 0; ray < 12; ray += 1) {
    ctx.save();
    ctx.rotate((ray * Math.PI) / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -radius, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawChristmasTree(ctx: CanvasRenderingContext2D, width: number, height: number, t: number) {
  const treeWidth = Math.min(330, Math.max(190, width * 0.34));
  const treeHeight = Math.min(440, treeWidth * 1.35);
  const centerX = width - treeWidth * 0.6;
  const top = height - treeHeight - 12;
  const base = height - 12;

  ctx.save();
  ctx.globalAlpha = 0.94;
  ctx.shadowColor = '#064E3B';
  ctx.shadowBlur = 22;

  ctx.fillStyle = '#79502F';
  ctx.fillRect(centerX - treeWidth * 0.075, base - treeHeight * 0.12, treeWidth * 0.15, treeHeight * 0.12);

  const tiers = [
    { y: 0, width: 0.38, height: 0.38, color: '#168A56' },
    { y: 0.2, width: 0.62, height: 0.43, color: '#0E754A' },
    { y: 0.43, width: 0.82, height: 0.46, color: '#0B6844' },
    { y: 0.68, width: 1, height: 0.48, color: '#07583D' },
  ];

  for (const tier of tiers) {
    const tierTop = top + treeHeight * tier.y;
    const tierBase = Math.min(base - treeHeight * 0.08, tierTop + treeHeight * tier.height);
    const halfWidth = treeWidth * tier.width * 0.5;

    ctx.beginPath();
    ctx.moveTo(centerX, tierTop);
    ctx.lineTo(centerX - halfWidth, tierBase);
    ctx.quadraticCurveTo(centerX, tierBase + treeHeight * 0.035, centerX + halfWidth, tierBase);
    ctx.closePath();
    ctx.fillStyle = tier.color;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(centerX - halfWidth * 0.75, tierBase - treeHeight * 0.04);
    ctx.quadraticCurveTo(centerX, tierBase + treeHeight * 0.015, centerX + halfWidth * 0.75, tierBase - treeHeight * 0.04);
    ctx.strokeStyle = '#49B675';
    ctx.lineWidth = Math.max(2, treeWidth * 0.012);
    ctx.stroke();
  }

  ctx.shadowBlur = 0;
  const garland = ['#FFD166', '#FF6B6B', '#73D2FF', '#FFF1B8'];
  const ornaments = [
    [0.42, 0.3], [0.58, 0.34], [0.34, 0.49], [0.67, 0.53],
    [0.25, 0.66], [0.48, 0.62], [0.75, 0.7], [0.37, 0.82], [0.62, 0.84],
  ];

  ornaments.forEach(([x, y], index) => {
    const twinkle = 0.7 + 0.3 * Math.sin(t * 0.003 + index);
    const radius = treeWidth * (index % 3 === 0 ? 0.027 : 0.021);
    ctx.beginPath();
    ctx.arc(centerX + (x - 0.5) * treeWidth, top + y * treeHeight, radius, 0, Math.PI * 2);
    ctx.fillStyle = garland[index % garland.length];
    ctx.globalAlpha = 0.65 + twinkle * 0.35;
    ctx.shadowColor = garland[index % garland.length];
    ctx.shadowBlur = 8 * twinkle;
    ctx.fill();
  });

  const starX = centerX;
  const starY = top + treeHeight * 0.015;
  const outerRadius = treeWidth * 0.12;
  const innerRadius = outerRadius * 0.45;
  ctx.globalAlpha = 1;
  ctx.shadowColor = '#FFD166';
  ctx.shadowBlur = 18 + Math.sin(t * 0.004) * 7;
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const angle = -Math.PI / 2 + (point * Math.PI) / 5;
    const radius = point % 2 === 0 ? outerRadius : innerRadius;
    const x = starX + Math.cos(angle) * radius;
    const y = starY + Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#FFE27A';
  ctx.fill();

  const gifts = [
    { x: centerX - treeWidth * 0.3, y: base - treeHeight * 0.09, w: treeWidth * 0.23, color: '#E63946' },
    { x: centerX + treeWidth * 0.08, y: base - treeHeight * 0.1, w: treeWidth * 0.28, color: '#7B2CBF' },
  ];
  gifts.forEach(({ x, y, w, color }) => {
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, treeHeight * 0.09);
    ctx.fillStyle = '#FFF1B8';
    ctx.fillRect(x + w * 0.43, y, w * 0.14, treeHeight * 0.09);
    ctx.fillRect(x, y + treeHeight * 0.035, w, treeHeight * 0.018);
  });

  ctx.restore();
}

function drawNativity(ctx: CanvasRenderingContext2D, width: number, height: number, t: number) {
  const sceneWidth = Math.min(250, Math.max(170, width * 0.3));
  const sceneHeight = sceneWidth * 0.78;
  const left = Math.max(12, width * 0.035);
  const top = height - sceneHeight - 22;
  const centerX = left + sceneWidth * 0.5;
  const mangerY = top + sceneHeight * 0.62;

  ctx.save();
  ctx.globalAlpha = 0.94;

  const glow = ctx.createRadialGradient(
    centerX, top + sceneHeight * 0.52, sceneWidth * 0.04,
    centerX, top + sceneHeight * 0.52, sceneWidth * 0.52,
  );
  glow.addColorStop(0, '#FFF3C4B8');
  glow.addColorStop(1, '#FFF3C400');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(centerX, top + sceneHeight * 0.55, sceneWidth * 0.52, sceneHeight * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  const starX = centerX;
  const starY = top + sceneHeight * 0.13;
  const starRadius = sceneWidth * 0.11;
  const starGlow = ctx.createRadialGradient(starX, starY, 1, starX, starY, starRadius * 2.5);
  starGlow.addColorStop(0, '#FFF5C9E8');
  starGlow.addColorStop(1, '#FFD16600');
  ctx.fillStyle = starGlow;
  ctx.beginPath();
  ctx.arc(starX, starY, starRadius * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(starX, starY);
  ctx.rotate(Math.PI / 8);
  ctx.globalAlpha = 1;
  ctx.shadowColor = '#FFD166';
  ctx.shadowBlur = 20 + Math.sin(t * 0.004) * 8;
  ctx.fillStyle = '#FFE27A';
  ctx.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const angle = (point * Math.PI) / 4;
    const radius = point % 2 === 0 ? starRadius : starRadius * 0.38;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(centerX, top + sceneHeight * 0.37);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = '#F2C14E';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#FFD166';
  ctx.shadowBlur = 12 + Math.sin(t * 0.003) * 4;
  ctx.beginPath();
  ctx.moveTo(0, -sceneWidth * 0.13);
  ctx.lineTo(0, sceneWidth * 0.13);
  ctx.moveTo(-sceneWidth * 0.13, 0);
  ctx.lineTo(sceneWidth * 0.13, 0);
  ctx.stroke();
  ctx.restore();

  ctx.shadowColor = '#8B5E34';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#9B6A3C';
  ctx.beginPath();
  ctx.moveTo(centerX - sceneWidth * 0.36, mangerY);
  ctx.lineTo(centerX + sceneWidth * 0.36, mangerY);
  ctx.lineTo(centerX + sceneWidth * 0.27, top + sceneHeight * 0.9);
  ctx.lineTo(centerX - sceneWidth * 0.27, top + sceneHeight * 0.9);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#D6A45F';
  ctx.lineWidth = sceneWidth * 0.035;
  ctx.beginPath();
  ctx.moveTo(centerX - sceneWidth * 0.31, mangerY + sceneHeight * 0.035);
  ctx.lineTo(centerX + sceneWidth * 0.31, mangerY + sceneHeight * 0.035);
  ctx.stroke();

  ctx.strokeStyle = '#E8C987';
  ctx.lineWidth = 2;
  for (let strand = 0; strand < 5; strand += 1) {
    const x = centerX - sceneWidth * 0.24 + strand * sceneWidth * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, mangerY - sceneHeight * 0.015);
    ctx.lineTo(x + sceneWidth * 0.025, mangerY + sceneHeight * 0.065);
    ctx.stroke();
  }

  const babyY = mangerY - sceneHeight * 0.08;
  const babyX = centerX;
  const babyRadius = sceneWidth * 0.09;
  ctx.fillStyle = '#F2C9A5';
  ctx.beginPath();
  ctx.arc(babyX, babyY, babyRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#684A3A';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(babyX - babyRadius * 0.48, babyY + babyRadius * 0.08);
  ctx.quadraticCurveTo(babyX - babyRadius * 0.28, babyY + babyRadius * 0.26, babyX - babyRadius * 0.08, babyY + babyRadius * 0.08);
  ctx.moveTo(babyX + babyRadius * 0.08, babyY + babyRadius * 0.08);
  ctx.quadraticCurveTo(babyX + babyRadius * 0.28, babyY + babyRadius * 0.26, babyX + babyRadius * 0.48, babyY + babyRadius * 0.08);
  ctx.stroke();

  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath();
  ctx.moveTo(babyX - babyRadius * 0.8, babyY + babyRadius * 0.55);
  ctx.quadraticCurveTo(babyX, babyY + babyRadius * 0.22, babyX + babyRadius * 0.8, babyY + babyRadius * 0.55);
  ctx.lineTo(centerX + sceneWidth * 0.25, mangerY + sceneHeight * 0.015);
  ctx.quadraticCurveTo(centerX, mangerY + sceneHeight * 0.11, centerX - sceneWidth * 0.25, mangerY + sceneHeight * 0.015);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#E7E1D2';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(babyX - babyRadius * 0.55, babyY + babyRadius * 0.75);
  ctx.quadraticCurveTo(babyX, babyY + babyRadius * 0.57, babyX + babyRadius * 0.55, babyY + babyRadius * 0.75);
  ctx.stroke();

  ctx.restore();
}

// ─── Particle factory ─────────────────────────────────────────────────────────

function makeParticle(kind: Kind, W: number, H: number, fromTop = false): Particle {
  const sizes: Record<Kind, [number, number]> = {
    petal:   [14, 38],
    heart:   [22, 42],   // hearts are bigger so they're clearly visible
    balloon: [22, 40],
    snowflake: [12, 24],
    snow: [2, 5],
    gift: [14, 22],
    firework: [28, 48],
  };
  const [sMin, sMax] = sizes[kind];
  const life = rand(100, 160);

  const vy = kind === 'balloon'
    ? rand(-0.6, 0.3)
    : kind === 'firework'
      ? 0
      : kind === 'gift'
        ? rand(0.25, 0.65)
    : kind === 'snowflake'
      ? rand(0.35, 0.9)
      : rand(0.5, 1.5);

  return {
    kind,
    x: rand(0, W),
    y: kind === 'firework'
      ? rand(H * 0.12, H * 0.68)
      : fromTop
        ? rand(-200, -20)
        : kind === 'balloon' ? rand(H * 0.2, H * 1.1) : rand(-H, H),
    z: rand(0, 1),
    rx:  rand(0, Math.PI * 2),
    ry:  rand(0, Math.PI * 2),
    rz:  rand(-Math.PI, Math.PI),
    drx: kind === 'balloon' ? rand(-0.004, 0.004) : rand(-0.013, 0.013),
    dry: rand(-0.016, 0.016),
    drz: kind === 'balloon' ? rand(-0.004, 0.004) : rand(-0.009, 0.009),
    vy,
    vx: kind === 'firework' ? 0 : rand(-0.25, 0.25),
    vz: rand(-0.002, 0.002),
    wobble:    rand(0, Math.PI * 2),
    wobbleAmp: rand(10, 30),
    size: rand(sMin, sMax),
    colorIdx: Math.floor(rand(0, 10)), // ample range
    opacity: ['heart', 'gift', 'firework', 'snowflake'].includes(kind)
      ? rand(0.85, 1)
      : rand(0.65, 0.95),
    age: kind === 'firework' ? rand(0, life) : 0,
    life,
  };
}

// ─── Counts ───────────────────────────────────────────────────────────────────
const COUNTS: Record<Kind, number> = {
  petal:   22,
  heart:   16,
  balloon: 10,
  snowflake: 0,
  snow: 0,
  gift: 0,
  firework: 0,
};

const DECEMBER_COUNTS: Record<Kind, number> = {
  petal: 0,
  heart: 0,
  balloon: 0,
  snowflake: 20,
  snow: 32,
  gift: 8,
  firework: 6,
};

// ─── Component ────────────────────────────────────────────────────────────────

export function FloatingObjects() {
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef       = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width  = canvas.offsetWidth  * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const W = () => canvas.offsetWidth;
    const H = () => canvas.offsetHeight;

    const counts = new Date().getMonth() === 11 ? DECEMBER_COUNTS : COUNTS;
    const isDecember = new Date().getMonth() === 11;
    const all: Particle[] = (Object.keys(counts) as Kind[]).flatMap((kind) =>
      Array.from({ length: counts[kind] }, () => makeParticle(kind, W(), H(), false)),
    );
    // Sort by depth: far objects draw first
    all.sort((a, b) => a.z - b.z);
    particlesRef.current = all;

    let t = 0;
    const tick = () => {
      t += 16;
      const w = W(), h = H();
      ctx.clearRect(0, 0, w, h);
      if (isDecember) {
        drawChristmasTree(ctx, w, h, t);
        drawNativity(ctx, w, h, t);
      }

      particlesRef.current.forEach((p) => {
        p.y  += p.vy;
        p.x  += p.vx;
        p.z   = Math.max(0, Math.min(1, p.z + p.vz));
        p.rx += p.drx;
        p.ry += p.dry;
        p.rz += p.drz;
        if (p.kind === 'firework') p.age += 1;

        // Micro-flutter (only petals/hearts)
        if (p.kind !== 'balloon') {
          p.drx += rand(-0.0004, 0.0004);
          p.dry += rand(-0.0004, 0.0004);
          p.drx  = Math.max(-0.022, Math.min(0.022, p.drx));
          p.dry  = Math.max(-0.028, Math.min(0.028, p.dry));
        }

        // Recycle: balloons recycle at top (they rise), others at bottom
        const offscreen = p.kind === 'balloon'
          ? p.y < -300
          : p.kind === 'firework'
            ? p.age >= p.life
            : p.y > h + 100;
        if (offscreen) {
          Object.assign(
            p,
            makeParticle(p.kind, w, h, p.kind !== 'balloon' && p.kind !== 'firework'),
          );
          if (p.kind === 'balloon') {
            p.y  = h + rand(20, 80); // re-enter from bottom
            p.vy = rand(-0.7, -0.2); // ensure it's rising
          }
        }

        // Draw
        if (p.kind === 'petal')   drawPetal(ctx, p, t);
        if (p.kind === 'heart')   drawHeart(ctx, p, t);
        if (p.kind === 'balloon') drawBalloon(ctx, p, t);
        if (p.kind === 'snowflake') drawSnowflake(ctx, p, t);
        if (p.kind === 'snow') drawSnow(ctx, p);
        if (p.kind === 'gift') drawGift(ctx, p, t);
        if (p.kind === 'firework') drawFirework(ctx, p);
      });

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 w-full h-full pointer-events-none select-none"
    />
  );
}
