// Migration: <short description>
// Created: <YYYY-MM-DD>
//
// DOWN: <reversible | irreversible - reason>

import type { Db } from '../types.js';

export async function up(_db: Db): Promise<void> {
  // your MongoDB operations here
  return;
}

export async function down(_db: Db): Promise<void> {
  // If reversible:
  return;

  // If irreversible:
  // throw new Error('irreversible migration: <reason>');
}
