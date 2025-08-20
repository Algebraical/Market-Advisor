export function sma(values: number[], period: number): number | undefined {
  if (values.length < period) return undefined;
  const slice = values.slice(-period);
  const sum = slice.reduce((a, b) => a + b, 0);
  return sum / period;
}

export function ema(values: number[], period: number): number | undefined {
  if (values.length < period) return undefined;
  const k = 2 / (period + 1);
  let prevEma = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < values.length; i++) prevEma = values[i] * k + prevEma * (1 - k);
  return prevEma;
}

export function rsi(values: number[], period = 14): number | undefined {
  if (values.length < period + 1) return undefined;
  let gains = 0, losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gains += diff; else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

// MACD: returns last MACD value, signal line and histogram
export function macd(values: number[], fast=12, slow=26, signal=9): { macd?: number, signal?: number, hist?: number } {
  if (values.length < slow + signal) return {};
  // build EMA series for slow and fast
  const emaSeries = (period: number) => {
    const k = 2 / (period + 1);
    const arr: number[] = [];
    let prev = values.slice(0, period).reduce((a,b)=>a+b,0)/period;
    arr.push(prev);
    for (let i = period; i < values.length; i++) { prev = values[i]*k + prev*(1-k); arr.push(prev); }
    return arr; // length = values.length - period + 1
  };
  const fastE = emaSeries(fast);
  const slowE = emaSeries(slow);
  // align to last comparable index
  const offset = Math.max(fast, slow) - Math.min(fast, slow);
  const macdLineSeries: number[] = [];
  for (let i = 0; i < Math.min(fastE.length, slowE.length - offset); i++) {
    macdLineSeries.push(fastE[i + (slow>fast?0:offset)] - slowE[i + (slow>fast?offset:0)]);
  }
  if (macdLineSeries.length < signal) return {};
  // signal EMA of macdLineSeries
  const k = 2 / (signal + 1);
  let prev = macdLineSeries.slice(0, signal).reduce((a,b)=>a+b,0)/signal;
  for (let i = signal; i < macdLineSeries.length; i++) prev = macdLineSeries[i]*k + prev*(1-k);
  const macdVal = macdLineSeries[macdLineSeries.length-1];
  const signalVal = prev;
  return { macd: macdVal, signal: signalVal, hist: macdVal - signalVal };
}

export function bollinger(values: number[], period=20, stdDev=2): { mid?: number, upper?: number, lower?: number } {
  if (values.length < period) return {};
  const slice = values.slice(-period);
  const mean = slice.reduce((a,b)=>a+b,0)/period;
  const variance = slice.reduce((acc,v)=> acc + (v-mean)*(v-mean), 0) / period;
  const sd = Math.sqrt(variance);
  return { mid: mean, upper: mean + stdDev*sd, lower: mean - stdDev*sd };
}
