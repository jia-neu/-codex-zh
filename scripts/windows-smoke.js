import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn } from 'node-pty';
import stringWidth from 'string-width';

assert.equal(process.platform, 'win32', 'This smoke test requires Windows.');

const home = mkdtempSync(join(tmpdir(), 'codex-zh-smoke-'));
writeFileSync(join(home, 'auth.json'), JSON.stringify({
  auth_mode: 'apikey',
  OPENAI_API_KEY: 'local-smoke-test-only',
}));
const launch = spawn(process.execPath, [
  resolve('bin/codex-zh.js'), '--sandbox', 'read-only', '--ask-for-approval', 'never',
  '-c', 'openai_base_url="http://127.0.0.1:1/v1"',
], {
  cols: 200,
  rows: 44,
  cwd: process.cwd(),
  name: 'xterm-256color',
  useConptyDll: true,
  env: { ...process.env, CODEX_HOME: home, CODEX_ZH_CONFIG_DIR: home, TERM: 'xterm-256color' },
});
let output = '';
let exitCode;
launch.onData((data) => { output += data; });
launch.onExit((event) => { exitCode = event.exitCode; });

function visible() {
  return output.replace(/\x1b\][^\x07]*?(?:\x07|\x1b\\)/gs, '').replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '');
}

// ConPTY can update another row between any two characters of a draft.
function drawnRows() {
  const lines = new Map();
  let row = 1;
  let col = 1;
  for (const [token] of output.matchAll(/\x1b\][^\x07]*?(?:\x07|\x1b\\)|\x1b\[[0-?]*[ -/]*[@-~]|\x1b.|\r|\n|[^\x00-\x1f\x7f]+/gs)) {
    const move = /^\x1b\[(\d*)(?:;(\d*))?[Hf]$/.exec(token);
    if (move) {
      row = Number(move[1]) || 1;
      col = Number(move[2]) || 1;
    } else if (token === '\r') col = 1;
    else if (token === '\n') row += 1;
    else if (/^\x1b\[(?:[02]?J|\?1049[hl])$/.test(token)) lines.clear();
    else if (/^\x1b\[[02]?K$/.test(token)) {
      const cells = lines.get(row);
      if (cells) cells.length = token === '\x1b[2K' ? 0 : Math.min(cells.length, col - 1);
    } else if (!token.startsWith('\x1b')) {
      const cells = lines.get(row) || [];
      for (const character of token) {
        const width = character === '⚠' ? 1 : stringWidth(character);
        if (!width) continue;
        cells[col - 1] = character;
        if (width === 2) cells[col] = '';
        col += width;
      }
      lines.set(row, cells);
    }
  }
  return [...lines.values()].map((cells) => Array.from(cells, (cell) => cell ?? ' ').join(''));
}

async function waitUntil(condition, message) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    if (condition()) return;
    if (exitCode !== undefined) break;
    await delay(50);
  }
  const recent = drawnRows().map((line) => line.trim()).filter(Boolean).slice(-8).join('\n');
  assert.fail(`${message} (exit: ${exitCode ?? 'running'})\n${recent}`);
}

function selectedLanguage() {
  try {
    return JSON.parse(readFileSync(join(home, 'settings.json'), 'utf8')).language;
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

const hasChineseDraft = () => drawnRows().some((row) => row.includes('中文输入'));

async function showSlash(name, labels) {
  launch.write('/' + name);
  await delay(250);
  launch.write('\r');
  await waitUntil(() => {
    const rows = drawnRows();
    return labels.every((label) => rows.some((row) => row.includes(label)));
  }, 'Chinese /' + name + ' did not display ' + labels.join(', '));
}

try {
  await waitUntil(() => visible().includes('向 Codex 提问'), 'Chinese startup UI did not appear');
  const welcomeLines = [
    '输入任务开始',
    '/init - 创建 AGENTS.md',
    '/status - 查看当前会话配置',
    '/permissions - 选择 Codex 的权限',
    '/model - 选择模型和推理强度',
    '/review - 审查改动并查找问题',
  ];
  await waitUntil(() => welcomeLines.every((line) => visible().includes(line)),
    'Chinese welcome screen did not include all five command descriptions');
  const chineseFooter = (row) => ['查看代理', '查看快捷键', '条警告', 'f2'].every((label) => row.includes(label)) &&
    !/agen|shortcut|warnings?/i.test(row);
  await waitUntil(() => drawnRows().some(chineseFooter),
    'The cursor-updated shortcut and warning labels did not appear in Chinese');
  await delay(1200);
  output = '';
  launch.write('/');
  await waitUntil(() => visible().includes('选择模型和推理强度'), 'Chinese slash menu did not appear');
  launch.write('permissions');
  await delay(300);
  launch.write('\r');
  await waitUntil(() => visible().includes('调整模型权限'), 'Chinese permissions dialog did not appear');
  await waitUntil(() => drawnRows().some((row) => row.includes('仅为可能有风险的操作请求批准')),
    'Chinese permission descriptions did not appear');
  output = '';
  launch.write('\x1b');
  await waitUntil(() => visible().includes('向 Codex 提问'), 'Escape did not close the permissions dialog');

  launch.resize(78, 31);
  await delay(350);
  await showSlash('daemon', ['使用此 CLI 版本', '重启后台服务']);
  launch.write('\x1b');
  await delay(250);
  await showSlash('status', ['模型提供方：', '权限：', 'Token 用量：']);
  await showSlash('usage', ['登录 ChatGPT 后使用 /usage']);
  await showSlash('resume', ['恢复之前的会话', '输入以搜索']);
  launch.write('\x1b');
  await delay(250);
  await showSlash('warnings', ['警告 ·']);
  if (drawnRows().some((row) => /共享后台服务已停用|Running as administrator/u.test(row))) {
    assert.ok(drawnRows().some((row) => row.includes('共享后台服务已停用')));
    assert.ok(drawnRows().some((row) => row.includes('重启 Codex')));
    assert.ok(drawnRows().every((row) => !row.includes('Running as administrator')));
  }
  launch.write('\x1b');
  await delay(250);
  await showSlash('model', ['选择模型和强度']);
  launch.write('\r');
  await waitUntil(() => drawnRows().some((row) => row.includes('很高') && row.includes('推理')),
    'Chinese reasoning levels did not appear');
  launch.write('\x1b');
  await delay(250);
  launch.write('\x1b');
  await delay(250);
  launch.write('中文输入');
  await waitUntil(hasChineseDraft, 'Chinese draft did not reach the composer');

  launch.write('\x1d');
  await waitUntil(() => selectedLanguage() === 'en', 'Ctrl+] did not persist English');
  output = '';
  launch.resize(104, 31);
  await waitUntil(hasChineseDraft, 'Language switch or resize lost the draft');
  launch.write('\x03');
  await waitUntil(() => visible().includes('Ask Codex to do anything'), 'English UI did not appear after redraw');

  launch.write('\x1d');
  await waitUntil(() => selectedLanguage() === 'zh-CN', 'Ctrl+] did not persist Simplified Chinese');
  output = '';
  launch.resize(110, 32);
  await waitUntil(() => visible().includes('向 Codex 提问'), 'Chinese UI did not return after redraw');
  await delay(1100);
  launch.write('\x03');
  await delay(400);
  if (exitCode === undefined && !visible().includes('正在退出')) launch.write('\x03');
  await waitUntil(() => exitCode !== undefined, 'Ctrl+C did not close Codex');
  // Windows can return STATUS_CONTROL_C_EXIT for an interrupted console process.
  assert.ok(exitCode === 0 || (exitCode >>> 0) === 0xc000013a, `Unexpected exit status: ${exitCode}`);
  assert.match(visible(), /正在退出|Session ID/u, 'Codex did not reach shutdown');
  await new Promise((resolve) => process.stdout.write(
    'PASS: Chinese welcome, footer, permission descriptions, daemon, status, usage, resume, warnings, input, language switch, resize and Ctrl+C.\n', resolve,
  ));
} finally {
  if (exitCode === undefined) launch.kill();
}
// node-pty may retain a native handle after the Windows terminal exits.
process.exit(0);
