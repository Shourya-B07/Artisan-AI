import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { logger } from '../utils/logger';

let mongod: MongoMemoryServer | null = null;

export const connectDB = async (): Promise<void> => {
  let mongoURI = process.env.MONGODB_URI;

  if (!mongoURI) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'MONGODB_URI environment variable is not set. Please configure it before starting the server.'
      );
    }
    
    logger.info('⚠️ MONGODB_URI not found. Starting in-memory database for development...');
    mongod = await MongoMemoryServer.create();
    mongoURI = mongod.getUri();
    logger.info(`🚀 In-memory MongoDB started at: ${mongoURI}`);
  }

  const options = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000, // 10 s — fail fast on startup
    socketTimeoutMS: 45000,
  } as const;

  // bufferCommands=false ensures Mongoose operations throw immediately if
  // the connection drops rather than queuing indefinitely.
  mongoose.set('bufferCommands', false);

  try {
    await mongoose.connect(mongoURI, options);
    logger.info('📦 MongoDB connected successfully');
  } catch (err) {
    logger.error('❌ MongoDB connection error:', err);
    throw err;
  }

  mongoose.connection.on('connected', () => logger.info('Mongoose: connection open'));
  mongoose.connection.on('error', (err) => logger.error('Mongoose: connection error', err));
  mongoose.connection.on('disconnected', () => logger.warn('Mongoose: connection disconnected'));

  process.on('SIGINT', async () => {
    await mongoose.connection.close();
    if (mongod) {
      await mongod.stop();
      logger.info('In-memory MongoDB stopped');
    }
    logger.info('Mongoose: connection closed via SIGINT');
    process.exit(0);
  });
};

/** True only while Mongoose is fully connected (readyState === 1). */
export const isMongoConnected = (): boolean =>
  mongoose.connection.readyState === 1;

