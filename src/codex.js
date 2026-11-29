import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, isAbsolute, join } from 'node:path';

const nativeTargets = {
  x64: 'x86_64-pc-windows-msvc',
  arm64: 'aarch64-pc-windows-msvc',
};

export function findCodex() {
  for (const entry of (process.env.PATH || '').split(delimiter)) {
    const directory = entry.trim().replace(/^"|"$/g, '');
    if (!isAbsolute(directory)) continue;
    const executable = join(directory, 'codex.exe');
    if (existsSync(executable)) return executable;
    if (!nativeTargets[process.arch] || !existsSync(join(directory, 'codex.cmd'))) continue;

    const npmRoot = join(directory, 'node_modules', '@openai');
    const platformPackage = `codex-win32-${process.arch}`;
    const binary = join('vendor', nativeTargets[process.arch], 'bin', 'codex.exe');
    for (const path of [
      join(npmRoot, 'codex', 'node_modules', '@openai', platformPackage, binary),
      join(npmRoot, platformPackage, binary),
      join(npmRoot, 'codex', binary),
    ]) {
      if (existsSync(path)) return path;
    }
  }

  throw new Error('未在 PATH 中找到 Codex CLI。请检查独立版或 npm 版的安装位置。');
}

export function codexVersion(executable) {
  return execFileSync(executable, ['--version'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 5000,
    windowsHide: true,
  }).trim();
}
