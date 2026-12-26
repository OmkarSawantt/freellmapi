import { createHash } from 'node:crypto';
import type { Db } from '../types.js';

import type { Db } from '../types.js';

export async function up(_db: Db): Promise<void> {
  // Legacy SQLite migration; no-op against MongoDB (collections are created
  // lazily by the driver). Data was already migrated when this ran on SQLite.
  return;
}

export async function down(_db: Db): Promise<void> {
  // Not reversible against MongoDB; the equivalent down was a no-op on SQLite
  // once rows were backfilled. Keep as a no-op here.
  return;
}

