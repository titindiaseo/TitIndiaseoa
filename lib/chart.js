/** Small server-rendered SVG charts for the admin dashboard (no libraries). */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const label = (day) => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;

/**
 * Smooth area line chart of entries per day.
 * @param {{day:string,count:number}[]} series
 */
function lineChart(series, { width = 900, height = 280, color = '#034ea2' } = {}) {
  const pad = { l: 40, r: 16, t: 16, b: 34 };
  const w = width - pad.l - pad.r;
  const h = height - pad.t - pad.b;
  const max = Math.max(4, ...series.map((s) => s.count));
  const step = max <= 5 ? 1 : Math.ceil(max / 5);
  const top = Math.ceil(max / step) * step;
  const x = (i) => pad.l + (series.length === 1 ? w / 2 : (i * w) / (series.length - 1));
  const y = (v) => pad.t + h - (v / top) * h;
  const pts = series.map((s, i) => [x(i), y(s.count)]);

  // Catmull-Rom → cubic Bézier for a smooth line
  let d = pts.length ? `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}` : '';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]; const p1 = pts[i]; const p2 = pts[i + 1]; const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(pad.t + h, p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(pad.t + h, p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  const area = pts.length ? `${d} L${pts[pts.length - 1][0].toFixed(1)},${pad.t + h} L${pts[0][0].toFixed(1)},${pad.t + h} Z` : '';

  const grid = [];
  for (let v = 0; v <= top; v += step) {
    grid.push(`<line x1="${pad.l}" x2="${width - pad.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="ch-grid"/><text x="${pad.l - 8}" y="${(y(v) + 4).toFixed(1)}" class="ch-ylab">${v}</text>`);
  }
  const every = Math.max(1, Math.ceil(series.length / 9));
  const xl = series.map((s, i) => (i % every === 0 || i === series.length - 1 ? `<text x="${x(i).toFixed(1)}" y="${height - 10}" class="ch-xlab">${label(s.day)}</text>` : '')).join('');
  const dots = series.length <= 62 ? pts.map(([px, py], i) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${series[i].count ? 3.5 : 2.5}" class="ch-dot"/>`).join('') : '';
  const hits = series.map((s, i) => {
    const bw = w / Math.max(1, series.length);
    return `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${pad.t}" width="${bw.toFixed(1)}" height="${h}" class="ch-hit" data-tip="${esc(label(s.day))}: ${s.count} ${s.count === 1 ? 'entry' : 'entries'}" data-x="${x(i).toFixed(1)}" data-y="${y(s.count).toFixed(1)}"/>`;
  }).join('');

  return `<svg class="chart" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Entries per day">
  <defs><linearGradient id="chFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
  ${grid.join('')}
  <path d="${area}" fill="url(#chFill)"/>
  <path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
  ${dots}${xl}${hits}
</svg>`;
}

/** Tiny sparkline for table rows */
function sparkline(values, { width = 90, height = 26, color = '#034ea2' } = {}) {
  const max = Math.max(1, ...values);
  const x = (i) => (values.length === 1 ? width / 2 : (i * width) / (values.length - 1));
  const y = (v) => height - 2 - (v / max) * (height - 4);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><path d="${d} L${width},${height} L0,${height} Z" fill="${color}" fill-opacity=".12"/><path d="${d}" fill="none" stroke="${color}" stroke-width="1.6"/></svg>`;
}

module.exports = { lineChart, sparkline, label };
