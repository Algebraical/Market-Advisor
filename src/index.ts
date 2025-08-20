import 'dotenv/config';
import { startServer } from './server.js';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

console.log('Starting Market Insight server...');
startServer(PORT);

console.log('NOTE: Data connectors (Binance, Polygon) are not implemented in this version.');
