// Pure maths for the marks tools (kept separate so it can be unit-tested).

/** Attendance: held so far H, attended A, required r (0–1), optional remaining classes R. */
export function attendance(H, A, r, R = null) {
  const pct = H > 0 ? A / H : 0;
  const res = { pct };
  if (pct >= r) res.canSkip = Math.max(0, Math.floor(A / r - H + 1e-9));
  else res.mustAttend = r >= 1 ? Infinity : Math.max(0, Math.ceil((r * H - A) / (1 - r) - 1e-9));
  if (R != null && R >= 0) {
    res.bestFinal = (A + R) / (H + R);
    res.needOfRemaining = Math.max(0, Math.ceil(r * (H + R) - A - 1e-9));
    res.possible = res.needOfRemaining <= R;
    res.canSkipOfRemaining = res.possible ? R - res.needOfRemaining : 0;
  }
  return res;
}

// CGPA → percentage formulas (10-point unless noted). Your marksheet's printed formula always wins.
export const CGPA_FORMULAS = [
  { id: 'cbse', label: 'CBSE / UGC general (× 9.5)', f: (c) => c * 9.5, inv: (p) => p / 9.5 },
  { id: 'aicte', label: 'AICTE engineering guideline ((CGPA − 0.75) × 10)', f: (c) => (c - 0.75) * 10, inv: (p) => p / 10 + 0.75 },
  { id: 'vtu', label: 'VTU Belagavi ((CGPA − 0.75) × 10)', f: (c) => (c - 0.75) * 10, inv: (p) => p / 10 + 0.75 },
  { id: 'aktu-rev', label: 'AKTU — revised ordinance (× 10)', f: (c) => c * 10, inv: (p) => p / 10 },
  { id: 'aktu-old', label: 'AKTU — original 2018-19 grade cards ((CGPA − 0.75) × 10)', f: (c) => (c - 0.75) * 10, inv: (p) => p / 10 + 0.75 },
  { id: 'anna', label: 'Anna University (× 10)', f: (c) => c * 10, inv: (p) => p / 10 },
  { id: 'gtu', label: 'GTU Gujarat (× 10)', f: (c) => c * 10, inv: (p) => p / 10 },
  { id: 'rgpv', label: 'RGPV Bhopal (× 10)', f: (c) => c * 10, inv: (p) => p / 10 },
  { id: 'mu', label: 'Mumbai University (7.1 × CGPA + 11)', f: (c) => 7.1 * c + 11, inv: (p) => (p - 11) / 7.1 },
  { id: 'ipu', label: 'GGSIPU / DTU / MAKAUT ((CGPA − 0.75) × 10)', f: (c) => (c - 0.75) * 10, inv: (p) => p / 10 + 0.75 },
  { id: 'gpa4', label: '4.0 GPA scale (approx. × 25)', f: (c) => c * 25, inv: (p) => p / 25, max: 4 },
];

// UGC CBCS 10-point letter grades
export const UGC_GRADES = [
  { g: 'O', p: 10 }, { g: 'A+', p: 9 }, { g: 'A', p: 8 }, { g: 'B+', p: 7 }, { g: 'B', p: 6 }, { g: 'C', p: 5 }, { g: 'P', p: 4 }, { g: 'F', p: 0 }, { g: 'Ab', p: 0 },
];

export function weightedAvg(rows) {
  let num = 0, den = 0;
  for (const { value, weight } of rows) {
    if (!Number.isFinite(value) || !Number.isFinite(weight) || weight <= 0) continue;
    num += value * weight; den += weight;
  }
  return den ? num / den : NaN;
}

/** Marks needed in the final exam. obtained/outOf so far, finalMax, target % of the grand total. */
export function marksNeeded(obtained, outOf, finalMax, targetPct) {
  const total = outOf + finalMax;
  const need = (targetPct / 100) * total - obtained;
  return { need, total, possible: need <= finalMax, already: need <= 0, pctOfFinal: finalMax ? (need / finalMax) * 100 : NaN };
}

/** Weighted version: current average cur% carries weight w% of the final grade. */
export function finalNeededWeighted(cur, w, target) {
  const rest = 100 - w;
  if (rest <= 0) return NaN;
  return (target - (cur * w) / 100) / (rest / 100);
}
