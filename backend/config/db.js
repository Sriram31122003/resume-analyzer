const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { exec } = require('child_process');

let listenersAttached = false;

const isLocalMongoUri = (uri = '') =>
  /^mongodb:\/\/(127\.0\.0\.1|localhost)/i.test(uri.trim());

/**
 * Attempt to start the local Windows MongoDB service when a local URI is used.
 */
const tryStartLocalMongoService = () =>
  new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(false);
    exec('net start MongoDB', { timeout: 8000 }, (err) => {
      if (!err) {
        console.log('Local MongoDB Windows service started automatically.');
        return resolve(true);
      }
      resolve(false);
    });
  });

const attachConnectionListeners = (retryDelayMs) => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('disconnected', () => {
    console.warn(`MongoDB disconnected. Auto-reconnecting in ${retryDelayMs / 1000}s...`);
  });

  mongoose.connection.on('reconnected', () => {
    console.log(`MongoDB reconnected: ${mongoose.connection.host}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB connection error: ${err.message}`);
  });
};

/**
 * Connect to MongoDB automatically on startup.
 * When retry=true (used by server.js), keeps retrying instead of crashing on transient failures.
 */
const connectDB = async ({ retry = false, retryDelayMs = 5000 } = {}) => {
  if (!process.env.MONGO_URI) {
    dotenv.config({ path: path.resolve(__dirname, '../../.env') });
  }
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('MONGO_URI is missing in .env');
    process.exit(1);
  }

  attachConnectionListeners(retryDelayMs);

  let triedLocalStart = false;

  while (true) {
    try {
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 15000,
      });
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      return conn;
    } catch (error) {
      console.error(`MongoDB connection failed: ${error.message}`);

      if (!triedLocalStart && isLocalMongoUri(mongoUri)) {
        triedLocalStart = true;
        await tryStartLocalMongoService();
      }

      if (!retry) {
        process.exit(1);
      }

      console.log(`Retrying MongoDB connection in ${retryDelayMs / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
};

module.exports = connectDB;
