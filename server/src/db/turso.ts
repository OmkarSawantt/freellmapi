import { createRequire } from 'node:module';
import type { Db, DbStatement } from './types.js';

const runtimeRequire = createRequire(import.meta.url);

/** Turso manages these itself and rejects them over a remote connection. */
const LOCAL_ONLY_PRAGMA = /^\s*(journal_mode|synchronous|busy_timeout|wal_checkpoint|locking_mode)\b/i;

/** The server closes an idle stream, which leaves the client handle unusable. */
const DEAD_STREAM = /stream not found|stream.*expired|STREAM_EXPIRED|invalid baton|connection (closed|reset)/i;

/** Quoted text and comments (kept as they are), or a named parameter. */
const TOKEN = /('(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?\*\/)|[@:$]([A-Za-z_]\w*)/g;

/** Remote libsql cannot bind named parameters, so rewrite them to `?`. */
function compile(source: string) {
  const names: string[] = [];
  const sql = source.replace(TOKEN, (match, skipped, name) => {
    if (skipped) return match;
    names.push(name);
    return '?';
  });
  const bind = (params: unknown[]): unknown[] => {
    const named = names.length ? (params[0] as Record<string, unknown>) : null;
    const values = named
      ? names.map(name => {
          if (!(name in named)) throw new RangeError(`Missing named parameter "${name}"`);
          return named[name];
        })
      : params;
    // libsql crashes the whole process on a boolean.
    return values.map(value => (typeof value === 'boolean' ? Number(value) : value));
  };
  return { sql, bind };
}

/** Turso (remote libSQL) behind the same synchronous interface as better-sqlite3. */
export function tursoDb(url: string, authToken: string | undefined): Db {
  const Database = runtimeRequire('libsql') as new (url: string, opts: object) => any;
  const open = () => {
    const connection = new Database(url, { authToken });
    connection.exec('PRAGMA foreign_keys = ON');
    return connection;
  };
  let raw = open();
  let depth = 0;

  /** Reconnect and retry once. Never inside a transaction: its earlier writes are gone. */
  function withRetry<T>(work: () => T): T {
    try {
      return work();
    } catch (error) {
      if (depth > 0 || !DEAD_STREAM.test(String((error as Error)?.message))) throw error;
      raw = open();
      return work();
    }
  }

  // libsql adds a `_metadata` field to get() rows; better-sqlite3 does not.
  const clean = (row: any) => {
    if (row && typeof row === 'object') delete row._metadata;
    return row;
  };

  const prepare = (source: string): DbStatement => {
    const { sql, bind } = compile(source);
    // An array argument keeps a lone null or object from being read as named parameters.
    return {
      get: (...params) => withRetry(() => clean(raw.prepare(sql).get(bind(params)))),
      all: (...params) => withRetry(() => raw.prepare(sql).all(bind(params))),
      run: (...params) => withRetry(() => raw.prepare(sql).run(bind(params))),
    };
  };

  return {
    prepare,
    // Turso has no temporary tables. The one migration using them drops them itself.
    exec: (sql) => withRetry(() => { raw.exec(sql.replace(/\bCREATE TEMP TABLE\b/gi, 'CREATE TABLE')); }),
    pragma: (source) => {
      if (LOCAL_ONLY_PRAGMA.test(source)) return [];
      return withRetry(() => raw.prepare(`PRAGMA ${source}`).all());
    },
    close: () => raw.close(),
    transaction: <F extends (...args: any[]) => unknown>(fn: F): F => {
      const wrapped = function (this: unknown, ...args: Parameters<F>) {
        const savepoint = `tx_${depth}`;
        const outermost = depth === 0;
        if (outermost) withRetry(() => { raw.exec('BEGIN'); });
        else raw.exec(`SAVEPOINT ${savepoint}`);
        depth += 1;
        try {
          const result = fn.apply(this, args);
          raw.exec(outermost ? 'COMMIT' : `RELEASE ${savepoint}`);
          return result;
        } catch (error) {
          try {
            raw.exec(outermost ? 'ROLLBACK' : `ROLLBACK TO ${savepoint}; RELEASE ${savepoint}`);
          } catch {
            // Keep the original error.
          }
          throw error;
        } finally {
          depth -= 1;
        }
      };
      return wrapped as F;
    },
  };
}
