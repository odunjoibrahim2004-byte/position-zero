import '@fontsource-variable/inter-tight';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '../css/main.css';

import { gsap } from 'gsap';
import Lenis from 'lenis';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { startRain } from './rain.js';
import { xeroLetters, fillXero, MARK_WIDTH } from './xero-mark.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
gsap.ticker.lagSmoothing(0);

function setupSmoothScroll() {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  return lenis;
}
setupSmoothScroll();

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const body = document.body;
const isDesktop = () => window.matchMedia('(min-width: 900px)').matches;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

body.dataset.theme = 'dark';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function scramble(el, finalText, duration = 900) {
  const chars = 'XEROxero01/\\#&';
  const start = performance.now();
  return new Promise((resolve) => {
    const tick = (now) => {
      const k = Math.min(1, (now - start) / duration);
      const shown = Math.floor(finalText.length * k);
      let out = finalText.slice(0, shown);
      for (let i = shown; i < finalText.length; i++) {
        out += finalText[i] === ' ' ? ' ' : chars[(Math.random() * chars.length) | 0];
      }
      el.textContent = out;
      if (k < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function runLoader(scene) {
  const sceneReady = scene.ready;
  const loader = $('#loader');
  const text = $('.loader__text', loader);
  const minTime = wait(reduceMotion ? 200 : 1900);
  await wait(reduceMotion ? 0 : 700);
  await scramble(text, text.dataset.scramble, reduceMotion ? 1 : 900);
  await Promise.all([minTime, Promise.race([sceneReady, wait(5000)])]);
  loader.classList.add('is-done');
  body.classList.remove('is-loading');
  scene.startIntro();
  ScrollTrigger.refresh();
}

function setupMenu() {
  const burger = $('#burger');
  const menu = $('#menu');
  const items = $$('.menu__list li', menu);
  items.forEach((li, i) => { li.style.transitionDelay = `${0.05 + i * 0.03}s`; });
  let closeTimer;

  const focusables = () => $$('a, button', menu).concat(burger);

  function open() {
    clearTimeout(closeTimer);
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.add('is-open'));
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Close menu');
    body.classList.add('menu-open');
    setTimeout(() => $('a', menu)?.focus(), 150);
  }
  function close(returnFocus = true) {
    menu.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
    body.classList.remove('menu-open');
    closeTimer = setTimeout(() => { menu.hidden = true; }, 550);
    if (returnFocus) burger.focus();
  }

  burger.addEventListener('click', () => (menu.classList.contains('is-open') ? close() : open()));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || e.target.closest('a')) close(false);
  });
  document.addEventListener('keydown', (e) => {
    if (!menu.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const f = focusables();
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

function setupCalculator() {
  const value = $('#calc-value');
  const leads = $('#calc-leads');
  const close = $('#calc-close');
  const rand = (n) => 'R' + Math.round(n).toLocaleString('en-US');

  const fill = (input) => {
    const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty('--fill', pct + '%');
  };

  function update() {
    const v = +value.value;
    const l = +leads.value;
    const c = +close.value / 100;
    const customers = l * c;
    const month = v * customers;
    $('#out-value').textContent = v >= 20000 ? 'R20,000+' : rand(v);
    $('#out-leads').textContent = l;
    $('#out-close').textContent = close.value + '%';
    $('#out-month').textContent = rand(month);
    $('#out-year').textContent = rand(month * 12);
    $('#out-cust').textContent = Number.isInteger(customers) ? customers : customers.toFixed(1);
    [value, leads, close].forEach(fill);
  }
  [value, leads, close].forEach((i) => i.addEventListener('input', update));
  update();
}

function setupReveals() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el, i) => {
    el.style.transitionDelay = `${(i % 3) * 0.08}s`;
    io.observe(el);
  });
}

const blurOut = { autoAlpha: 0, y: -16 };
const blurIn = { autoAlpha: 0, y: 16 };
const sharp = { autoAlpha: 1, y: 0 };

function setupStory(scene) {
  const send = (k, v) => scene && scene.set(k, v);

  const intro = $('.demand__state--intro');
  const hero = $('.demand__state--hero');
  const search = $('.demand__state--search');
  const news = $('.news');
  gsap.set([hero, search], blurIn);
  gsap.set(news, sharp);
  gsap.set(search, { yPercent: -50 });

  const demandTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.demand',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.3,
      onUpdate: (st) => send('demand', st.progress)
    }
  });
  demandTl
    .to([intro, news], { ...blurOut, duration: 0.08 }, 0.1)
    .to(hero, { ...sharp, duration: 0.08 }, 0.2)
    .to(hero, { ...blurOut, duration: 0.08 }, 0.47)
    .to(search, { ...sharp, duration: 0.08 }, 0.58)
    .to(search, { ...blurOut, duration: 0.08 }, 0.88)
    .set({}, {}, 1);

  const projects = $$('.project');
  const label = $('.proof__label');
  const dots = $$('.proof__count li');
  gsap.set(projects, blurIn);
  const startAt = 0.14;
  const endAt = 0.92;
  const seg = (endAt - startAt) / projects.length;

  const proofTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.proof',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.3,
      onUpdate: (st) => {
        send('proof', st.progress);
        const idx = Math.min(projects.length - 1, Math.floor(((st.progress - startAt) / (endAt - startAt)) * projects.length));
        dots.forEach((d, i) => d.classList.toggle('is-on', i === idx && st.progress > startAt));
      },
      onLeaveBack: () => send('proof', 0)
    }
  });
  proofTl.fromTo(label, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, 0.04);
  projects.forEach((el, i) => {
    const s = startAt + i * seg;
    proofTl.to(el, { ...sharp, duration: seg * 0.22 }, s);
    proofTl.to(el, { ...blurOut, duration: seg * 0.18 }, s + seg * 0.8);
  });
  proofTl.to(label, { autoAlpha: 0, duration: 0.03 }, endAt);
  proofTl.set({}, {}, 1);

  $$('.stage').forEach((stage) => {
    const inner = $('.stage__inner', stage);
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: 0.3 }
    })
      .fromTo(inner, blurIn, { ...sharp, duration: 0.32 }, 0)
      .to(inner, { ...blurOut, duration: 0.3 }, 0.7);
  });

  const frameLines = $$('.frame__line');
  gsap.set(frameLines, (i) => (i % 2 === 0 ? { scaleX: 0 } : { scaleY: 0 }));
  gsap.timeline({
    scrollTrigger: { trigger: '.stage--cognexa', start: 'top 75%', end: 'top 20%', scrub: 0.3 }
  }).to(frameLines, { scaleX: 1, scaleY: 1, stagger: 0.15, ease: 'none' });

  const lightBg = $('.light-bg');
  const wipe = { p: 0 };
  const edge = document.createElement('div');
  edge.className = 'wipe-edge';
  lightBg.after(edge);
  const paintWipe = () => {
    const x = wipe.p * 170 - 35;
    edge.style.clipPath = wipe.p <= 0 || wipe.p >= 1
      ? 'polygon(0 0, 0 0, 0 0)'
      : `polygon(${x}% 0, ${x + 4}% 0, ${x - 36}% 100%, ${x - 40}% 100%)`;
    lightBg.style.clipPath = wipe.p <= 0
      ? 'polygon(0 0, 0 0, 0 0, 0 0)'
      : `polygon(0 0, ${x}% 0, ${x - 40}% 100%, 0 100%)`;
  };
  paintWipe();
  let wipeTween;
  const setTheme = (t) => {
    if (body.dataset.theme === t) return;
    body.dataset.theme = t;
    $('meta[name="theme-color"]').content = t === 'light' ? '#f4f9fc' : '#000000';
    const toLight = t === 'light';
    wipeTween?.kill();
    if (toLight) applyVisibility(true);
    wipeTween = gsap.to(wipe, {
      p: toLight ? 1 : 0,
      duration: reduceMotion ? 0.01 : 0.75,
      ease: 'power2.inOut',
      onUpdate: paintWipe,
      onComplete: () => applyVisibility()
    });
    if (!toLight) applyVisibility(true);
  };

  let pastImmersive = false;
  const canvas = $('#webgl');
  const rain = $('#rain');
  function applyVisibility(keepWebgl = false) {
    const light = body.dataset.theme === 'light';
    const show = (!light || keepWebgl) && !pastImmersive;
    canvas.style.opacity = show ? 1 : 0;
    rain.style.opacity = pastImmersive ? 0 : 1;
    if (scene) scene.setVisible(show);
  }

  ScrollTrigger.create({
    trigger: '#position-zero',
    start: 'top 55%',
    endTrigger: '#method',
    end: 'bottom 45%',
    onToggle: (st) => setTheme(st.isActive ? 'light' : 'dark')
  });

  ScrollTrigger.create({
    trigger: '#services',
    start: 'top bottom',
    endTrigger: '.stage--cognexa',
    end: 'bottom top',
    onToggle: (st) => send('zone', st.isActive ? 'services' : 'dark'),
    onUpdate: (st) => send('services', st.progress)
  });

  ScrollTrigger.create({
    trigger: '.flow',
    start: 'top 70%',
    onToggle: (st) => {
      pastImmersive = st.isActive;
      body.classList.toggle('past-immersive', st.isActive);
      applyVisibility();
    }
  });

  const links = $$('.chapters a');
  links.forEach((a) => {
    const target = document.getElementById(a.dataset.chapter);
    ScrollTrigger.create({
      trigger: target,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (st) => { if (st.isActive) links.forEach((l) => l.classList.toggle('is-active', l === a)); }
    });
  });

  applyVisibility();
}

