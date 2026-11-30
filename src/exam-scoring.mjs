export function normalizePoints(value) {
  if (value === 'UN') return 'UN';

  const points = Number.parseInt(value, 10);
  return Number.isFinite(points) ? points : 0;
}

export function numericPoints(value) {
  const points = Number(value);
  return Number.isFinite(points) ? points : 0;
}

export function sumNumericPoints(values) {
  return values.reduce((total, value) => total + numericPoints(value), 0);
}
