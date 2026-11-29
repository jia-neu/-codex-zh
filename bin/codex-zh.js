#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createInputHandler } from '../src/input.js';
import { codexVersion, findCodex } from '../src/codex.js';
import { isLanguage, readLanguage, saveLanguage } from '../src/preferences.js';
import { createTranslator } from '../src/translate.js';

const verifiedVersions = new Set(['0.172.0']);

function help() {
  console.log('codex-zh [--lang zh-CN|en] [--] [Codex 参数]\n' +
    'codex-zh doctor  查看 Codex CLI 版本和验证状态\n' +
    'Ctrl+]  在会话中切换界面语言，后续重绘使用所选语言。\n' +
    '使用 codex-zh -- doctor 运行 Codex 自带的检查。');
}

function doctor(executable, language) {
  const banner = codexVersion(executable);
  const version = banner.split(/\s+/).at(-1);
  console.log(`Codex CLI：${banner}\n路径：${executable}\n语言：${language}`);
  console.log(verifiedVersions.has(version)
    ? '兼容状态：已验证基础终端交互。'
    : '兼容状态：此版本未验证。未识别的界面文本会用英文显示。');
}

async function startInteractive(executable, args, initialLanguage) {
  const { spawn } = await import('node-pty');
  const input = process.stdin;
  const output = process.stdout;
  const size = () => [Math.max(1, output.columns || 80), Math.max(1, output.rows || 24)];
  const [cols, rows] = size();
  const terminalName = !process.env.TERM || process.env.TERM === 'dumb'
    ? 'xterm-256color' : process.env.TERM;
  const terminal = spawn(executable, args, {
    name: terminalName,
    useConptyDll: true,
    cols,
    rows,
    cwd: process.cwd(),
    env: { ...process.env, TERM: terminalName },
  });

  let language = initialLanguage;
  let writeError;
  let buffer = '';
  let timer;
  let closed = false;
  const translator = createTranslator(() => language, size);
  const originallyRaw = input.isRaw;

  function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (buffer) output.write(translator.write(buffer));
    buffer = '';
  }

  function receive(data) {
    buffer += data;
    if (buffer.length >= 64_000) flush();
    else timer ??= setTimeout(flush, 12);
  }

  const keyboard = createInputHandler((data) => {
    if (closed) return;
    translator.observeInput(data);
    terminal.write(data);
  }, () => {
    flush();
    language = language === 'zh-CN' ? 'en' : 'zh-CN';
    output.write(translator.write(''));
    try {
      saveLanguage(language);
      writeError = undefined;
    } catch (error) {
      writeError = error;
    }
  });

  function resize() {
    if (closed) return;
    try {
      terminal.resize(...size());
    } catch (error) {
      if (error.message !== 'Cannot resize a pty that has already exited') throw error;
    }
  }

  function shutDown() {
    if (closed) return;
    closed = true;
    keyboard.flush();
    flush();
    output.write(translator.finish());
    input.removeListener('data', keyboard.write);
    output.removeListener('resize', resize);
    input.setRawMode(originallyRaw);
    input.pause();
    input.unref();
    if (writeError) process.stderr.write(`\ncodex-zh：语言设置未能保存（${writeError.code || '未知错误'}）。\n`);
  }

  const exitCode = await new Promise((resolve, reject) => {
    terminal.onData(receive);
    terminal.onExit(({ exitCode }) => {
      shutDown();
      resolve(exitCode);
    });
    try {
      input.setRawMode(true);
      input.setEncoding('utf8');
      input.on('data', keyboard.write);
      output.on('resize', resize);
    } catch (error) {
      terminal.kill();
      reject(error);
    }
  });

  await Promise.all([output, process.stderr].map((stream) => new Promise((resolve) => stream.write('', resolve))));
  // Release the Windows console even if a native ConPTY handle stays referenced.
  process.exit(exitCode);
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--help') return help();
  if (process.platform !== 'win32') throw new Error('当前版本支持 Windows。');

  let selected;
  if (args[0] === '--lang') {
    selected = args[1];
    if (!isLanguage(selected)) throw new Error('--lang 可选值为 zh-CN 或 en。');
    args.splice(0, 2);
  }
  const executable = findCodex();
  const language = selected || readLanguage();
  if (selected) saveLanguage(selected);
  if (args[0] === 'doctor') return doctor(executable, language);
  if (args[0] === '--') args.shift();

  if (!process.stdin.isTTY || !process.stdout.isTTY ||
    args.includes('--version') || args.includes('--help') || args[0] === 'exec') {
    const result = spawnSync(executable, args, { stdio: 'inherit' });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
    return;
  }
  await startInteractive(executable, args, language);
}

main().catch((error) => {
  process.stderr.write(`codex-zh：${error.message}\n`);
  process.exitCode = 1;
});
