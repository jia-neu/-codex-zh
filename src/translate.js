import stringWidth from 'string-width';
import { createScreenTranslator } from './footer.js';
import { startupNotices } from './panels.js';

const welcomeHeading = 'To get started, describe a task or try one of these commands:';

const phrases = new Map(Object.entries({
  [welcomeHeading]: '输入任务开始，或试试以下命令：',
  'Ask Codex to do anything': '向 Codex 提问',
  'Shutting down...': '正在退出…',
  'Choose how you want to use Codex.': '选择 Codex 的使用方式。',
  'Sign in with ChatGPT': '用 ChatGPT 登录',
  '2. Sign in with Device Code': '2. 用设备代码登录',
  '3. Sign in another way': '3. 使用其他登录方式',
  'Sign in with Device Code': '用设备代码登录',
  'Sign in another way': '使用其他登录方式',
  'Use an API key or another provider': '使用 API 密钥或其他服务商',
  'Sign in from another device with a one-time code': '使用一次性代码在其他设备登录',
  'Usage included with Plus, Pro, Business, and Enterprise plans': 'Plus、Pro、Business 和 Enterprise 方案包含使用额度',
  'Do you trust this folder?': '信任此文件夹吗？',
  'Select Permissions': '选择权限',
  'Update Model Permissions': '调整模型权限',
  'enter select · esc back': 'enter 选择 · esc 返回',
  'Select Model and Effort': '选择模型和强度',
  'Select Reasoning Effort': '选择推理强度',
  'Select Model': '选择模型',
  'Permissions mode': '权限模式',
  'Approval Policy': '审批策略',
  'Do you want to run this command?': '是否运行此命令？',
  'Would you like to run the following command?': '是否运行以下命令？',
  'Would you like to make the following edits?': '是否应用以下修改？',
  'Would you like to apply the following patch?': '是否应用以下补丁？',
  'Yes, proceed (y)': '允许执行 (y)',
  'No, and tell Codex what to do differently (esc)': '拒绝，并告诉 Codex 如何调整 (esc)',
  'Press enter to confirm or esc to cancel': '按 enter 确认，按 esc 取消',
  'Press enter to continue': '按 enter 继续',
}));

