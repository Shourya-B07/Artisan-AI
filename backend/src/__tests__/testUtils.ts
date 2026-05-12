import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongo: MongoMemoryServer | null = null;

export async function startTestDb(): Promise<string> {
  mongo = await MongoMemoryServer.create();
  return mongo.getUri();
}

export async function stopTestDb(): Promise<void> {
  try {
    await mongoose.connection.close();
  } catch {
    // ignore
  }
  if (mongo) {
    await mongo.stop();
    mongo = null;
  }
}

