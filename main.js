const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
$('#year').textContent = new Date().getFullYear();

// Nav
const nav = $('#nav'), burger = $('#burger');
const onScroll = () => nav.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();
function setMenu(open) {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
$('#menu').addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

const links = [...document.querySelectorAll('#menu a')];
const spy = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (isIntersecting) links.forEach((a) => a.classList.toggle('active', a.hash === `#${target.id}`));
  }
}, { rootMargin: '-45% 0px -54% 0px' });
document.querySelectorAll('main section').forEach((s) => spy.observe(s));

// Scroll reveals
document.documentElement.classList.add('js');
const reveal = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (isIntersecting) { target.classList.add('in'); reveal.unobserve(target); }
  }
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

// Card spotlight
document.querySelectorAll('.card').forEach((card) => card.addEventListener('pointermove', (e) => {
  const r = card.getBoundingClientRect();
  card.style.setProperty('--x', `${e.clientX - r.left}px`);
  card.style.setProperty('--y', `${e.clientY - r.top}px`);
}));

// Canvas helper: sizes to CSS box, animates only while on screen
function scene(canvas, draw) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, visible = false, frame = 0;
  const paint = (t) => { ctx.clearRect(0, 0, w, h); draw(ctx, w, h, t / 1000); };
  const loop = (t) => { paint(t); frame = requestAnimationFrame(loop); };
  const sync = () => {
    cancelAnimationFrame(frame);
    if (visible && !still && !document.hidden) frame = requestAnimationFrame(loop);
  };
  new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(performance.now());
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
}

const stars = Array.from({ length: 220 }, () => [Math.random(), Math.random(), Math.random() * 1.2 + 0.3, Math.random() * 6.28]);
scene($('#stars'), (ctx, w, h, t) => {
  for (const [x, y, r, p] of stars) {
    ctx.fillStyle = `rgba(200,210,235,${0.22 + 0.2 * Math.sin(t * 0.8 + p)})`;
    ctx.fillRect(x * w, y * h, r, r);
  }
});

// Particle sea: a perspective-projected dot grid displaced by layered sines
scene($('#wave'), (ctx, w, h, t) => {
  const cols = w < 700 ? 90 : 190, rows = 46;
  for (let r = 0; r < rows; r++) {
    const depth = r / (rows - 1);               // 0 far, 1 near
    const scale = 0.55 + depth * 0.85;
    const base = h * (0.22 + depth * depth * 0.72);
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1) - 0.5;
      const swell = Math.sin(u * 11 + t * 0.7 + depth * 3) * 0.55
        + Math.sin(u * 23 - t * 0.5 + depth * 9) * 0.25
        + Math.sin(depth * 13 + t * 0.9 + u * 4) * 0.35;
      const x = w / 2 + u * w * 1.25 * scale;
      if (x < 0 || x > w) continue;
      const crest = Math.max(0, swell);
      ctx.fillStyle = `rgba(${180 + crest * 40},${195 + crest * 25},${235 - crest * 30},${(0.22 + crest * 0.75) * (0.5 + depth * 0.5)})`;
      const size = scale * (1.3 + crest * 1.1);
      ctx.fillRect(x, base - swell * h * 0.13 * scale, size, size);
    }
  }
});

// Dotted globe (decorative: no real locations are marked)
const points = Array.from({ length: 900 }, (_, i) => {
  const y = 1 - (i / 899) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});
scene($('#globe'), (ctx, w, h, t) => {
  const R = Math.min(w, h) * 0.42, cos = Math.cos(t * 0.18), sin = Math.sin(t * 0.18);
  for (const [px, py, pz] of points) {
    const x = px * cos - pz * sin, z = px * sin + pz * cos;
    ctx.fillStyle = `rgba(239,198,72,${0.12 + (z + 1) * 0.38})`;
    const s = 1 + (z + 1) * 0.55;
    ctx.fillRect(w / 2 + x * R, h / 2 + py * R, s, s);
  }
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, R * 1.18, R * 0.36, -0.35, 0, 6.29);
  ctx.stroke();
});
