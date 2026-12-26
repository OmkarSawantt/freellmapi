import { createHash } from 'node:crypto';
import { getDb, getSetting, setSetting } from '../db/index.js';

// Reserve before dispatch, including ambiguous timeouts. This caps local usage,
// not activity on another installation or on the provider's own dashboard.
export async function reserveMonthlyCalls(provider: 'nyckel' | 'cloudinary', account: string, units: number) {
  const name = provider + '_usage_' + createHash('sha256').update(account).digest('hex');
  const month = new Date().toISOString().slice(0, 7);
  const limit = provider === 'nyckel' ? 100 : 50;
  const db = getDb();
  const row = await db.collection('settings').findOne({ _id: name });
  const existing = row?.value ?? '';
  const [period, count] = existing.split(':');
  const used = period === month ? Number(count) : 0;
  if (!Number.isSafeInteger(used) || used < 0 || used + units > limit) return false;
  await db.collection('settings').updateOne(
    { _id: name },
    { $set: { value: month + ':' + (used + units) } },
    { upsert: true }
  );
  return true;
}
