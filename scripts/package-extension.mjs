import { mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const dist = resolve(root, 'dnt.extension', 'dist');
const outputDirectory = resolve(root, 'artifacts');
const output = resolve(outputDirectory, 'diid-news-tracker-extension.zip');
mkdirSync(outputDirectory, { recursive: true });
rmSync(output, { force: true });

const result =
  process.platform === 'win32'
    ? spawnSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          `Compress-Archive -Path '${dist.replaceAll("'", "''")}\\*' -DestinationPath '${output.replaceAll("'", "''")}' -CompressionLevel Optimal`,
        ],
        { stdio: 'inherit' },
      )
    : spawnSync('zip', ['-q', '-r', output, '.'], { cwd: dist, stdio: 'inherit' });
if (result.status !== 0) throw new Error('Extension packaging failed');
console.log(output);
