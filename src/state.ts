export type SymbolKey = string; // e.g., "BTCUSDT" or "AAPL"

export interface Candle {
  open: number; high: number; low: number; close: number; volume: number;
  start: number; // ms epoch at candle start
  end: number;   // ms epoch at candle end (inclusive)
}

export interface TFState {
  candles: Candle[];
  lastEmitted?: number; // last candle end
  indicators?: Record<string, number | undefined>;
  signal?: {
    action: 'BUY' | 'SELL' | 'HOLD';
    reasons: string[];
    at: number;
    risk?: { stop?: number; take?: number };
  };
}

export interface SymbolState {
  prices: number[];
  timestamps: number[];
  lastUpdated?: number;
  fundamentals?: {
    pe?: number;
    raw?: Record<string, any>;
    lastFetched?: number;
  };
  // timeframe -> TFState (keyed by minutes as string: "1", "5", "60")
  tfs: Map<string, TFState>;
}

const store = new Map<SymbolKey, SymbolState>();

export function getState(symbol: SymbolKey): SymbolState {
  const key = symbol.toUpperCase();
  if (!store.has(key)) store.set(key, { prices: [], timestamps: [], tfs: new Map() });
  return store.get(key)!;
}

export function ensureTF(symbol: SymbolKey, tf: number): TFState {
  const s = getState(symbol);
  const k = String(tf);
  if (!s.tfs.has(k)) s.tfs.set(k, { candles: [] });
  return s.tfs.get(k)!;
}

export function updateTick(symbol: SymbolKey, price: number, ts: number, max: number) {
  const s = getState(symbol);
  s.prices.push(price);
  s.timestamps.push(ts);
  s.lastUpdated = Date.now();
  if (s.prices.length > max) {
    const overflow = s.prices.length - max;
    s.prices.splice(0, overflow);
    s.timestamps.splice(0, overflow);
  }
}

export function pushCandle(symbol: SymbolKey, tf: number, candle: Candle, maxCandles: number) {
  const tfs = ensureTF(symbol, tf);
  tfs.candles.push(candle);
  if (tfs.candles.length > maxCandles) tfs.candles.splice(0, tfs.candles.length - maxCandles);
}

export function upsertLastCandle(symbol: SymbolKey, tf: number, patch: Partial<Candle>) {
  const tfs = ensureTF(symbol, tf);
  const last = tfs.candles[tfs.candles.length - 1];
  if (!last) return;
  Object.assign(last, patch);
}

export function setTFIndicators(symbol: SymbolKey, tf: number, indicators: Record<string, number | undefined>) {
  const tfs = ensureTF(symbol, tf);
  tfs.indicators = indicators;
}

export function setTFSignal(symbol: SymbolKey, tf: number, signal: TFState['signal']) {
  const tfs = ensureTF(symbol, tf);
  tfs.signal = signal;
}

export function snapshot() {
  return Array.from(store.entries()).map(([symbol, state]) => ({ symbol, state }));
}
