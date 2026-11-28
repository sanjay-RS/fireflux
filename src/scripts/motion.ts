// FIREFLUX motion. One easing family, slow durations, nothing bounces.
// Tokens mirror the Figma "11 — Motion System" page.
//
// Map of what runs on Home:
//   loader()        black screen → spark → flux line → wordmark → curtain lifts (once per session)
//   heroIntro()     headline characters rise, CTAs fade, "move." keeps breathing
//   heroOrbit()     work tiles travel around the ellipse, speed up with scroll, react to the pointer
//   heroGlow()      soft fire glow follows the pointer
//   wordmark()      oversized FIREFLUX letters rise, then drift with scroll
//   imageReveals()  clip-path wipe + inner scale + parallax
//   velocitySkew()  images lean with scroll speed
//   marquee()       band speed and direction follow the scroll
//   processTrack()  pinned horizontal section with progress line
//   cursor()        custom cursor, grows to "View" on projects
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const EASE = { out: 'power3.out', expo: 'expo.out', expoInOut: 'expo.inOut', inOut: 'power2.inOut' };
const DUR = { micro: 0.3, ui: 0.5, reveal: 0.9, hero: 1.4 };
const STAGGER = { chars: 0.018, lines: 0.08, items: 0.06 };

const html = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const DESKTOP = '(min-width: 62rem)';

let lenis: Lenis | null = null;

/* ---------- Smooth scroll ---------- */
function smoothScroll() {
  lenis = new Lenis({ lerp: 0.09, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  window.addEventListener('ff:menu', (e) => ((e as CustomEvent<boolean>).detail ? lenis?.stop() : lenis?.start()));
}

/* ---------- Loader ---------- */
function loader(): Promise<void> {
  const el = document.querySelector<HTMLElement>('[data-loader]');
  if (!el || !html.classList.contains('is-loading')) return Promise.resolve();
  lenis?.stop();
  return new Promise((resolve) => {
    const spark = el.querySelector('[data-loader-spark]');
    const paths = el.querySelectorAll('.flux-line path');
    const letters = new SplitText(el.querySelectorAll('.logo_fire, .logo_flux'), { type: 'chars' }).chars;
    gsap.set(el.querySelector('[data-loader-logo]'), { autoAlpha: 1 });
    const tl = gsap.timeline({
      onComplete: () => {
        html.classList.remove('is-loading');
        sessionStorage.setItem('ff-loaded', '1');
        lenis?.start();
      },
    });
    tl.from(spark, { scale: 0, duration: 0.5, ease: EASE.expo })
      .fromTo(paths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: EASE.expoInOut, stagger: 0.1 }, 0.15)
      .to(spark, { scale: 0, duration: 0.3, ease: EASE.inOut }, 0.8)
      .from(letters, { yPercent: 110, duration: 0.8, ease: EASE.expo, stagger: 0.035 }, 0.75)
      .add(() => resolve(), 1.7) // hero starts just before the curtain lifts
      .to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: EASE.expoInOut }, 1.75);
  });
}

/* ---------- Hero ---------- */
function heroIntro() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  // words + chars: words stay unbreakable so lines never wrap mid-word
  const split = new SplitText(hero.querySelectorAll('.hero_title .line-mask > span'), { type: 'words,chars' });
  const accent = split.chars.filter((c) => c.closest('.text-color-accent'));
  const tl = gsap.timeline({ defaults: { ease: EASE.expo } });
  tl.from(split.chars, { yPercent: 115, rotate: 6, duration: 1.1, stagger: STAGGER.chars }, 0.1)
    .from('[data-hero-fade]', { opacity: 0, y: 20, duration: DUR.reveal, stagger: STAGGER.lines }, 0.7)
    // "move." never fully rests: a slow wave runs through its letters
    .add(() => {
      gsap.to(accent, { yPercent: -7, duration: 1.4, ease: 'sine.inOut', stagger: { each: 0.09, repeat: -1, yoyo: true } });
    }, 1.6);

  // Scroll out: copy recedes while the orbit opens up
  gsap.to('[data-hero-copy]', {
    scale: 0.92,
    opacity: 0.15,
    yPercent: -8,
    ease: 'none',
    scrollTrigger: { trigger: '.hero_stage', start: 'top top', end: 'bottom 35%', scrub: 1 },
  });
}

