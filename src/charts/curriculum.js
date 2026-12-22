import { el, text, linear, path, responsive, tip } from './svg.js';

// Port of src/data/pretraining/first_phase/sampling_ratio_generator.py in llm-v0.
// Four phases; within each, every source's weight moves from its start to its end
// value along a half-cosine. torch.multinomial normalizes the weights, so we do too.
const SOURCES = ['web', 'books', 'papers', 'code', 'math', 'conv_forum', 'primer'];
const NAMES = { web: 'Web', books: 'Books', papers: 'Papers', code: 'Code', math: 'Math', conv_forum: 'Forums', primer: 'Primer' };
const PHASE = [0.4, 9.85, 6.25, 3.5];
const R = [
  [0.0833, 0.62, 0.25, 0.08, 0.02],
  [0.0833, 0.06, 0.35, 0.05, 0.02],
  [0.0833, 0.05, 0.10, 0.25, 0.35],
  [0.0833, 0.05, 0.15, 0.18, 0.20],
  [0.0833, 0.05, 0.15, 0.35, 0.40],
  [0.0833, 0.10, 0.03, 0.09, 0.01],
  [0.5, 0, 0, 0, 0],
];
const ENDS = PHASE.reduce((a, p) => [...a, (a.at(-1) ?? 0) + p], []);

function mix(t) {
  let i = ENDS.findIndex((e) => t <= e);
  if (i < 0) i = PHASE.length - 1;
  const start = i ? ENDS[i - 1] : 0;
  const c = 0.5 * (1 - Math.cos(Math.PI * Math.min(1, (t - start) / PHASE[i])));
  const w = R.map((r) => r[i] + (r[i + 1] - r[i]) * c);
  const s = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / s);
}

const FILL = ['#1a1a1a', '#6b6b6b', '#2e2e2e', '#9a9a9a', '#474747', '#c4c4c4', '#000'];
const LABEL = ['#fff', '#fff', '#fff', '#000', '#fff', '#000', '#fff'];

export function curriculum(svg) {
  const fig = svg.parentElement;
  const tt = tip(fig);
  const T = Array.from({ length: 401 }, (_, i) => (i / 400) * 20);
  const M = T.map(mix);

  responsive(svg, (svg, W) => {
    const narrow = W < 560;
    const m = { t: 28, r: 8, b: 42, l: 34 };
    const H = narrow ? 300 : 360;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('height', H);
    const x = linear([0, 20], [m.l, W - m.r]);
    const y = linear([0, 1], [H - m.b, m.t]);

    // Stacked bands, a 1px white gap between them.
    const base = T.map(() => 0);
    const bands = SOURCES.map((s, k) => {
      const lo = base.slice();
      M.forEach((w, i) => { base[i] += w[k]; });
      const hi = base.slice();
      const d = path(T.map((t, i) => [x(t), y(hi[i])])) + 'L' + path(T.map((t, i) => [x(t), y(lo[i])]).reverse()).slice(1) + 'Z';
      el('path', { d, fill: FILL[k], stroke: '#fff', 'stroke-width': 1 }, svg);
      return { s, k, lo, hi };
    });

    // Label each band where it is thickest, if it is thick enough to hold text.
    for (const { s, k, lo, hi } of bands) {
      let best = -1, bi = 0;
      for (let i = 70; i < T.length - 40; i++) { const h = hi[i] - lo[i]; if (h > best) { best = h; bi = i; } }
      if ((y(lo[bi]) - y(hi[bi])) < 17) continue;
      text(svg, x(T[bi]), (y(lo[bi]) + y(hi[bi])) / 2 + 4.5, NAMES[s], { 'text-anchor': 'middle', style: `fill:${LABEL[k]}` });
    }

    // Axes
    const ax = el('g', { class: 'axis' }, svg);
    for (const t of [0, 5, 10, 15, 20]) text(ax, x(t), H - m.b + 20, `${t}B`, { 'text-anchor': 'middle', class: 'ax' });
    text(ax, W - m.r, H - 2, 'tokens seen', { 'text-anchor': 'end', class: 'ax' });
    for (const v of [0, 0.5, 1]) text(ax, m.l - 6, y(v) + 4, `${v * 100}%`, { 'text-anchor': 'end', class: 'ax' });

    // The run's 16B budget
    text(svg, x(16), m.t - 10, narrow ? '16B budget' : 'run budget, 16B', { 'text-anchor': 'middle', class: 'ax' });
    el('line', { x1: x(16), x2: x(16), y1: m.t - 6, y2: H - m.b, stroke: '#fff', 'stroke-dasharray': '3 3' }, svg);

    // Hover: the mix at that point
    const cross = el('line', { y1: m.t, y2: H - m.b, stroke: '#fff', 'stroke-width': 1.5, opacity: 0 }, svg);
    const hit = el('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' }, svg);
    const move = (e) => {
      const r = svg.getBoundingClientRect();
      const px = Math.max(m.l, Math.min(W - m.r, e.clientX - r.left));
      const t = x.invert(px);
      const w = mix(t);
      cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.setAttribute('opacity', 1);
      const rows = SOURCES.map((s, k) => [NAMES[s], w[k]]).filter(([, v]) => v >= 0.005)
        .sort((a, b) => b[1] - a[1]).map(([n, v]) => `${n} ${(v * 100).toFixed(0)}%`).join('<br>');
      tt.show(Math.min(Math.max(px, 70), W - 70), m.t + 4, `<b>${t.toFixed(1)}B tokens</b><br>${rows}`);
    };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', () => { tt.hide(); cross.setAttribute('opacity', 0); });
  });
}
