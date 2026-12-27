// Motion of the site. Everything can be read and used without it.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, rtl = document.dir === 'rtl', way = rtl ? -1 : 1, small = matchMedia('(max-width: 900px)').matches;
const html = document.documentElement, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
let salt = 11; const rnd = () => (salt = (salt * 16807) % 2147483647) / 2147483647;

// Things arrive once, when they come into view.
const arrive = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); arrive.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('.words, .rise, .pyramid, .after, .from-start, .from-end').forEach((e) => arrive.observe(e));

/** Runs [draw] for every frame, only while [el] can be seen. */
function whileSeen(el, draw) {
  let on = false, last = 0;
  const step = (now) => { if (!on) return; draw(Math.min(.05, (now - last) / 1000 || 0), now / 1000); last = now; requestAnimationFrame(step); };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(step); } }).observe(el);
}
/** A canvas as sharp as the screen, at most [most] times. */
function sharp(c, most = 2) { const d = Math.min(most, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, x = c.getContext('2d'); c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); return { x, w, h, d }; }
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let wide = innerWidth; const onWidth = []; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; onWidth.forEach((f) => f()); } });

// Stars: two thousand points in a ball around the eye, turning slowly in front of everything. Drawn by the
// graphics chip: a flat canvas of this size left black marks on an iPhone. Without WebGL there are no stars.
{ const c = $('#stars'), gl = c.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (gl) { const N = 2000, P = new Float32Array(N * 3); for (let i = 0; i < N * 3; i += 3) { const z = rnd() * 2 - 1, a = rnd() * TAU, q = Math.sqrt(1 - z * z), r = 1.2 * Math.cbrt(rnd()); P[i] = Math.cos(a) * q * r; P[i + 1] = Math.sin(a) * q * r; P[i + 2] = z * r; }
    const part = (type, code) => { const o = gl.createShader(type); gl.shaderSource(o, code); gl.compileShader(o); return o; }; let turn, size;
    const start = () => { const g = gl.createProgram();
      gl.attachShader(g, part(gl.VERTEX_SHADER, 'attribute vec3 p;uniform vec2 t;uniform vec2 s;varying float a;void main(){float c=cos(t.y),d=sin(t.y);vec3 q=vec3(p.x*c+p.z*d,p.y,p.z*c-p.x*d);c=cos(t.x);d=sin(t.x);q=vec3(q.x,q.y*c-q.z*d,q.y*d+q.z*c);q=vec3((q.x-q.y)*.70710678,(q.x+q.y)*.70710678,q.z);float e=1.-q.z;gl_Position=vec4(q.x*1.3032/s.x,q.y*1.3032,e-.2,e);float z=.001*s.y/max(e,.1);gl_PointSize=max(z,1.6);a=clamp(z/1.6,.2,1.);}'));
      gl.attachShader(g, part(gl.FRAGMENT_SHADER, 'precision mediump float;varying float a;void main(){float d=length(gl_PointCoord-.5);float k=a*(1.-smoothstep(.32,.5,d));gl_FragColor=vec4(k);}'));
      gl.bindAttribLocation(g, 0, 'p'); gl.linkProgram(g); gl.useProgram(g); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); turn = gl.getUniformLocation(g, 't'); size = gl.getUniformLocation(g, 's'); };
    let time = 0; const fit = () => { const d = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } gl.viewport(0, 0, w, h); gl.uniform2f(size, w / h, h); }, draw = () => { gl.uniform2f(turn, -time / 40, -time / 60); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N); };
    start(); fit(); draw(); addEventListener('resize', () => { fit(); draw(); }); let lost = false; c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); c.addEventListener('webglcontextrestored', () => { lost = false; start(); fit(); draw(); });
    if (!calm) { let last = performance.now(); const step = (n) => { time += Math.min(.05, (n - last) / 1000); last = n; if (!lost) draw(); requestAnimationFrame(step); }; requestAnimationFrame(step); } } }

// The two moving backgrounds play only while they can be seen.
$$('video.scene').forEach((v) => { if (calm) { v.preload = 'metadata'; return; } new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { rootMargin: '300px 0px' }).observe(v); });