function heroOrbit() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const ring = hero?.querySelector<SVGElement>('.hero_orbit');
  if (!hero || !ring) return;
  const tiles = gsap.utils.toArray<HTMLElement>('[data-hero-tile]');
  const n = tiles.length;

  // The light travels around the ring
  gsap.fromTo(
    '#hero-orbit-gradient',
    { attr: { gradientTransform: 'rotate(0 0.5 0.5)' } },
    { attr: { gradientTransform: 'rotate(360 0.5 0.5)' }, duration: 18, ease: 'none', repeat: -1 },
  );
  gsap.from(ring, { opacity: 0, scale: 0.9, duration: 2, ease: EASE.expo });

  const mm = gsap.matchMedia();
  mm.add(DESKTOP, () => {
    hero.classList.add('is-orbit-live');
    // angle: constant travel · offset: intro spin · radius: intro expand · spread: scroll · px/py: pointer
    const s = { angle: 0, offset: -150, radius: 0, spread: 1, px: 0, py: 0, hover: 1 };
    let rx = 0;
    let ry = 0;
    let boost = 1;
    let boostTarget = 1;
    const BASE_SPEED = 5; // degrees per second

    const measure = () => {
      rx = ring.clientWidth / 2;
      ry = ring.clientHeight / 2;
    };
    measure();
    window.addEventListener('resize', measure);

    const render = () => {
      const r = s.radius * s.spread;
      const appear = Math.min(1, s.radius * 1.6);
      tiles.forEach((tile, i) => {
        const a = ((s.angle + s.offset + (360 / n) * i - 90) * Math.PI) / 180;
        const cx = Math.cos(a);
        const sy = Math.sin(a);
        const depth = (sy + 1) / 2; // 0 = back (top of the ellipse), 1 = front (bottom)
        gsap.set(tile, {
          x: cx * rx * r + s.px * (0.4 + depth) * 22,
          y: sy * ry * r + s.py * (0.4 + depth) * 14,
          scale: (0.72 + 0.42 * depth) * appear,
          opacity: (0.45 + 0.55 * depth) * appear,
          zIndex: depth > 0.5 ? 3 : 1,
        });
      });
    };

    const tick = (_time: number, delta: number) => {
      boostTarget += (1 - boostTarget) * 0.04;
      boost += (boostTarget - boost) * 0.08;
      s.angle += BASE_SPEED * boost * s.hover * (delta / 1000);
      render();
    };
    gsap.ticker.add(tick);

    // Intro: tiles spin out from the centre
    gsap.to(s, { radius: 1, offset: 0, duration: 2.4, ease: EASE.expo, delay: 0.15 });

    // Scroll: faster travel + the ring opens
    const st = ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: 'bottom top',
      onUpdate: (self) => {
        boostTarget = 1 + Math.min(Math.abs(self.getVelocity()) / 350, 9);
      },
    });
    const spread = gsap.to(s, {
      spread: 1.45,
      ease: 'none',
      scrollTrigger: { trigger: '.hero_stage', start: 'top top', end: 'bottom top', scrub: 1 },
    });

    // Pointer: parallax by depth, slow down when a tile is hovered
    const pxTo = gsap.quickTo(s, 'px', { duration: 0.8, ease: EASE.out });
    const pyTo = gsap.quickTo(s, 'py', { duration: 0.8, ease: EASE.out });
    const onMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect();
      pxTo(((e.clientX - r.left) / r.width - 0.5) * -2);
      pyTo(((e.clientY - r.top) / r.height - 0.5) * -2);
    };
    const slow = () => gsap.to(s, { hover: 0.12, duration: 0.6, ease: EASE.out });
    const resume = () => gsap.to(s, { hover: 1, duration: 0.9, ease: EASE.out });
    if (finePointer) {
      hero.addEventListener('pointermove', onMove);
      tiles.forEach((t) => {
        t.addEventListener('pointerenter', slow);
        t.addEventListener('pointerleave', resume);
      });
    }

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', measure);
      hero.removeEventListener('pointermove', onMove);
      tiles.forEach((t) => {
        t.removeEventListener('pointerenter', slow);
        t.removeEventListener('pointerleave', resume);
      });
      st.kill();
      spread.scrollTrigger?.kill();
      spread.kill();
      hero.classList.remove('is-orbit-live');
      gsap.set(tiles, { clearProps: 'all' });
    };
  });

  // Tablet / mobile: strip slides in
  mm.add('(max-width: 61.9375rem)', () => {
    gsap.from(tiles, { xPercent: 40, opacity: 0, duration: DUR.reveal, ease: EASE.expo, stagger: STAGGER.items, delay: 0.5 });
  });
}

