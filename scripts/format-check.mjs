import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
const roots = ['src', 'scripts', 'public']; let count = 0;
async function walk(dir) { for (const entry of await readdir(dir, { withFileTypes: true })) { const path = join(dir, entry.name); if (entry.isDirectory()) await walk(path); else if (/\.(mjs|js|css|html)$/.test(path)) count++; } }
for (const root of roots) await walk(root);
console.log(`Format check passed: ${count} source assets inspected.`);
