import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const settingsDirectory = process.env.CODEX_ZH_CONFIG_DIR ||
  join(process.env.LOCALAPPDATA || homedir(), 'codex-zh');
const settingsFile = join(settingsDirectory, 'settings.json');
const languages = new Set(['zh-CN', 'en']);

export function isLanguage(value) {
  return languages.has(value);
}

export function readLanguage() {
  try {
    const language = JSON.parse(readFileSync(settingsFile, 'utf8'))?.language;
    if (isLanguage(language)) return language;
  } catch (error) {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
  }
  return 'zh-CN';
}

export function saveLanguage(language) {
  mkdirSync(settingsDirectory, { recursive: true });
  const temporary = join(settingsDirectory, `settings.${process.pid}.tmp`);
  writeFileSync(temporary, `${JSON.stringify({ language })}\n`, 'utf8');
  renameSync(temporary, settingsFile);
}
