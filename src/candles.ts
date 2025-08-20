import { ensureTF, pushCandle, upsertLastCandle, type Candle } from './state.js';

function floorToTF(tsMs: number, tfMin: number) {
  const tfMs = tfMin * 60_000;
  return Math.floor(tsMs / tfMs) * tfMs;
}

export function onTickToCandles(symbol: string, price: number, ts: number, timeframes: number[], maxCandles: number) {
  for (const tf of timeframes) {
    const tfStart = floorToTF(ts, tf);
    const tfEnd = tfStart + tf * 60_000 - 1;
    const tfState = ensureTF(symbol, tf);
    const last = tfState.candles[tfState.candles.length - 1];

    if (!last || last.end < tfStart) {
      // start a new candle
      const c: Candle = { open: price, high: price, low: price, close: price, volume: 1, start: tfStart, end: tfEnd };
      pushCandle(symbol, tf, c, maxCandles);
    } else {
      // update current candle
      upsertLastCandle(symbol, tf, {
        high: Math.max(last.high, price),
        low: Math.min(last.low, price),
        close: price,
        volume: (last.volume || 0) + 1,
      });
    }
  }
}
