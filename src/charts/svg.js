// Small SVG helpers shared by the charts. Every chart redraws at its own width.
export const NS = 'http://www.w3.org/2000/svg';

export function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

export function text(parent, x, y, str, attrs = {}) {
  const t = el('text', { x, y, ...attrs }, parent);
  t.textContent = str;
  return t;
}

export function linear([d0, d1], [r0, r1]) {
  const f = (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
  f.invert = (p) => d0 + ((p - r0) / (r1 - r0)) * (d1 - d0);
  return f;
}

export function log10([d0, d1], range) {
  const s = linear([Math.log10(d0), Math.log10(d1)], range);
  const f = (v) => s(Math.log10(v));
  f.invert = (p) => 10 ** s.invert(p);
  return f;
}

export const path = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');

// Redraw `draw(svg, width)` whenever the figure's width changes.
export function responsive(svg, draw) {
  let w = 0;
  const ro = new ResizeObserver(() => {
    const nw = Math.round(svg.parentElement.clientWidth);
    if (nw && nw !== w) { w = nw; svg.replaceChildren(); draw(svg, w); }
  });
  ro.observe(svg.parentElement);
}

export function tip(fig) {
  const t = document.createElement('div');
  t.className = 'tip';
  fig.appendChild(t);
  return {
    show(x, y, html) { t.innerHTML = html; t.style.left = `${x}px`; t.style.top = `${y}px`; t.classList.add('on'); },
    hide() { t.classList.remove('on'); },
  };
}

export const sizeLabel = (b) => (b >= 1000 ? `${+(b / 1000).toFixed(1)}T` : `${+b.toPrecision(3)}B`);