function heroGlow() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const glow = hero?.querySelector<HTMLElement>('[data-hero-glow]');
  if (!hero || !glow || !finePointer) return;
  const xTo = gsap.quickTo(glow, 'x', { duration: 1.2, ease: EASE.out });
  const yTo = gsap.quickTo(glow, 'y', { duration: 1.2, ease: EASE.out });
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    xTo(e.clientX - r.left);
    yTo(e.clientY - r.top);
  });
  hero.addEventListener('pointerenter', () => gsap.to(glow, { opacity: 1, duration: 1 }));
  hero.addEventListener('pointerleave', () => gsap.to(glow, { opacity: 0, duration: 1 }));
}

function wordmark() {
  gsap.utils.toArray<HTMLElement>('[data-wordmark]').forEach((el) => {
    const chars = new SplitText(el.querySelectorAll('span'), { type: 'chars' }).chars;
    gsap.from(chars, {
      yPercent: 105,
      duration: 1.3,
      ease: EASE.expo,
      stagger: 0.05,
      scrollTrigger: { trigger: el, start: 'top 95%', once: true },
    });
    gsap.fromTo(
      el,
      { xPercent: 3 },
      { xPercent: -3, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1.2 } },
    );
  });
}

/* ---------- Shared ---------- */
function fluxLines() {
  gsap.utils.toArray<SVGElement>('[data-flux]').forEach((svg) => {
    if (svg.closest('[data-loader]')) return;
    gsap.fromTo(
      svg.querySelectorAll('path'),
      { strokeDashoffset: 1 },
      {
        strokeDashoffset: 0,
        duration: 1.8,
        ease: EASE.expoInOut,
        stagger: 0.12,
        scrollTrigger: { trigger: svg, start: 'top 92%', once: true },
      },
    );
  });
}

