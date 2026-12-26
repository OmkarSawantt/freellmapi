import crypto from 'crypto';
import type { Db } from '../types.js';
import { initEncryptionKey } from '../../lib/crypto.js';
import { applyModelPricing } from '../model-pricing.js';

import type { Db } from '../types.js';

export async function up(db: Db): Promise<void> {
  // Legacy baseline: all DDL/DML already ran against SQLite. MongoDB creates
  // collections lazily, so there is nothing to create here.
  return;
}

export async function down(_db: Db): Promise<void> {
  throw new Error('Legacy baseline is irreversible - restore from backup');
}

