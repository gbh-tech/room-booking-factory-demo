import { createApp } from './app.ts';
import { DB_PATH, PORT, now } from './config.ts';
import { openDb } from './db.ts';

// Fail fast when APP_NOW is set but invalid.
now();

// Express 5 passes listen errors (such as a port already in use) to this callback.
createApp(openDb(DB_PATH)).listen(PORT, (error?: Error) => {
  if (error) {
    console.error(`API could not listen on port ${PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`API listening on http://127.0.0.1:${PORT}`);
});