function reveals() {
  gsap.set('[data-reveal]', { opacity: 0, y: 36 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%',
    once: true,
    onEnter: (els) =>
      gsap.to(els, { opacity: 1, y: 0, duration: DUR.reveal, ease: EASE.out, stagger: STAGGER.lines, overwrite: true }),
  });
  gsap.utils.toArray<HTMLElement>('[data-lines]').forEach((el) => {
    gsap.from(el.querySelectorAll('.line-mask > span'), {
      yPercent: 115,
      rotate: 3,
      duration: 1.1,
      ease: EASE.expo,
      stagger: STAGGER.lines,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
}

function imageReveals() {
  gsap.utils.toArray<HTMLElement>('[data-image-reveal]').forEach((el) => {
    const img = el.querySelector('img');
    const trigger = { trigger: el, start: 'top 90%', once: true };
    gsap.fromTo(
      el,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: EASE.expo, scrollTrigger: trigger },
    );
    if (!img) return;
    // rests at 1.04: just enough bleed for the parallax, without cropping UI screenshots
    gsap.fromTo(img, { scale: 1.3 }, { scale: 1.04, duration: 1.8, ease: EASE.expo, scrollTrigger: trigger });
    gsap.fromTo(
      img,
      { yPercent: -1.5 },
      { yPercent: 1.5, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
  });
}

function velocitySkew() {
  const setters = gsap.utils.toArray<HTMLElement>('[data-skew]').map((el) => gsap.quickTo(el, 'skewY', { duration: 0.5, ease: EASE.out }));
  if (!setters.length) return;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const skew = gsap.utils.clamp(-2.5, 2.5, self.getVelocity() / -500);
      setters.forEach((to) => to(skew));
    },
  });
  ScrollTrigger.addEventListener('scrollEnd', () => setters.forEach((to) => to(0)));
}

function marquee() {
  gsap.utils.toArray<HTMLElement>('[data-marquee]').forEach((el) => {
    const track = el.querySelector<HTMLElement>('[data-marquee-track]');
    if (!track) return;
    const setX = gsap.quickSetter(track, 'xPercent');
    let pos = 0; // 0–50 (% of the doubled track)
    let dir = 1;
    let speed = 1;
    let target = 1;
    ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        dir = self.direction;
        target = 1 + Math.min(Math.abs(self.getVelocity()) / 220, 7);
      },
    });
    gsap.ticker.add((_t, delta) => {
      target += (1 - target) * 0.05;
      speed += (target - speed) * 0.1;
      pos = (((pos + dir * speed * (delta / 1000) * 1.6) % 50) + 50) % 50;
      setX(-pos);
    });
  });
}

function processTrack() {
  const mm = gsap.matchMedia();
  // Desktop: the section fills one viewport, pins, and the steps travel sideways.
  mm.add(DESKTOP, () => {
    const section = document.querySelector<HTMLElement>('[data-process]');
    const track = document.querySelector<HTMLElement>('[data-process-track]');
    if (!section || !track || !track.parentElement) return;
    const viewport = track.parentElement;
    const bar = section.querySelector<HTMLElement>('[data-process-progress]');
    const spark = section.querySelector<HTMLElement>('[data-process-spark]');
    const count = section.querySelector<HTMLElement>('[data-process-count]');
    const steps = gsap.utils.toArray<HTMLElement>('[data-process-step]');
    const total = steps.length;
    const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
    let last = 0;

    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => '+=' + Math.max(distance() * 1.6, window.innerHeight),
        pin: true,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          if (bar) gsap.set(bar, { scaleX: p });
          if (spark) gsap.set(spark, { left: p * 100 + '%' });
          const active = Math.min(total - 1, Math.round(p * (total - 1)));
          if (active === last) return;
          const dir = active > last ? 1 : -1;
          last = active;
          steps.forEach((step, i) => step.classList.toggle('is-active', i === active));
          if (count) {
            count.textContent = String(active + 1).padStart(2, '0');
            gsap.fromTo(count, { yPercent: 70 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: EASE.expo });
          }
        },
      },
    });
  });
}

