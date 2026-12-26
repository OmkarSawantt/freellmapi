import { Db as MongoDb, Collection, Document } from 'mongodb';

export interface Db {
  collection<T extends Document = Document>(name: string): Collection<T>;
  mongoDb: MongoDb;
  close(): Promise<void>;
}