// Bar, menu and the round buttons
const page = $('.sheet'), leave = (d) => { if (d.open) d.close(); };
$('.menu').onclick = () => page.showModal(); $$('dialog').forEach((d) => { d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) leave(d); }); }); $$('nav a, .langs a', page).forEach((a) => a.addEventListener('click', () => leave(page))); matchMedia('(min-width: 901px)').addEventListener('change', () => leave(page));
{ const g = $('.grab', page); let y = null, by = 0; g.addEventListener('pointerdown', (e) => { y = e.clientY; by = 0; g.setPointerCapture(e.pointerId); page.style.transition = 'none'; }); g.addEventListener('pointermove', (e) => { if (y === null) return; by = Math.max(0, e.clientY - y); page.style.transform = `translateY(${by}px)`; }); for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, () => { if (y === null) return; y = null; page.style.transition = page.style.transform = ''; if (by > 80) leave(page); }); }
const fan = $('.fan'), fanBtn = $('button', fan), openFan = (v) => { fan.classList.toggle('on', v); fanBtn.setAttribute('aria-expanded', v); }; fanBtn.onclick = () => openFan(!fan.classList.contains('on'));
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (fan.classList.contains('on')) { openFan(false); fanBtn.focus(); } });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.fan')) openFan(false); });
$('.up').addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });

// Projects: the page holds still while the row passes. Each card turns 0.0453 degrees for every
// pixel it is from the middle, up to 40, and comes nearer as it turns.
const hold = $('.hold'), stick = $('.stick'), row = hold && $('.row', hold), cards = row ? [...row.children] : []; let travel = 0, flat = false, mids = [], start = 0;
function measureRow() {
  if (!hold) return; flat = calm; html.classList.toggle('flat', flat); if (flat) return;
  const W = html.clientWidth, side = Math.max(20, (W - 1160) / 2), step = cards[0].offsetWidth + parseFloat(getComputedStyle(row).columnGap); row.style.paddingInlineStart = side + 'px';
  mids = cards.map((c, i) => side + i * step + cards[0].offsetWidth / 2); travel = Math.max(0, side * 2 + cards.length * step - parseFloat(getComputedStyle(row).columnGap) - W); hold.style.setProperty('--travel', travel + 'px'); start = hold.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stick).top);
}
function turnRow() { const s = clamp(scrollY - start, 0, travel), mid = html.clientWidth / 2; row.style.transform = `translate3d(${-s * way}px,0,0)`; cards.forEach((c, i) => { const a = clamp((mids[i] - s - mid) * .04528, -40, 40), z = Math.min(200, Math.abs(a) * 6.875 - 60); c.style.transform = `perspective(1100px) translateZ(${z.toFixed(1)}px) rotateY(${(-a * way).toFixed(2)}deg)`; }); }
row?.addEventListener('focusin', (e) => { const i = cards.findIndex((c) => c.contains(e.target)); if (flat || i < 0 || !e.target.matches(':focus-visible')) return; scrollTo({ top: start + clamp(mids[i] - html.clientWidth / 2, 0, travel) }); });

const stack = $$('.stack > li'); let waiting = false;
function onScroll() { waiting = false; html.classList.toggle('scrolled', scrollY > 24); html.classList.toggle('deep', scrollY > 800); if (hold && !flat) turnRow(); if (!calm) stack.forEach((li, i) => { const nx = stack[i + 1]; if (!nx) return; const h = li.firstElementChild.offsetHeight, top = parseFloat(getComputedStyle(li).top) || 0; li.style.setProperty('--under', clamp((top + h - nx.getBoundingClientRect().top) / h, 0, 1).toFixed(3)); }); }
addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(onScroll); } }, { passive: true });
const settle = () => { measureRow(); onScroll(); }; addEventListener('resize', settle); settle(); document.fonts?.ready.then(settle); addEventListener('load', settle);

