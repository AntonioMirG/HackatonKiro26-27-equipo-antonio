import { loadConfig, loadDotenv } from './config.js';
import { openDatabase } from './db/connection.js';
import { createApp } from './app.js';

loadDotenv();

let config;
try {
  config = loadConfig();
} catch (err) {
  // Mensaje claro y sin valores de otras variables (req. 13.10).
  console.error(err.message);
  process.exit(1);
}

const db = openDatabase(config.dbPath);
const app = createApp({ config, db });

app.listen(config.port, () => {
  console.log(`API de donaciones escuchando en el puerto ${config.port}`);
});