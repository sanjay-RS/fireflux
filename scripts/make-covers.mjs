// Generates placeholder 16:9 covers (and one 4:5 portrait) as SVG into public/work/.
// Replace them with real project stills: same file names, or update `cover` in each project file.
// Run: npm run covers
import { mkdirSync, writeFileSync } from 'node:fs';

const out = new URL('../public/work/', import.meta.url);
mkdirSync(out, { recursive: true });

// Small seeded PRNG so covers are stable between runs
const rng = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const wave = (r, w, h, yBase, amp) => {
  const steps = 6;
  let d = `M0 ${yBase.toFixed(1)}`;
  for (let i = 1; i <= steps; i++) {
    const x = (w / steps) * i;
    const y = yBase + (r() - 0.5) * amp * 2;
    const cx = x - w / steps / 2;
    const cy = yBase + (r() - 0.5) * amp * 2.4;
    d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
};

const cover = (n, w, h, variant) => {
  const r = rng(n * 9973);
  const bg = ['#0c1019', '#07080a', '#141a26'][n % 3];
  const cols = 12;
  let grid = '';
  for (let i = 1; i < cols; i++) {
    const x = (w / cols) * i;
    grid += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#262c38" stroke-width="1"/>`;
  }
  let lines = '';
  const count = variant === 'dense' ? 14 : 4;
  for (let i = 0; i < count; i++) {
    const y = h * (0.3 + r() * 0.45);
    lines += `<path d="${wave(r, w, h, y, h * 0.16)}" fill="none" stroke="url(#flux${n})" stroke-width="${i === 0 ? 2.5 : 1}" opacity="${i === 0 ? 1 : 0.25 + r() * 0.35}"/>`;
  }
  const bx = w * (0.12 + r() * 0.5);
  const by = h * (0.18 + r() * 0.3);
  const shape =
    variant === 'block'
      ? `<rect x="${bx}" y="${by}" width="${w * 0.26}" height="${h * 0.42}" fill="#f4f2ee"/><rect x="${bx + w * 0.26}" y="${by + h * 0.18}" width="${w * 0.1}" height="${h * 0.24}" fill="#ff5a1f"/>`
      : variant === 'circle'
        ? `<circle cx="${w * 0.62}" cy="${h * 0.48}" r="${h * 0.26}" fill="none" stroke="#f4f2ee" stroke-width="1.5"/><circle cx="${w * 0.62 + h * 0.26}" cy="${h * 0.48}" r="${h * 0.035}" fill="url(#fire${n})"/>`
        : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs>
<linearGradient id="flux${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff5a1f" stop-opacity="0"/><stop offset=".2" stop-color="#ff8a1f"/><stop offset=".55" stop-color="#f0321e"/><stop offset=".85" stop-color="#6e7bff"/><stop offset="1" stop-color="#6e7bff" stop-opacity="0"/></linearGradient>
<linearGradient id="fire${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff8a1f"/><stop offset="1" stop-color="#f0321e"/></linearGradient>
<filter id="grain${n}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${n}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0"/></filter>
</defs>
<rect width="${w}" height="${h}" fill="${bg}"/>
${grid}
${shape}
${lines}
<rect width="${w}" height="${h}" filter="url(#grain${n})"/>
<text x="${w * 0.03}" y="${h * 0.94}" font-family="ui-monospace, monospace" font-size="${h * 0.022}" fill="#8a91a0" letter-spacing="2">FF / PLACEHOLDER ${String(n).padStart(2, '0')}</text>
</svg>`;
};

const variants = ['block', 'lines', 'circle', 'dense', 'block', 'circle', 'dense', 'lines'];
variants.forEach((v, i) => {
  writeFileSync(new URL(`cover-0${i + 1}.svg`, out), cover(i + 1, 1600, 900, v));
});
writeFileSync(new URL('portrait.svg', out), cover(9, 1000, 1250, 'lines'));
console.log('Wrote 8 covers + portrait to public/work/');
