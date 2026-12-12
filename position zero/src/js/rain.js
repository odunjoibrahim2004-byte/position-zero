export function startRain(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = 11;
  let cols = [];
  let w = 0;
  let h = 0;

  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.floor(w / (size * 1.05));
    cols = Array.from({ length: count }, () => ({
      y: Math.random() * h,
      speed: 0.6 + Math.random() * 1.4,
      len: 6 + Math.floor(Math.random() * 14),
      orange: Math.random() < 0.18,
      on: Math.random() > 0.25
    }));
  }
  resize();
  window.addEventListener('resize', resize);

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || canvas.style.opacity === '0') return;
    if (now - last < 66) return;
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.font = `500 ${size}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    const light = document.body.dataset.theme === 'light';
    cols.forEach((c, i) => {
      if (!c.on) return;
      const x = i * size * 1.05 + size / 2;
      for (let k = 0; k < c.len; k++) {
        const y = c.y - k * size * 1.1;
        if (y < 0 || y > h) continue;
        const fade = (1 - k / c.len) * Math.min(1, y / 40);
        const base = c.orange && k % 3 === 0 ? '255,106,31' : light ? '30,140,170' : '80,215,240';
        ctx.fillStyle = `rgba(${base},${(k === 0 ? 1 : 0.75) * fade})`;
        ctx.fillText(Math.random() > 0.5 ? '1' : '0', x, y);
      }
      if (!reduce) c.y += c.speed * size * 0.35;
      if (c.y - c.len * size > h) {
        c.y = -Math.random() * 60;
        c.on = Math.random() > 0.25;
        c.orange = Math.random() < 0.18;
      }
    });
  }
  requestAnimationFrame(frame);
}
