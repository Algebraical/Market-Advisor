import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { snapshot } from './state.js';

// Since we are in an ES module, __dirname is not available.
// We can create it using the import.meta.url.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function startServer(port: number) {
  const app = express();

  // API endpoint to get the latest signals and data
  app.get('/signals', (req, res) => {
    res.json(snapshot());
  });

  // --- Serve the built React frontend ---
  const frontendDistPath = path.resolve(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(frontendDistPath));

  // For any other request, serve the index.html file so client-side routing can work.
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });

  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
    console.log('Serving frontend from:', frontendDistPath);
  });

  return app;
}