// They pass by at 38 px a second on a curve, and follow a finger.
const pass = $('.pass'); html.classList.toggle('by-hand', small);
if (pass && small) {
  // On a phone they are turned by hand: a swipe, the arrows, and dots that say where you are.
  const all = $$('li', pass), dots = $$('.turn i'), now = () => { const m = pass.getBoundingClientRect(), c = m.left + m.width / 2; return all.reduce((a, l, i) => { const r = l.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - c); return d < a[1] ? [i, d] : a; }, [0, 1e9])[0]; };
  const mark = (n) => [all, dots].forEach((set) => set.forEach((x, i) => x.classList.toggle('on', i === n)));
  const to = (i) => { const l = all[(i + all.length) % all.length].getBoundingClientRect(), m = pass.getBoundingClientRect(); pass.scrollBy({ left: l.left + l.width / 2 - m.left - m.width / 2, behavior: calm ? 'auto' : 'smooth' }); };
  $$('[data-turn]').forEach((b) => (b.onclick = () => to(now() + +b.dataset.turn))); let busy = false; pass.addEventListener('scroll', () => { if (busy) return; busy = true; requestAnimationFrame(() => { busy = false; mark(now()); }); }, { passive: true }); mark(now());
} else if (pass && !calm) {
  const ul = $('ul', pass), own = [...ul.children]; let loop = 0, x = 0, v = 38, from = null, moved = 0, over = false;
  const fill = () => { while (ul.children.length > own.length) ul.lastChild.remove(); loop = own.reduce((a, l) => a + l.offsetWidth + 24, 0); const sets = Math.ceil((innerWidth + loop) / loop) + 1; for (let s = 1; s < sets; s++) own.forEach((l) => { const d = l.cloneNode(true); d.setAttribute('aria-hidden', 'true'); $$('a', d).forEach((a) => (a.tabIndex = -1)); ul.append(d); }); }; fill(); onWidth.push(fill);
  pass.addEventListener('pointerenter', (e) => (over = e.pointerType === 'mouse')); pass.addEventListener('pointerleave', () => (over = false)); pass.addEventListener('pointerdown', (e) => { from = e.clientX; moved = 0; });
  addEventListener('pointermove', (e) => { if (from === null) return; const d = e.clientX - from; x -= d; moved += Math.abs(d); v = clamp(-d * 60, -1600, 1600); from = e.clientX; }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => (from = null)); pass.addEventListener('click', (e) => { if (moved > 8) e.preventDefault(); }, true);
  whileSeen(pass, (dt) => { const rest = over || pass.matches(':focus-within') ? 0 : 38; if (from === null) { x += v * dt; v += (rest - v) * Math.min(1, dt * 3); } x = ((x % loop) + loop) % loop; ul.style.transform = `translate3d(${-x}px,0,0)`; const mid = innerWidth / 2, w = own[0].offsetWidth; [...ul.children].forEach((l, i) => { const o = (i * (w + 24) + w / 2 - x - mid) / mid; if (Math.abs(o) > 1.6) { l.style.opacity = 0; return; } const a = clamp(o, -1.3, 1.3), m = Math.abs(a); l.style.transform = `perspective(1100px) translateZ(${(120 * m - (1 - Math.min(1, m)) * 40).toFixed(1)}px) rotateY(${(-28 * a).toFixed(2)}deg)`; l.style.opacity = clamp(1 - (m - .55) * 1.3, 0, 1); }); });
} else if (pass) { pass.style.overflowX = 'auto'; }

// The name, made of dots that gather, from blue to violet, drift a little and step aside for the mouse.
const name = $('[data-name]');
if (name) { let dots = [], b, born = 0, now = 0, mx = 0, my = 0, tx = 0, ty = 0, near = false; const A = [6, 143, 255], B = [87, 0, 174];
  const make = () => { b = sharp(name); const [off, o] = sheet(b.w | 0, b.h | 0); let size = clamp(innerWidth * .12, 48, 128); const font = () => (o.font = `700 ${size}px ${getComputedStyle(document.body).fontFamily}`); font(); size *= Math.min(1, b.w * .92 / o.measureText(name.dataset.name).width); font(); o.textAlign = 'center'; o.textBaseline = 'middle'; o.direction = document.dir || 'ltr'; o.fillText(name.dataset.name, b.w / 2, b.h / 2); const px = o.getImageData(0, 0, off.width, off.height).data, all = [];
    for (let y = 0; y < off.height; y += 4) for (let x = 0; x < off.width; x += 4) { const a = px[(y * off.width + x) * 4 + 3]; if (a > 40) all.push([x, y, a / 255]); } const each = Math.max(1, Math.ceil(all.length / clamp(b.w * b.h / 90, 900, 5200)));
    dots = all.filter((_, i) => i % each === 0).map(([x, y, a], i) => { const n = (9301 * i + 49297) % 233280 / 233280, q = .45 + (233 * i + 97) % 1000 / 1000 * .9, m = clamp(x / b.w + (n - .5) * .35, 0, 1), c = A.map((v, j) => Math.round(v + (B[j] - v) * m)), d = 180 * (.35 + .75 * q), sx = x + Math.cos(n * TAU) * d + (n - .5) * 81, sy = y + Math.sin(n * TAU) * d + (q - .9) * 81; return { x, y, sx, sy, X: calm ? x : sx, Y: calm ? y : sy, r: Math.max(.6, 2 * (.75 + .45 * a)), c: `rgb(${c})`, n, q, late: n * .42 }; }); };
  const draw = (dt) => { born += dt; now += dt; tx += (mx - tx) * .18; ty += (my - ty) * .18; b.x.clearRect(0, 0, b.w, b.h);
    for (const p of dots) { const l = calm ? 1 : clamp((born - p.late) / 1.6, 0, 1), e = 1 - (1 - l) ** 3; let x = p.sx + (p.x - p.sx) * e, y = p.sy + (p.y - p.sy) * e; if (l === 1 && !calm) { x += Math.sin(.9 * now + 10 * p.n) * .7 * p.q; y += Math.cos(.75 * now + 10 * p.q) * .7 * p.q; } if (near && !calm) { const dx = x - tx, dy = y - ty, r = Math.hypot(dx, dy); if (r > 0 && r < 120) { const f = (1 - r / 120) ** 2 * 40; x += dx / r * f; y += dy / r * f; } } p.X += (x - p.X) * (calm ? 1 : .22); p.Y += (y - p.Y) * (calm ? 1 : .22); b.x.globalAlpha = .35 + .65 * l; b.x.fillStyle = p.c; if (p.r <= 2.1) b.x.fillRect(p.X - p.r / 2, p.Y - p.r / 2, p.r, p.r); else { b.x.beginPath(); b.x.arc(p.X, p.Y, p.r / 2, 0, TAU); b.x.fill(); } } };
  document.fonts.ready.then(() => { make(); if (calm) return draw(9); whileSeen(name, draw); }); name.addEventListener('pointermove', (e) => { const r = name.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (!near) { tx = mx; ty = my; } near = true; }); name.addEventListener('pointerleave', () => (near = false)); onWidth.push(() => { make(); if (calm) draw(9); }); }

