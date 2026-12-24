import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGET_DIRS = ['bin', 'src', 'scripts', 'tests'];

/**
 * Recursively collect all .mts, .mjs and .js files under a directory.
 */
function collectJsFiles(dir: string, out: string[]) {
  if (!existsSync(dir)) return;
  const entries = readdirSync(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectJsFiles(fullPath, out);
    } else if (entry.isFile() && /\.(?:mts|mjs|js)$/.test(entry.name)) {
      out.push(fullPath);
    }
  }
}

const files: string[] = [];
for (const relDir of TARGET_DIRS) {
  collectJsFiles(path.join(ROOT_DIR, relDir), files);
}

for (const file of files) {
  if (file.endsWith('.mts')) {
    // Node 24's --check refuses types, so check the code that is left without them.
    const input = stripTypeScriptTypes(readFileSync(file, 'utf8'), { sourceUrl: file });
    try {
      execFileSync(process.execPath, ['--check', '--input-type=module', '-'], { input, stdio: ['pipe', 'inherit', 'inherit'] });
    } catch (err) {
      // Node only knows this code as [stdin].
      console.error(`Lint failed in ${file}`);
      throw err;
    }
    continue;
  }
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

console.log(`Lint passed (${files.length} files checked).`);
