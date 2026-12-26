import crypto from 'crypto';
import { getDb, getUnifiedApiKey } from '../db/index.js';
import { timingSafeStringEqual } from '../routes/proxy.js';

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export interface UrlTokenRow {
  id: number;
  label: string;
  tokenPrefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export async function listUrlTokens(): Promise<UrlTokenRow[]> {
  const db = getDb();
  const rows = await db.collection('url_tokens').find({}).sort({ id: -1 }).toArray() as Array<{
    id: number;
    label: string;
    token_prefix: string;
    created_at: string;
    last_used_at: string | null;
    revoked_at: string | null;
  }>;
  return rows.map(row => ({
    id: row.id,
    label: row.label,
    tokenPrefix: row.token_prefix,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    revokedAt: row.revoked_at,
  }));
}

export async function mintUrlToken(label: string): Promise<UrlTokenRow & { token: string }> {
  const token = `flmurl_${crypto.randomBytes(24).toString('base64url')}`;
  const prefix = `${token.slice(0, 12)}…`;
  const db = getDb();
  await db.collection('url_tokens').insertOne({
    token_hash: hashToken(token),
    label: label.trim(),
    token_prefix: prefix,
    created_at: new Date().toISOString(),
    last_used_at: null,
    revoked_at: null,
  });
  const rows = await listUrlTokens();
  const row = rows.find(entry => entry.tokenPrefix === prefix)!;
  return { ...row, token };
}

export async function revokeUrlToken(id: number): Promise<boolean> {
  const db = getDb();
  const result = await db.collection('url_tokens').updateOne(
    { id, revoked_at: null },
    { $set: { revoked_at: new Date().toISOString() } }
  );
  return result.matchedCount > 0;
}

export async function validateUrlToken(token: string): Promise<boolean> {
  if (!token || timingSafeStringEqual(token, getUnifiedApiKey())) {
    if (token) {
      console.warn('[URL tokens] Rejected a raw unified API key in a tokenized URL');
    }
    return false;
  }
  const hash = hashToken(token);
  const db = getDb();
  const row = await db.collection('url_tokens').findOne({ token_hash: hash, revoked_at: null }) as { id: number } | null;
  if (!row) return false;
  await db.collection('url_tokens').updateOne(
    { id: row.id },
    { $set: { last_used_at: new Date().toISOString() } }
  );
  return true;
}
