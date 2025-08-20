import { sma, rsi, macd, bollinger } from './indicators.js';
import { getState, setTFIndicators, setTFSignal } from './state.js';

export interface StrategyConfig {
  smaFast: number;
  smaSlow: number;
  rsiPeriod: number;
  macdFast: number; macdSlow: number; macdSignal: number;
  bbPeriod: number; bbStd: number;
  timeframes: number[]; // in minutes
}

export function recompute(symbol: string, cfg: StrategyConfig) {
  const s = getState(symbol);
  for (const tf of cfg.timeframes) {
    const tfs = s.tfs.get(String(tf));
    if (!tfs || tfs.candles.length < Math.max(cfg.smaSlow, cfg.bbPeriod, cfg.macdSlow + cfg.macdSignal)) continue;
    const closes = tfs.candles.map(c => c.close);

    const f = sma(closes, cfg.smaFast);
    const sl = sma(closes, cfg.smaSlow);
    const r = rsi(closes, cfg.rsiPeriod);
    const { macd: m, signal: ms, hist } = macd(closes, cfg.macdFast, cfg.macdSlow, cfg.macdSignal);
    const { mid, upper, lower } = bollinger(closes, cfg.bbPeriod, cfg.bbStd);

    setTFIndicators(symbol, tf, {
      [`SMA${cfg.smaFast}`]: f,
      [`SMA${cfg.smaSlow}`]: sl,
      [`RSI${cfg.rsiPeriod}`]: r,
      MACD: m,
      MACDsig: ms,
      MACDhist: hist,
      BBmid: mid,
      BBupper: upper,
      BBlower: lower,
    });

    // --- Strategy Logic ---
    const lastClose = closes[closes.length - 1];
    const reasons: string[] = [];
    let buySignals = 0;
    let sellSignals = 0;

    // SMA Crossover
    if (f && sl) {
      if (f > sl) {
        buySignals++;
        reasons.push(`SMA(${cfg.smaFast}) > SMA(${cfg.smaSlow})`);
      } else {
        sellSignals++;
        reasons.push(`SMA(${cfg.smaFast}) < SMA(${cfg.smaSlow})`);
      }
    }

    // RSI
    if (r) {
      if (r < 30) {
        buySignals++;
        reasons.push(`RSI (${r.toFixed(1)}) is oversold`);
      }
      if (r > 70) {
        sellSignals++;
        reasons.push(`RSI (${r.toFixed(1)}) is overbought`);
      }
    }

    // MACD
    if (hist && hist > 0) {
      const prevHist = macd(closes.slice(0, -1), cfg.macdFast, cfg.macdSlow, cfg.macdSignal).hist;
      if (prevHist !== undefined && prevHist <= 0) {
        buySignals++;
        reasons.push(`MACD crossed bullish`);
      }
    } else if (hist && hist < 0) {
      const prevHist = macd(closes.slice(0, -1), cfg.macdFast, cfg.macdSlow, cfg.macdSignal).hist;
      if (prevHist !== undefined && prevHist >= 0) {
        sellSignals++;
        reasons.push(`MACD crossed bearish`);
      }
    }

    // Bollinger Bands
    if (lower && lastClose < lower) {
      buySignals++;
      reasons.push(`Price below lower BB`);
    }
    if (upper && lastClose > upper) {
      sellSignals++;
      reasons.push(`Price above upper BB`);
    }

    let action: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
    // Simple majority vote, with a threshold
    if (buySignals > sellSignals && buySignals >= 2) {
      action = 'BUY';
    } else if (sellSignals > buySignals && sellSignals >= 2) {
      action = 'SELL';
    }

    if (reasons.length > 0) {
      setTFSignal(symbol, tf, {
        action,
        reasons,
        at: tfs.candles[tfs.candles.length - 1].end,
        risk: (lower && upper) ? { stop: lower, take: upper } : undefined,
      });
    } else {
      setTFSignal(symbol, tf, undefined); // Clear signal
    }
  }
}
