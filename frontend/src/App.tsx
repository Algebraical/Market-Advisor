import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import PriceChart from './PriceChart';

// Define types for the data we expect from the backend
interface Signal {
  action: 'BUY' | 'SELL' | 'HOLD';
  reasons: string[];
  at: number;
}

interface TFState {
  candles: any[]; // Define a proper Candle type later if needed
  indicators?: Record<string, number | undefined>;
  signal?: Signal;
}

interface SymbolState {
  symbol: string;
  state: {
    prices: number[];
    timestamps: number[];
    tfs: Record<string, TFState>; // Keyed by timeframe string "1", "5", "60"
  };
}

function App() {
  const [data, setData] = useState<SymbolState[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const response = await axios.get('/signals');
      setData(response.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to fetch data from the server. Is the backend running?');
    }
  };

  useEffect(() => {
    fetchData(); // Fetch data on initial render
    const interval = setInterval(fetchData, 5000); // Poll every 5 seconds
    return () => clearInterval(interval); // Cleanup on unmount
  }, []);

  // For now, let's just display the first symbol's data
  const firstSymbol = data.length > 0 ? data[0] : null;

  return (
    <div className="App">
      <header className="App-header">
        <h1>Market Insight Dashboard</h1>
      </header>
      <main>
        {error && <p className="error">{error}</p>}
        {!firstSymbol && !error && <p>Loading data...</p>}
        {firstSymbol && (
          <>
            <div className="chart-container">
              <h2>Price Chart ({firstSymbol.symbol})</h2>
              <PriceChart candles={firstSymbol.state.tfs['5']?.candles || []} />
            </div>
            <div className="signals-container">
              <h2>Trading Signals ({firstSymbol.symbol})</h2>
              {Object.entries(firstSymbol.state.tfs).map(([tf, tfState]) => (
                <div key={tf} className="signal-card">
                  <h3>Timeframe: {tf}m</h3>
                  {tfState.signal ? (
                    <div>
                      <p className={`signal-${tfState.signal.action.toLowerCase()}`}>
                        <strong>Action:</strong> {tfState.signal.action}
                      </p>
                      <p><strong>Reasons:</strong></p>
                      <ul>
                        {tfState.signal.reasons.map((reason, i) => <li key={i}>{reason}</li>)}
                      </ul>
                    </div>
                  ) : <p>No signal.</p>}
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default App
