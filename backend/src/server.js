require('dotenv').config();
// PATEX API Server
const { createApp } = require('./app');
const { connectDb } = require('./config/db');

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

const port = Number(process.env.PORT) || 5000;
const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/patex_gms';

async function start() {
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is required. Copy backend/.env.example to backend/.env and set a secret.');
    process.exit(1);
  }
  await connectDb(uri);
  const app = createApp();
  app.listen(port, () => {
    console.log(`PATEX API listening on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start PATEX API', err);
  process.exit(1);
});
