import { Db as MongoDb, Collection } from 'mongodb';

export interface Db {
  collection<T>(name: string): Collection<T>;
  mongoDb: MongoDb;
  close(): Promise<void>;
}
