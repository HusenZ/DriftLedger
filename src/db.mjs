import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = dirname(fileURLToPath(import.meta.url));
const migration = readFileSync(join(root, '../db/migrations/001_initial.sql'), 'utf8');

export function openDatabase(filename = join(root, '../data/driftledger.sqlite')) {
  mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(migration);
  return db;
}
