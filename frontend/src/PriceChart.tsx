import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  start: number;
  end: number;
}

interface PriceChartProps {
  candles: Candle[];
}

const PriceChart = ({ candles }: PriceChartProps) => {
  if (!candles || candles.length === 0) {
    return <p>No candle data available to display chart.</p>;
  }

  const chartData = {
    labels: candles.map(c => new Date(c.start).toLocaleTimeString()),
    datasets: [
      {
        label: 'Close Price',
        data: candles.map(c => c.close),
        borderColor: 'rgb(75, 192, 192)',
        tension: 0.1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: '5-Minute Candles',
      },
    },
  };

  return <Line options={options} data={chartData} />;
};

export default PriceChart;