// Message: written here, sent from the visitor's own WhatsApp or email.
const form = $('form');
if (form) { const words = () => { const f = new FormData(form), text = f.get('text').trim(), who = f.get('name').trim(), mail = f.get('email').trim(), err = $('#err'); err.hidden = !!text; err.textContent = text ? '' : form.dataset.empty; form.elements.text.parentElement.classList.toggle('bad', !text); if (!text) { form.elements.text.focus(); return null; } return [who && form.dataset.hello.replace('{name}', who), text, mail && form.dataset.reply.replace('{mail}', mail)].filter(Boolean).join('\n'); };
  form.addEventListener('submit', (e) => { e.preventDefault(); const all = words(); if (all) open(`https://wa.me/${form.dataset.phone}?text=${encodeURIComponent(all)}`, '_blank', 'noopener'); });
  $('[data-bymail]').addEventListener('click', (e) => { if (!form.elements.text.value.trim()) return; e.preventDefault(); location.href = `mailto:${form.dataset.mail}?body=${encodeURIComponent(words())}`; }); }

// Filters
const chips = $$('[data-show]'); chips.forEach((c) => c.addEventListener('click', () => { const go = () => { chips.forEach((x) => x.setAttribute('aria-pressed', x === c)); $$('[data-kind]').forEach((e) => { e.hidden = !!c.dataset.show && e.dataset.kind !== c.dataset.show; e.classList.add('in'); }); }; document.startViewTransition && !calm ? document.startViewTransition(go) : go(); }));

// A project's pictures
const thumbs = $$('.thumbs button'), box = $('.show'); let at = 0;
const show = (i) => { at = (i + thumbs.length) % thumbs.length; const b = thumbs[at], img = $('img', box), next = new Image(); thumbs.forEach((x) => x.removeAttribute('aria-current')); b.setAttribute('aria-current', 'true'); b.parentElement.scrollTo({ left: b.offsetLeft - b.parentElement.offsetLeft - 60, behavior: calm ? 'auto' : 'smooth' }); next.src = $('img', b).src; box.classList.add('swap'); const put = () => { img.src = next.src; img.alt = b.getAttribute('aria-label'); box.classList.remove('swap'); }; setTimeout(() => next.decode().then(put, put), calm ? 0 : 180); };
thumbs.forEach((b, i) => (b.onclick = () => show(i))); $$('[data-step]').forEach((b) => (b.onclick = () => show(at + +b.dataset.step)));
if (box) { let sx = null; box.addEventListener('pointerdown', (e) => (sx = e.clientX)); box.addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 40) { show(at + (e.clientX < sx ? 1 : -1) * way); box.addEventListener('click', (c) => { c.stopPropagation(); c.preventDefault(); }, { capture: true, once: true }); } sx = null; }); box.style.touchAction = 'pan-y'; }

// A picture, as large as the screen
const view = $('.view'), look = (src, alt) => { const i = $('img', view); i.src = src; i.alt = alt; view.showModal(); };
$('.zoom')?.addEventListener('click', (e) => { const i = $('img', e.currentTarget); look(i.src, i.alt); }); $$('.cert').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); look(a.href, a.getAttribute('aria-label')); }));

// The app running inside the phone: only while it can be seen, until someone stops it. The screens around it open in full.
{ const v = $('video.app'), b = $('.halt'); let stopped = calm, near = false;
  if (v) { const set = () => { b.setAttribute('aria-pressed', stopped); b.classList.toggle('on', stopped); near && !stopped ? v.play().catch(() => {}) : v.pause(); }; b.onclick = () => { stopped = !stopped; set(); }; new IntersectionObserver(([e]) => { near = e.isIntersecting; set(); }, { rootMargin: '200px 0px' }).observe(v); }
  $$('.shot').forEach((x) => (x.onclick = () => look(x.dataset.full, x.getAttribute('aria-label')))); }
