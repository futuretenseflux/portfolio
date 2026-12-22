import { el, text, responsive, tip } from './svg.js';

// Architecture of Qwen4-35B-A3B: 40 layers (three Gated DeltaNet, then one sparse
// attention, ten times); each routes a token to 8 of 256 experts, plus 1 shared.
// The diagram shows structure only. The lit experts are placeholders, not measurements.
export function moe(svg) {
  const tt = tip(svg.parentElement);
  let layer = 3;

  responsive(svg, draw);

  function draw(svg, W) {
    const cols = W < 560 ? 16 : 32;
    const rows = 256 / cols;
    const cell = W / cols;
    const top = 96;
    const H = top + rows * cell + 4;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('height', H);

    text(svg, 0, 12, '40 layers', { class: 'ax' });
    text(svg, W, 12, 'filled: sparse attention', { 'text-anchor': 'end', class: 'ax' });
    const lw = W / 40;
    const bars = Array.from({ length: 40 }, (_, i) => {
      const qsa = i % 4 === 3;
      const r = el('rect', { x: i * lw + 1, y: 22, width: Math.max(2, lw - 2), height: 30, fill: qsa ? '#000' : '#fff', stroke: '#000', 'stroke-width': 1 }, svg);
      const hit = el('rect', { x: i * lw, y: 18, width: lw, height: 38, fill: 'transparent', style: 'cursor:pointer' }, svg);
      const pick = () => { layer = i; paint(); };
      hit.addEventListener('pointerenter', pick);
      hit.addEventListener('pointerdown', pick);
      return r;
    });
    const mark = el('path', { fill: '#000' }, svg);
    const title = text(svg, 0, top - 14, '', {});

    const dots = Array.from({ length: 256 }, (_, i) =>
      el('circle', { cx: (i % cols) * cell + cell / 2, cy: top + Math.floor(i / cols) * cell + cell / 2, r: Math.min(5, cell * 0.28), 'stroke-width': 1 }, svg));

    function paint() {
      mark.setAttribute('d', `M${layer * lw + lw / 2},58 l-5,8 h10 Z`);
      const kind = layer % 4 === 3 ? 'sparse attention' : 'Gated DeltaNet';
      title.textContent = `Layer ${layer + 1} (${kind}): 256 experts, 8 used per token`;
      // A fixed, arbitrary set of 8 per layer, to show how few are used.
      const lit = new Set(Array.from({ length: 8 }, (_, k) => (layer * 37 + k * 97 + k * k * 13) % 256));
      dots.forEach((d, i) => {
        d.setAttribute('fill', lit.has(i) ? '#000' : '#fff');
        d.setAttribute('stroke', lit.has(i) ? '#000' : '#9a9a9a');
      });
    }
    paint();
    tt.hide();
  }
}
