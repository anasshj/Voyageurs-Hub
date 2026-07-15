import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

if (process.platform !== 'win32') {
  process.exit(0);
}

const viteConfigPath = join(process.cwd(), 'node_modules', 'vite', 'dist', 'node', 'chunks', 'config.js');

if (!existsSync(viteConfigPath)) {
  process.exit(0);
}

const source = readFileSync(viteConfigPath, 'utf8');
const marker = 'exec("net use", (error$1, stdout) => {';
const replacement = 'safeRealpathSync = fs.realpathSync.native;\n\treturn;\n\t' + marker;

if (source.includes(replacement)) {
  process.exit(0);
}

if (!source.includes(marker)) {
  process.exit(0);
}

writeFileSync(viteConfigPath, source.replace(marker, replacement));
