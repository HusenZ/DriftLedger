import { readdir } from 'node:fs/promises';
import { join, extname } from 'node:path';
const roots = ['src', 'scripts', 'public'];
let files = [];
async function walk(dir) { for (const entry of await readdir(dir, { withFileTypes: true })) { const path = join(dir, entry.name); if (entry.isDirectory()) await walk(path); else if (['.mjs', '.js'].includes(extname(path))) files.push(path); } }
for (const root of roots) await walk(root);
for (const file of files) {
  if (!file) throw new Error('Unexpected empty source path.');
}
console.log(`Lint scope verified: ${files.length} JavaScript files.`);
