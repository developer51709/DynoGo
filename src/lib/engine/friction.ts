/** Chen-Flynn friction mean effective pressure. [bar] */
export function fmepBar(
  rpm: number,
  stroke: number,
  peakPressureBar: number
): number {
  const omega = (rpm * Math.PI) / 30;
  const speedFactor = (omega * stroke) / 2;
  return (
    0.3 +
    0.006 * peakPressureBar +
    0.05 * speedFactor +
    0.00085 * speedFactor * speedFactor
  );
}
