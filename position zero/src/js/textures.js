import { CanvasTexture, SRGBColorSpace, TextureLoader, LinearFilter, RepeatWrapping } from 'three';
import { fillXero, MARK_WIDTH } from './xero-mark.js';

const FONT = '"Inter Tight Variable", "Inter Tight", system-ui, sans-serif';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, { repeat = false } = {}) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export function xeroTexture() {
  const [c, ctx] = canvas(2048, 640);
  ctx.fillStyle = '#fff';
  const h = 440;
  fillXero(ctx, (2048 - h * MARK_WIDTH) / 2, 100, h);
  return toTexture(c);
}

export function browserTexture(img) {
  const [c, ctx] = canvas(1024, 640);
  ctx.fillStyle = '#0b1016';
  ctx.fillRect(0, 0, 1024, 640);
  ctx.fillStyle = '#141c26';
  ctx.fillRect(0, 0, 1024, 56);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(32 + i * 26, 28, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#0b1016';
  ctx.fillRect(150, 14, 560, 28);
  ctx.fillStyle = '#8fa3b5';
  ctx.font = `500 16px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('austekengineering.co.za', 168, 29);
  if (img && img.width) {
    const ar = img.width / img.height;
    const bw = 1024, bh = 584;
    let sw = img.width, sh = img.height;
    if (ar > bw / bh) sw = sh * (bw / bh); else sh = sw / (bw / bh);
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 56, bw, bh);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 584, 1024, 56);
  ctx.fillStyle = '#fff';
  ctx.font = `600 18px ${FONT}`;
  ctx.letterSpacing = '4px';
  ctx.fillText('HAND-BUILT', 32, 612);
  return toTexture(c);
}

export function searchTexture() {
  const [c, ctx] = canvas(1024, 640);
  ctx.fillStyle = '#0b1016';
  ctx.fillRect(0, 0, 1024, 640);
  ctx.strokeStyle = '#2b3744';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, 40, 944, 76, 38);
  ctx.stroke();
  ctx.fillStyle = '#e8eef4';
  ctx.font = `500 30px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('emergency plumber near me', 90, 79);
  const rows = [
    { t: 'YOUR BUSINESS', s: 'Open now  ·  4.9 rating  ·  Call', hot: true },
    { t: 'Competitor one', s: 'Open now  ·  4.1 rating' },
    { t: 'Competitor two', s: 'Closed  ·  3.8 rating' }
  ];
  rows.forEach((r, i) => {
    const y = 160 + i * 150;
    ctx.fillStyle = r.hot ? 'rgba(255,106,43,0.14)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(40, y, 944, 126);
    if (r.hot) {
      ctx.fillStyle = '#ff6a2b';
      ctx.fillRect(40, y, 6, 126);
    }
    ctx.fillStyle = r.hot ? '#fff' : '#7b8a99';
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(r.t, 72, y + 44);
    ctx.fillStyle = r.hot ? '#ffb28f' : '#5d6b79';
    ctx.font = `400 22px ${FONT}`;
    ctx.fillText(r.s, 72, y + 88);
  });
  return toTexture(c);
}

export function worksTexture() {
  const [c, ctx] = canvas(1024, 1024);
  ctx.clearRect(0, 0, 1024, 1024);
  ctx.textBaseline = 'top';
  const rows = 9;
  const rowH = 1024 / rows;
  for (let r = 0; r < rows; r++) {
    const size = rowH * (0.55 + Math.random() * 0.35);
    ctx.font = `${Math.random() > 0.5 ? 700 : 400} ${size}px ${FONT}`;
    let x = -Math.random() * 300;
    while (x < 1024) {
      const a = 0.18 + Math.random() * 0.6;
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillText('WORKS', x, r * rowH + (rowH - size) / 2);
      x += ctx.measureText('WORKS ').width;
    }
  }
  return toTexture(c, { repeat: true });
}

export function blockLettersTexture(word = 'COGNEXA') {
  const [c, ctx] = canvas(2048, 512);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 400px ${FONT}`;
  ctx.fillText(word, 1024, 270);
  ctx.globalCompositeOperation = 'destination-out';
  for (let y = 60; y < 512; y += 64) ctx.fillRect(0, y, 2048, 14);
  return toTexture(c);
}

export function glowTexture() {
  const [c, ctx] = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.25)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(c);
}

function fallbackProject(title) {
  const [c, ctx] = canvas(1200, 750);
  const g = ctx.createLinearGradient(0, 0, 1200, 750);
  g.addColorStop(0, '#0d1b2a');
  g.addColorStop(1, '#1b3a5a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1200, 750);
  ctx.fillStyle = '#fff';
  ctx.font = `700 92px ${FONT}`;
  ctx.fillText(title, 70, 380);
  return toTexture(c);
}

const loader = new TextureLoader();

export function loadProject(url, title) {
  return new Promise((resolve) => {
    loader.load(
      url,
      (t) => {
        t.colorSpace = SRGBColorSpace;
        t.minFilter = LinearFilter;
        t.generateMipmaps = false;
        resolve(t);
      },
      undefined,
      () => resolve(fallbackProject(title))
    );
  });
}
