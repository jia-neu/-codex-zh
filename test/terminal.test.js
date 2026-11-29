import assert from 'node:assert/strict';
import test from 'node:test';
import stringWidth from 'string-width';
import { createInputHandler } from '../src/input.js';
import { createTranslator } from '../src/translate.js';

test('translates fixed UI with identical terminal width and preserves control sequences', () => {
  let language = 'zh-CN';
  const translator = createTranslator(() => language);
  const line = '› \x1b[2mAsk Codex to do anything\x1b[22m\x1b[K';
  assert.match(translator.write(line), /^› \x1b\[2m向 Codex 提问 +\x1b\[22m\x1b\[K$/u);
  assert.equal(stringWidth(translator.write(line)), stringWidth(line));
  language = 'en';
  assert.equal(translator.write(line), line);
  language = 'zh-CN';
  assert.equal(translator.write(line).includes('向 Codex 提问'), true);
});

test('preserves split OSC and CSI sequences, file paths and unknown text', () => {
  const translator = createTranslator(() => 'zh-CN');
  assert.equal(translator.write('\x1b]0;C:\\Ask Codex to do'), '');
  assert.equal(translator.write(' anything\x07\x1b[2'), '\x1b]0;C:\\Ask Codex to do anything\x07');
  assert.equal(translator.write('mUnknown output\x1b[22m'), '\x1b[2mUnknown output\x1b[22m');
  const text = 'C:\\folder\\Select Model\r\n+ Ask Codex to do anything\r\n';
  assert.equal(translator.write(text), text);
});

test('translates the welcome descriptions emitted separately from their commands by ConPTY', () => {
  let language = 'zh-CN';
  const translator = createTranslator(() => language);
  const welcome = '\x1b[5;1H\x1b[2m  To get started, describe a task or try one of these commands:';
  const command = '\x1b[7;3H\x1b[22m/init\x1b[2m - create an AGENTS.md file with instructions for Codex';
  const end = '\x1b[0m\x1b[8;3H';
  assert.match(translator.write(welcome), /输入任务开始，或试试以下命令：/u);
  const translated = translator.write(command + end);
  assert.match(translated, /\x1b\[22m\/init\x1b\[2m - 创建 AGENTS\.md 文件/u);
  assert.equal(stringWidth(translated), stringWidth(command + end));
  translator.observeInput('\r');
  assert.equal(translator.write(command + end), command + end);
  language = 'en';
  assert.equal(translator.write(welcome + command + end), welcome + command + end);
});

test('translates quota warning rows with or without a warning symbol and preserves the values', () => {
  const translator = createTranslator(() => 'zh-CN');
  const weekly = '\x1b[13;1H\x1b[1m⚠ Heads up, you have less than 10% of your weekly limit left. Run /status for a breakdown.\x1b[22m';
  const hourly = '\x1b[15;1H⚠\x1b[1mHeads up, you have less than 25% of your 5h limit left. Run /status for a breakdown.\x1b[22m';
  assert.match(translator.write(weekly), /⚠ 注意：本周额度剩余不足 10%。输入 \/status/u);
  assert.match(translator.write(hourly), /⚠\x1b\[1m注意：5 小时额度剩余不足 25%。输入 \/status/u);
  assert.equal(stringWidth(translator.write(weekly + hourly)), stringWidth(weekly + hourly));
});

test('translates shortcuts after ConPTY reuses earlier cells and restores English on switch', () => {
  let language = 'zh-CN';
  const translator = createTranslator(() => language, () => [200, 44]);
  // Captured from Codex 0.172.0 on a 200-column Windows terminal.
  // The second draw reuses the "for" and "t" cells from the first draw.
  const cursor = '\x1b[41;3H';
  const first = '\x1b[?1049h\x1b[44;1H  \x1b[1m?\x1b[22m for shortcuts\x1b[0m' + cursor;
  const second = '\x1b[44;3H\x1b[1m←\x1b[44;9H\x1b[22magen\x1b[44;14Hs · \x1b[1m?\x1b[44;20H\x1b[22mfor\x1b[44;24Hshortcuts\x1b[0m' + cursor;
  assert.match(translator.write(first), /查看快捷键/u);
  const result = translator.write(second);
  assert.ok(result.indexOf('for shortcuts') < result.indexOf('agen'));
  assert.match(result, /\x1b\[44;5H(?:\x1b\[[\d;]*m)+查看代理  /u);
  assert.match(result, /\x1b\[44;20H(?:\x1b\[[\d;]*m)+查看快捷键   /u);
  assert.match(result, /\x1b\[41;3H(?:\x1b\[0m)+$/);
  assert.equal(translator.write('\x1b[?25h'), '\x1b[?25h');

  language = 'en';
  const restored = translator.write('');
  assert.match(restored, /for agents/u);
  assert.match(restored, /shortcuts/u);
  assert.doesNotMatch(restored, /查看/u);
  assert.equal(translator.write(second), second);
  language = 'zh-CN';
  assert.match(translator.write(''), /查看代理/u);
});

test('reconstructs partial quota and warning count updates in the lower status area', () => {
  const translator = createTranslator(() => 'zh-CN', () => [200, 44]);
  const cursor = '\x1b[41;3H';
  const startup = '\x1b[?1049h\x1b[38;140H\x1b[1;33m⚠ 5h limit: 10% left · resets at 18:46 · /status' +
    '\x1b[43;3H\x1b[2mGPT-6.2-Sol high fast · E:\\project\\day' +
    '\x1b[44;175H\x1b[0;33m⚠ 4 warnings · \x1b[1mf2\x1b[22m to view\x1b[0m' + cursor;
  const first = translator.write(startup);
  assert.match(first, /5 小时额度剩余 10% · 18:46 重置 · \/status/u);
  assert.match(first, /高 快速/u);
  assert.match(first, /\x1b\[44;177H(?:\x1b\[[\d;]*m)+4 条警告/u);
  const update = '\x1b[38;140H\x1b[1;33m ⚠ 5h limit: 8' +
    '\x1b[44;177H\x1b[0;33m3\x1b[0m' + cursor;
  const second = translator.write(update);
  assert.match(second, /5 小时额度剩余 8% · 18:46 重置 · \/status/u);
  assert.match(second, /3 条警告/u);
  assert.doesNotMatch(second, /快速/u);
  const weekly = '\x1b[38;140H\x1b[K\x1b[38;136H\x1b[1;33m⚠ weekly limit: 9% left · resets at 15:02 on 30 Nov · /status\x1b[0m' + cursor;
  assert.match(translator.write(weekly), /本周额度剩余 9% · 11 月 30 日 15:02 重置 · \/status/u);
  const cleared = translator.write('\x1b[2J' + cursor);
  assert.doesNotMatch(cleared, /查看|额度|警告/u);
});

test('translates wrapped startup warnings and restores the English panel without a redraw', () => {
  let language = 'zh-CN';
  const translator = createTranslator(() => language, () => [78, 31]);
  const heading = '\x1b[?1049h\x1b[20;3HWarnings · 1 of 1 · Startup';
  const detail = '\x1b[22;3HRunning\x1b[22;11Has administrator: shared background server disabled. To enable it,' +
    '\x1b[23;3Hrestart Codex in a terminal without administrator permissions.';
  const translated = translator.write(heading + detail + '\x1b[31;1H');
  assert.match(translated, /警告 · 1\/1 · 启动/u);
  assert.match(translated, /共享后台服务已停用/u);
  assert.match(translated, /重启 Codex/u);
  language = 'en';
  assert.match(translator.write(''), /restart Codex in a terminal without administrator permissions\./u);
  assert.equal(translator.write(detail), detail);
});

test('translates approval decisions without changing the displayed command or shortcuts', () => {
  const translator = createTranslator(() => 'zh-CN', () => [100, 34]);
  const command = '  $ Write-Output Yes, proceed';
  const prefixRule = "Yes, and don't ask again for commands that start with `Write-Output`";
  const approval = '\x1b[?1049h\x1b[24;3HWould you like to run the following command?' +
    '\x1b[26;1H' + command + '\x1b[28;1H› 1. Yes, proceed (y)' +
    '\x1b[29;1H  2. ' + prefixRule + ' (p)' +
    '\x1b[30;1H  3. No, continue without running it (n)' +
    '\x1b[31;1H  4. No, and tell Codex what to do differently (esc)' +
    '\x1b[34;3HPress enter to confirm or esc to cancel';
  const translated = translator.write(approval);
  assert.match(translated, /是否运行以下命令/u);
  assert.ok(translated.includes(command));
  assert.ok(translated.includes('`Write-Output` (p)'));
  assert.match(translated, /允许，今后以下列前缀开头的命令无需审批/u);
  assert.match(translated, /跳过此命令并继续/u);
  assert.match(translated, /拒绝并告诉 Codex 如何调整/u);

  const patch = '\x1b[2J\x1b[23;3HWould you like to make the following edits?' +
    '\x1b[26;3H+ Yes, proceed\x1b[30;3H2. Yes, and don\'t ask again for these files (p)' +
    '\x1b[34;3HPress enter to confirm or esc to cancel';
  const patchTranslation = translator.write(patch);
  assert.match(patchTranslation, /是否应用以下修改/u);
  assert.match(patchTranslation, /本会话内这些文件的修改无需再审批/u);
  assert.match(patchTranslation, /\+ Yes, proceed/u);
});

test('translates folder trust disclosures and leaves the path intact', () => {
  const translator = createTranslator(() => 'zh-CN', () => [80, 28]);
  const panel = '\x1b[?1049h\x1b[1;3HFolder access\x1b[3;3HE:\\project\\day' +
    '\x1b[5;3HTrust this folder? Codex can read, edit, and run files here, subject to' +
    '\x1b[6;3Hyour permission settings. Folder settings can run code automatically,' +
    '\x1b[7;3Heven without a model request. Continue only if you trust these files.' +
    '\x1b[8;3HYour trust decision will be saved.\x1b[10;1H› 1. Trust and continue\x1b[11;1H  2. Quit';
  const translated = translator.write(panel);
  assert.match(translated, /文件夹访问/u);
  assert.ok(translated.includes('E:\\project\\day'));
  assert.match(translated, /自动运行代码/u);
  assert.match(translated, /信任并继续/u);
  assert.match(translated, /退出/u);
});

test('translates the daemon panel when its shortcut row reaches the terminal edge', () => {
  const translator = createTranslator(() => 'zh-CN', () => [78, 31]);
  const draw = '\x1b[?1049h\x1b[23;3HDaemon\x1b[24;3HNot connected to the local background server.' +
    '\x1b[28;3H2. Use this\x1b[28;15HCLI\x1b[28;19Hbuild\x1b[29;6HRestart background server' +
    '\x1b[31;3H' + 'enter select · esc back'.padEnd(76) + '\x1b[0m';
  const translated = translator.write(draw);
  assert.match(translated, /使用此 CLI 版本/u);
  assert.match(translated, /重启后台服务/u);
  assert.match(translated, /\x1b\[31;78H(?:\x1b\[[\d;]*m)* (?:\x1b\[[\d;]*m)*$/u);
});

test('localizes status after a wrapped directory and preserves session and usage data', () => {
  const translator = createTranslator(() => 'zh-CN', () => [96, 34]);
  const directory = 'C:\\Users\\jia\\Documents\\My Projects\\codex-zh';
  const status = '\x1b[?1049h\x1b[10;3HModel:               GPT-6.2-Sol (reasoning xhigh, summaries auto)' +
    '\x1b[11;3HDirectory:           ' + directory + '\x1b[12;24Hrelease check\x1b[13;24Hfixture' +
    '\x1b[14;3HPermissions:         Read Only (never)\x1b[15;3HAgents.md:           AGENTS.md' +
    '\x1b[16;3HSession:             example-session-id\x1b[17;3HToken usage:         300 total  (100 input + 200 output)' +
    '\x1b[34;1H';
  const translatedStatus = translator.write(status);
  assert.match(translatedStatus, /目录：/u);
  assert.ok(translatedStatus.includes(directory));
  assert.match(translatedStatus, /\x1b\[12;24Hrelease check\x1b\[13;24Hfixture/u);
  assert.match(translatedStatus, /推理 很高，摘要自动/u);
  assert.match(translatedStatus, /只读（不审批）/u);
  assert.match(translatedStatus, /共 300（输入 100 \+ 输出 200）/u);
  assert.match(translatedStatus, /example-session-id/u);

  const usage = '\x1b[24;3HUsage\x1b[25;3HAccount usage and resets.' +
    '\x1b[27;1H› 1. View analytics  Usage history\x1b[28;1H  2. Redeem reset     2 available\x1b[34;1H';
  const translatedUsage = translator.write(usage);
  for (const label of ['账号用量和重置', '查看用量', '用量记录', '兑换重置', '可用 2 次']) {
    assert.ok(translatedUsage.includes(label), label);
  }
});

test('distinguishes reasoning effort levels without shifting the model or directory', () => {
  const translator = createTranslator(() => 'zh-CN', () => [80, 30]);
  const draw = (level) => '\x1b[29;1H\x1b[K  GPT-6.2-Sol ' + level + ' · E:\\project\\day\x1b[27;3H';
  assert.match(translator.write('\x1b[?1049h' + draw('minimal')), /极低/u);
  assert.match(translator.write(draw('low')), /低/u);
  assert.match(translator.write(draw('xhigh')), /很高/u);
  const max = translator.write(draw('max'));
  assert.match(max, /\x1b\[29;15H(?:\x1b\[[\d;]*m)+极高/u);
  assert.ok(max.includes('GPT-6.2-Sol max · E:\\project\\day'));
});

test('translates descriptions in the slash menu and preserves command names', () => {
  const translator = createTranslator(() => 'zh-CN');
  const line = '/model         choose what model and reasoning effort to use';
  assert.equal(translator.write(line), line);
  translator.observeInput('/');
  const translated = translator.write(line);
  assert.match(translated, /^\/model +选择模型和推理强度/u);
  assert.equal(stringWidth(translated), stringWidth(line));
  translator.observeInput('\x7f');
  assert.equal(translator.write(line), line);
});

test('consumes Ctrl+] and forwards F8, Chinese input, arrows, paste and Ctrl+C', () => {
  let forwarded = '';
  let toggles = 0;
  const keyboard = createInputHandler((data) => { forwarded += data; }, () => { toggles += 1; });
  keyboard.write('中文\x1d\x1b[1');
  keyboard.write('9~\x1b[A');
  keyboard.write('\x1b[200~text\x1d\x1b[20');
  keyboard.write('1~\x03');
  assert.equal(toggles, 1);
  assert.equal(forwarded, '中文\x1b[19~\x1b[A\x1b[200~text\x1d\x1b[201~\x03');
});
