import { MongoClient, Db as MongoDb, Collection, type Document } from 'mongodb';
import { initEncryptionKey, isEncryptionKeyInitialized, probeStoredSecrets } from '../lib/crypto.js';
import type { Db } from './types.js';

let db: Db;
let mongoClient: MongoClient;

export async function connectDb(uri: string): Promise<Db> {
  mongoClient = new MongoClient(uri);
  await mongoClient.connect();
  const mongoDb = mongoClient.db();

  db = {
    collection: <T extends Document>(name: string) => mongoDb.collection(name) as unknown as Collection<T>,
    mongoDb,
    close: async () => {
      await mongoClient.close();
    }
  };

  console.log('MongoDB connected');
  return db;
}

export function getDb(): Db {
  if (!db) {
    throw new Error('Database not initialized. Call connectDb() first.');
  }
  return db;
}

export async function initDb(uri: string): Promise<Db> {
  const db = await connectDb(uri);

  // Re-run any needed initialization, encryption, or idempotent setup
  if (!isEncryptionKeyInitialized()) initEncryptionKey(db as any);

  // Probe secrets
  probeStoredSecrets(db as any);

  return db;
}

interface Setting { _id: string; value: string }

export async function getSetting(key: string): Promise<string | undefined> {
  const db = getDb();
  const setting = await db.collection<Setting>('settings').findOne({ _id: key });
  return setting?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = getDb();
  await db.collection<Setting>('settings').updateOne(
    { _id: key },
    { $set: { value } },
    { upsert: true }
  );
}

export async function getUnifiedApiKey(): Promise<string> {
  const db = getDb();
  const setting = await db.collection<Setting>('settings').findOne({ _id: 'unified_api_key' });
  return setting?.value as string;
}

export async function regenerateUnifiedKey(): Promise<string> {
  const db = getDb();
  const key = `freellmapi-${require('crypto').randomBytes(24).toString('hex')}`;
  await db.collection<Setting>('settings').updateOne(
    { _id: 'unified_api_key' },
    { $set: { value: key } },
    { upsert: true }
  );
  return key;
}
