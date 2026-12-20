// Both the local editor and the prediction page use the same frame coordinates.
// Interpolate through the handles, limiting tangents near tightly spaced points.
// The two ends meet the duct. Never bridge the gap between them.
export function outlinePath(points) {
  const n = points.length;
  if (n < 2) return '';
  if (n === 2) return 'M' + points.join(' L');
  function control(i, sign) {
    if (i === 0 || i === n - 1) return points[i];
    const a = points[i - 1], b = points[i], c = points[i + 1];
    const dx = c[0] - a[0], dy = c[1] - a[1];
    const length = Math.min(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1]));
    const scale = sign * length / (3 * (Math.hypot(dx, dy) || 1));
    return [(b[0] + dx * scale).toFixed(2), (b[1] + dy * scale).toFixed(2)];
  }
  let path = 'M' + points[0];
  for (let i = 0; i < n - 1; i++) {
    const j = i + 1;
    path += ' C' + control(i, 1) + ' ' + control(j, -1) + ' ' + points[j];
  }
  return path;
}