const dynamicPhrases = [
  [/^model:(?=\s|$)/, '模型：'],
  [/^directory:(?=\s|$)/, '目录：'],
  [/^(\d+)% context left$/, '剩余上下文 $1%'],
  [/^(Working|Thinking|Exploring)(?= \()/, (label) => ({
    Working: '处理中', Thinking: '思考中', Exploring: '探索中',
  })[label]],
];

const menuDescriptions = new Map(Object.entries({
  'choose what model and reasoning effort to use': '选择模型和推理强度',
  'choose what Codex is allowed to do': '选择 Codex 的权限',
  '2x speed, increased usage': '双倍速度，用量增加',
  'run or save reusable prompts and slash commands': '运行或保存可复用的提示词和命令',
  'include current selection, open files, and other context from your IDE': '添加 IDE 中的选区、打开的文件及其他上下文',
  'remap TUI shortcuts': '修改终端快捷键',
  'toggle Vim mode for the composer': '切换输入框的 Vim 模式',
  'toggle experimental features': '切换实验功能',
  'review my current changes and find issues': '审查当前改动',
  'start a new chat during a conversation': '开启新会话',
  'resume a previous chat': '恢复之前的会话',
  'show current session configuration and token usage': '查看会话配置和 Token 用量',
  'exit Codex': '退出 Codex',
  'resume a saved chat': '恢复已保存的会话',
  'view account usage or use a usage limit reset': '查看账号用量或重置额度',
  'view retained warnings and diagnostic details': '查看警告和诊断详情',
  'Manage the local background server': '管理本机后台服务',
}));

const welcomeDescriptions = new Map(Object.entries({
  'create an AGENTS.md file with instructions for Codex': '创建 AGENTS.md 文件，为 Codex 编写说明',
  'show current session configuration': '查看当前会话配置',
  'review any changes and find issues': '审查改动并查找问题',
}));

const permissionOptions = new Map(Object.entries({
  'Read Only': '只读',
  'Ask for approval': '询问审批',
  'Approve for me': '自动审批',
  'Full Access': '完全访问',
}));

function fit(original, translation) {
  const extraCells = stringWidth(original) - stringWidth(translation);
  return extraCells < 0 ? original : translation + ' '.repeat(extraCells);
}

function translateWelcomeDescription(body) {
  // ConPTY can write the command and its dim description in separate runs.
  const description = /^((?:\/[\w-]+ +)?- +)(.+)$/.exec(body);
  if (!description) return;
  const label = welcomeDescriptions.get(description[2]) || menuDescriptions.get(description[2]);
  if (label) return description[1] + label;
}

function translateQuotaWarning(body) {
  const match = /^(⚠\uFE0F? *)?Heads up, you have less than (\d+)% of your (weekly|\d+h) limit left\. Run \/status for a breakdown\.$/u.exec(body);
  if (!match) return;
  const [, icon = '', percent, period] = match;
  const limit = period === 'weekly' ? '本周额度' : period.slice(0, -1) + ' 小时额度';
  return icon + '注意：' + limit + '剩余不足 ' + percent + '%。输入 /status 查看详情。';
}

function translateText(text, style, surface, showingWelcome) {
  if (!text.trim()) return text;
  const [, leading, body, trailing] = /^( *)(.*?)( *)$/u.exec(text) ?? [];
  if (!body) return text;

  let translated = translateQuotaWarning(body);
  if (!translated) {
    const notice = /^(Error: |[⚠■] *)?(.+)$/u.exec(body);
    const message = startupNotices.get(notice?.[2]);
    if (message) translated = (notice[1] || '') + message;
    else if (body === '■ Sign in with ChatGPT to use /usage.') translated = '■ 登录 ChatGPT 后使用 /usage。';
    else if (body.startsWith('Error: Cannot use the shared background server: ')) {
      translated = body.replace('Error: Cannot use the shared background server: ', '错误：无法使用共享后台服务：');
    } else if (body.startsWith('Running without the shared background server: ')) {
      translated = body.replace('Running without the shared background server: ', '未使用共享后台服务：');
    }
  }
  if (!translated && showingWelcome) translated = translateWelcomeDescription(body);
  const composerLabel = body === welcomeHeading || body === 'Shutting down...' ||
    (body === 'Ask Codex to do anything' && style.dim);
  if (!translated && (surface !== 'composer' || composerLabel)) translated = phrases.get(body);
  if (body === 'loading' && style.dim) translated = '加载中';
  const composerStatus = /^(?:\d+% context left|(?:Working|Thinking|Exploring) \()/.test(body);
  if (!translated && (surface !== 'composer' || composerStatus)) {
    for (const [pattern, replacement] of dynamicPhrases) {
      if (!pattern.test(body)) continue;
      translated = body.replace(pattern, replacement);
      break;
    }
  }
  if (!translated && surface === 'menu') {
    translated = menuDescriptions.get(body) || permissionOptions.get(body);
    const command = /^(\/[\w-]+)( +)(.+)$/.exec(body);
    if (command && menuDescriptions.has(command[3])) {
      translated = `${command[1]}${command[2]}${menuDescriptions.get(command[3])}`;
    }
    const option = /^((?:[›>] )?\d+\. )(Read Only|Ask for approval|Approve for me|Full Access)(?= |$)/.exec(body);
    if (option) {
      translated = option[1] + fit(option[2], permissionOptions.get(option[2])) + body.slice(option[0].length);
    }
  }
  return translated ? leading + fit(body, translated) + trailing : text;
}

function escapeEnd(data, start) {
  const type = data[start + 1];
  if (!type) return -1;
  if (type === '[') {
    const match = /^[0-?]*[ -/]*[@-~]/.exec(data.slice(start + 2));
    return match ? start + 2 + match[0].length : -1;
  }
  if (']PX^_'.includes(type)) {
    for (let index = start + 2; index < data.length; index += 1) {
      if (type === ']' && data[index] === '\x07') return index + 1;
      if (data[index] === '\x1b' && data[index + 1] === '\\') return index + 2;
    }
    return -1;
  }
  const match = /^[ -/]*[0-~]/.exec(data.slice(start + 1));
  return match ? start + 1 + match[0].length : -1;
}

export function createTranslator(language, size) {
  const screen = size && createScreenTranslator(size);
  let pending = '';
  let surface = 'composer';
  let showingWelcome = false;
  let typed = false;
  let menuRequested = false;
  let dim = false;

  function observeInput(input) {
    if (/^\/[a-z-]*$/.test(input) && !typed) menuRequested = true;
    else if (menuRequested && /^[\x08\x7f]$/.test(input)) menuRequested = false;
    else if (input === '\x1b' || input.includes('\r') || input.includes('\x03')) {
      menuRequested = false;
      typed = false;
      surface = 'composer';
      if (input.includes('\r')) showingWelcome = false;
    } else if (!input.startsWith('\x1b') && /[^\x00-\x1f]/u.test(input)) typed = true;
  }

  function write(chunk) {
    const data = pending + chunk;
    pending = '';
    let result = '';
    screen?.begin();
    for (let index = 0; index < data.length;) {
      let end = index + 1;
      if (data[index] === '\x1b') {
        end = escapeEnd(data, index);
        if (end < 0) {
          const tail = data.slice(index);
          if (tail.length <= 8192) pending = tail;
          else result += tail;
          break;
        }
        const sequence = data.slice(index, end);
        screen?.control(sequence);
        const sgr = /^\x1b\[([\d;]*)m$/.exec(sequence);
        if (sgr) {
          for (const mode of sgr[1].split(';')) {
            if (mode === '2') dim = true;
            if (mode === '22' || mode === '0' || mode === '') dim = false;
          }
        }
        if (!/^\x1b\[\?9001[hl]$/.test(sequence)) result += sequence;
      } else if (/[\x00-\x1f\x7f]/u.test(data[index])) {
        screen?.control(data[index]);
        result += data[index];
      } else {
        const next = data.slice(index).search(/[\x00-\x1f\x7f]/u);
        end = next < 0 ? data.length : index + next;
        const visible = data.slice(index, end);
        screen?.text(visible);
        const body = visible.trim();
        if (body === welcomeHeading) showingWelcome = true;
        if (body === 'Choose how you want to use Codex.') surface = 'onboarding';
        if (/^(Select (Model|Reasoning|Permissions)|Permissions mode|Update Model Permissions)/.test(body)) surface = 'menu';
        if (/^(Do you want to run this command\?|Would you like to (run|make|apply)|Do you trust this folder\?)/.test(body)) {
          surface = 'approval';
        }
        const current = menuRequested ? 'menu' : surface;
        result += language() === 'zh-CN' ? translateText(visible, { dim }, current, showingWelcome) : visible;
        if (body === 'Ask Codex to do anything' && dim) surface = 'composer';
      }
      index = end;
    }
    return screen ? screen.finish(result, language()) : result;
  }

  function finish() {
    const remaining = pending;
    pending = '';
    return remaining;
  }

  return { write, finish, observeInput };
}
