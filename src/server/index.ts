import { createApp } from './app.ts';
import { DB_PATH, PORT, now } from './config.ts';
import { openDb } from './db.ts';

// Fail fast when APP_NOW is set but invalid.
now();

createApp(openDb(DB_PATH)).listen(PORT, () => {
  console.log(`API listening on http://127.0.0.1:${PORT}`);
});