function setupDecode() {
  const h = $('#method .title-caps');
  if (!h || reduceMotion) return;
  const final = h.textContent;
  ScrollTrigger.create({
    trigger: h,
    start: 'top 85%',
    once: true,
    onEnter: () => scramble(h, final, 1100)
  });
}

function setupFooterWord() {
  const el = $('.footer-word');
  if (!el) return;
  const cv = document.createElement('canvas');
  el.textContent = '';
  el.appendChild(cv);
  const ctx = cv.getContext('2d');
  const prog = { v: reduceMotion ? 1 : 0 };
  let W = 0, H = 0;

  function draw() {
    if (!W) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const h = H * 0.94;
    const x0 = (W - h * MARK_WIDTH) / 2;
    const y0 = (H - h) / 2;
    const lines = Math.min(1, prog.v / 0.4);
    const fill = Math.max(0, Math.min(1, (prog.v - 0.3) / 0.55));
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.save();
    ctx.setLineDash([5, 9]);
    ctx.globalAlpha = lines * (1 - fill * 0.7);
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, h * 1.05, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i <= 10; i++) {
      const x = x0 + (h * MARK_WIDTH * i) / 10;
      ctx.beginPath();
      ctx.moveTo(x, y0 + h * (1 - lines));
      ctx.lineTo(x, y0 + h);
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i <= 8; i++) {
      const y = y0 + (h * i) / 8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W * lines, y);
      ctx.stroke();
    }
    xeroLetters(x0, y0, h).forEach((p) => {
      ctx.save();
      ctx.globalAlpha = lines;
      ctx.stroke(p);
      ctx.restore();
    });
    if (fill > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W * fill, H);
      ctx.clip();
      ctx.fillStyle = '#fff';
      fillXero(ctx, x0, y0, h);
      ctx.restore();
    }
  }
  function size() {
    W = el.clientWidth;
    H = Math.round(W / (MARK_WIDTH + 0.4));
    cv.style.width = '100%';
    cv.style.height = H + 'px';
    draw();
  }
  size();
  window.addEventListener('resize', size);
  if (!reduceMotion) {
    gsap.to(prog, {
      v: 1,
      ease: 'none',
      onUpdate: draw,
      scrollTrigger: { trigger: el, start: 'top 95%', end: 'bottom bottom', scrub: 0.3 }
    });
  }
}

async function boot() {
  setupMenu();
  setupCalculator();
  setupReveals();
  startRain($('#rain'));

  if (!hasWebGL()) {
    document.documentElement.classList.add('no-webgl');
    $('#loader').classList.add('is-done');
    body.classList.remove('is-loading');
    return;
  }

  await Promise.race([
    Promise.all([
      document.fonts.load('900 100px "Inter Tight Variable"'),
      document.fonts.load('700 100px "Inter Tight Variable"')
    ]),
    wait(2500)
  ]);

  const { createScene } = await import('./scene.js');
  const scene = createScene($('#webgl'));
  setupStory(scene);
  runLoader(scene);
  setupDecode();
  setupFooterWord();
}

boot();