/* One fire highlight glides from row to row instead of each row switching on and off */
function hoverLists() {
  if (!finePointer) return;
  gsap.utils.toArray<HTMLElement>('[data-hover-list]').forEach((list) => {
    const highlight = document.createElement('li');
    highlight.className = 'hover-list_highlight';
    highlight.setAttribute('aria-hidden', 'true');
    list.prepend(highlight);
    const rows = gsap.utils.toArray<HTMLElement>('[data-hover-row]', list);
    let active: HTMLElement | null = null;

    const moveTo = (row: HTMLElement) => {
      const first = !active;
      active = row;
      rows.forEach((r) => r.classList.toggle('is-hover', r === row));
      const y = row.offsetTop;
      const h = row.offsetHeight;
      if (first) gsap.set(highlight, { y: y + h / 2, height: 0 }); // open from the row's centre
      gsap.to(highlight, { y, height: h, opacity: 1, duration: first ? 0.55 : 0.7, ease: EASE.expo, overwrite: true });
    };
    rows.forEach((row) => row.addEventListener('pointerenter', () => moveTo(row)));
    list.addEventListener('pointerleave', () => {
      if (!active) return;
      const y = active.offsetTop + active.offsetHeight / 2;
      rows.forEach((r) => r.classList.remove('is-hover'));
      active = null;
      gsap.to(highlight, { y, height: 0, opacity: 0, duration: 0.55, ease: EASE.out, overwrite: true });
    });
  });
}

/* Layout can settle late (fonts, images, dev-mode styles). Re-measure whenever page height changes. */
function keepFresh() {
  let lastHeight = document.body.scrollHeight;
  let timer = 0;
  const observer = new ResizeObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - lastHeight) < 2) return;
      ScrollTrigger.refresh();
      lastHeight = document.body.scrollHeight;
    }, 200);
  });
  observer.observe(document.body);
}

const pageLoaded = () =>
  new Promise<void>((resolve) => {
    if (document.readyState === 'complete') resolve();
    else window.addEventListener('load', () => resolve(), { once: true });
  });

function navHide() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!nav) return;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => nav.classList.toggle('is-hidden', self.direction === 1 && self.scroll() > 240),
  });
}

function magnetic() {
  if (!finePointer) return;
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const target = el.querySelector<HTMLElement>('.button_chip') ?? el;
    const xTo = gsap.quickTo(target, 'x', { duration: 0.4, ease: EASE.out });
    const yTo = gsap.quickTo(target, 'y', { duration: 0.4, ease: EASE.out });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      // small pull only: the chip must stay inside the pill
      xTo(gsap.utils.clamp(-4, 4, (e.clientX - (r.left + r.width / 2)) * 0.08));
      yTo(gsap.utils.clamp(-4, 4, (e.clientY - (r.top + r.height / 2)) * 0.12));
    });
    el.addEventListener('pointerleave', () => {
      xTo(0);
      yTo(0);
    });
  });
}

function cursor() {
  const el = document.querySelector<HTMLElement>('[data-cursor-el]');
  const label = el?.querySelector<HTMLElement>('[data-cursor-label]');
  if (!el || !label || !finePointer) return;
  html.classList.add('has-cursor');
  const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: EASE.out });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: EASE.out });
  window.addEventListener('pointermove', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
    el.classList.add('is-visible');
  });
  document.addEventListener('pointerleave', () => el.classList.remove('is-visible'));
  document.addEventListener('pointerover', (e) => {
    const t = e.target as HTMLElement;
    const view = t.closest<HTMLElement>('[data-cursor]');
    label.textContent = view?.dataset.cursor ?? '';
    el.classList.toggle('is-label', !!view);
    el.classList.toggle('is-link', !view && !!t.closest('a, button'));
  });
}

/* ---------- Boot ---------- */
async function init() {
  navHide();
  if (reduced) {
    html.classList.remove('is-loading');
    return; // reduced motion: everything stays static and visible
  }
  html.classList.add('is-motion-ready');
  smoothScroll();
  cursor();
  magnetic();

  hoverLists();

  // Loader starts right away; scroll-driven setup waits until styles, fonts and images are in,
  // so pins and triggers are measured against the real layout.
  const loaderDone = loader();
  await Promise.all([pageLoaded(), document.fonts?.ready]);
  reveals();
  imageReveals();
  fluxLines();
  wordmark();
  marquee();
  velocitySkew();
  processTrack();
  ScrollTrigger.refresh();
  keepFresh();

  await loaderDone;
  heroIntro();
  heroOrbit();
  heroGlow();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
