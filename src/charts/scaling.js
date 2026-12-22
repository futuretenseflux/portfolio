import data from '../data/scaling.json';
import { el, text, linear, log10, path, responsive, tip, sizeLabel } from './svg.js';

const SHAPE = { flat: 'flat: no size effect', line: 'log-linear', s_fixed: 'S-curve', s_ceil: 'S-curve, learned ceiling' };
const X = data.sizes;
const FITTED = data.benchmarks.filter((b) => b.share);

// Share of each benchmark's 1B→1T gain reached at each size.
export function shareOfGain(svg) {
  const fig = svg.parentElement;
  const tt = tip(fig);
  const mean = X.map((_, i) => FITTED.reduce((s, b) => s + b.share[i], 0) / FITTED.length);
  const worst = X.map((_, i) => Math.min(...FITTED.map((b) => b.share[i])));

  responsive(svg, (svg, W) => {
    const narrow = W < 560;
    const m = { t: 24, r: narrow ? 8 : 96, b: 42, l: 34 };
    const H = narrow ? 300 : 380;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('height', H);
    const x = log10([1, 1000], [m.l, W - m.r]);
    const y = linear([0, 1], [H - m.b, m.t]);

    el('rect', { x: x(50), y: m.t, width: x(70) - x(50), height: H - m.t - m.b, fill: '#ececec' }, svg);
    text(svg, x(59), m.t - 8, '50–70B', { 'text-anchor': 'middle' });

    const ax = el('g', { class: 'axis' }, svg);
    el('line', { x1: m.l, x2: W - m.r, y1: y(0), y2: y(0) }, ax);
    for (const v of [1, 10, 100, 1000]) text(ax, x(v), H - m.b + 20, sizeLabel(v), { 'text-anchor': 'middle', class: 'ax' });
    text(ax, W - m.r, H - 2, 'total parameters', { 'text-anchor': 'end', class: 'ax' });
    for (const v of [0, 0.5, 1]) text(ax, m.l - 6, y(v) + 4, `${v * 100}%`, { 'text-anchor': 'end', class: 'ax' });
    el('line', { x1: m.l, x2: W - m.r, y1: y(0.5), y2: y(0.5), stroke: '#e4e4e4' }, svg);

    const line = (ys, attrs) => el('path', { d: path(X.map((v, i) => [x(v), y(ys[i])])), fill: 'none', ...attrs }, svg);
    const thin = FITTED.map((b) => line(b.share, { stroke: '#c4c4c4', 'stroke-width': 1 }));
    line(mean, { stroke: '#000', 'stroke-width': 2.5 });
    line(worst, { stroke: '#000', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });

    const at = X.findIndex((v) => v >= 14);
    if (narrow) {
      text(svg, x(X[at]), y(mean[at]) - 34, 'average', { 'text-anchor': 'middle' });
      text(svg, x(150), y(0.3), 'weakest', { 'text-anchor': 'middle' });
    } else {
      text(svg, W - m.r + 8, y(1) + 14, 'average (solid)');
      text(svg, W - m.r + 8, y(1) + 32, 'weakest (dashed)');
    }

    const cross = el('line', { y1: m.t, y2: H - m.b, stroke: '#000', 'stroke-width': 0.75, opacity: 0 }, svg);
    const dot = el('circle', { r: 3.5, fill: '#000', opacity: 0 }, svg);
    const hit = el('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' }, svg);
    let on = -1;
    const clear = () => { if (on >= 0) { thin[on].setAttribute('stroke', '#c4c4c4'); thin[on].setAttribute('stroke-width', 1); on = -1; } };
    const move = (e) => {
      const r = svg.getBoundingClientRect();
      const px = Math.max(m.l, Math.min(W - m.r, e.clientX - r.left));
      const py = e.clientY - r.top;
      const i = X.reduce((best, v, k) => (Math.abs(x(v) - px) < Math.abs(x(X[best]) - px) ? k : best), 0);
      clear();
      const k = FITTED.reduce((best, b, n) => (Math.abs(y(b.share[i]) - py) < Math.abs(y(FITTED[best].share[i]) - py) ? n : best), 0);
      on = k;
      thin[k].setAttribute('stroke', '#000'); thin[k].setAttribute('stroke-width', 1.25);
      cross.setAttribute('x1', x(X[i])); cross.setAttribute('x2', x(X[i])); cross.setAttribute('opacity', 0.35);
      dot.setAttribute('cx', x(X[i])); dot.setAttribute('cy', y(FITTED[k].share[i])); dot.setAttribute('opacity', 1);
      tt.show(Math.min(Math.max(x(X[i]), 100), W - 100), y(FITTED[k].share[i]),
        `<b>${sizeLabel(X[i])}</b><br>${FITTED[k].name} ${(FITTED[k].share[i] * 100).toFixed(0)}%<br>average ${(mean[i] * 100).toFixed(0)}%, weakest ${(worst[i] * 100).toFixed(0)}%`);
    };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', () => { tt.hide(); clear(); cross.setAttribute('opacity', 0); dot.setAttribute('opacity', 0); });
  });
}

// One small plot per benchmark: every observed score and the fitted curve.
export function benchmarkGrid(root) {
  for (const b of data.benchmarks) {
    const box = document.createElement('div');
    box.innerHTML = `<h3>${b.name}</h3><p>${b.ability}<br>${b.shape ? SHAPE[b.shape] : 'too little data to fit'}</p><div class="fig"><svg role="img" aria-label="${b.name}: ${b.points.length} scores against model size"></svg></div>`;
    root.appendChild(box);
    const svg = box.querySelector('svg');
    const tt = tip(svg.parentElement);
    responsive(svg, (svg, W) => {
      const H = 130;
      const m = { t: 8, r: 6, b: 20, l: 26 };
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('height', H);
      const x = log10([1, 3000], [m.l, W - m.r]);
      // Zoom each panel to its own scores; the tick labels say where it starts.
      const vals = b.points.map((p) => p[2]);
      const step = b.bounds[1] === 10 ? 1 : 10;
      const lo = Math.max(b.bounds[0], Math.floor(Math.min(...vals) / step) * step - step);
      const hi = Math.min(b.bounds[1], Math.ceil(Math.max(...vals) / step) * step + step);
      const y = linear([lo, hi], [H - m.b, m.t]);
      const ax = el('g', { class: 'axis' }, svg);
      el('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b }, ax);
      for (const v of [1, 10, 100, 1000]) text(ax, x(v), H - 4, sizeLabel(v), { 'text-anchor': 'middle', class: 'ax' });
      for (const v of [lo, hi]) text(ax, m.l - 5, y(v) + 4, v, { 'text-anchor': 'end', class: 'ax' });
      if (b.curve) {
        const pts = X.map((v, i) => [x(v), y(Math.max(lo, Math.min(hi, b.curve[i])))]);
        el('path', { d: path(pts), fill: 'none', stroke: '#000', 'stroke-width': 1.5 }, svg);
      }
      for (const [model, size, score] of b.points) {
        el('circle', { cx: x(size), cy: y(score), r: 3, fill: '#fff', stroke: '#000', 'stroke-width': 1 }, svg);
        const h = el('circle', { cx: x(size), cy: y(score), r: 9, fill: 'transparent' }, svg);
        const show = () => tt.show(Math.min(Math.max(x(size), 80), W - 80), y(score), `${model}<br>${sizeLabel(size)}, score ${score}`);
        h.addEventListener('pointerenter', show);
        h.addEventListener('pointerdown', show);
        h.addEventListener('pointerleave', tt.hide);
      }
    });
  }
}
