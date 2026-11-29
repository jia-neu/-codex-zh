import stringWidth from 'string-width';

export const reasoningEffort = {
  minimal: '极低', low: '低', medium: '中', high: '高', xhigh: '很高', max: '极高', ultra: '最高', default: '默认',
};

export const startupNotices = new Map([
  ['Running as administrator: shared background server disabled. To enable it, restart Codex in a terminal without administrator permissions.',
    '管理员模式下，共享后台服务已停用。请在普通终端重启 Codex 以启用。'],
  ['To work without the background server, rerun the same command with --no-daemon (including resume or fork and its arguments).',
    '如需独立运行，请为原命令加上 --no-daemon，并保留 resume 或 fork 及其参数。'],
  ['These warnings may reflect settings from when the background server started. If you’ve already fixed them, use /daemon to restart it.',
    '这些警告可能来自后台服务启动时的配置。若已修正配置，请用 /daemon 重启服务。'],
]);

const trustMessages = new Map([
  ["Trust this folder? Codex can read, edit, and run files here, subject to your permission settings. Folder settings can run code automatically, even without a model request. Continue only if you trust these files. Your trust decision will be saved.",
    '信任此文件夹？Codex 可按权限设置读取、修改和运行此处的文件。文件夹设置可自动运行代码，无需模型发出请求。请只在信任这些文件时继续。信任决定将保存。'],
  ["Config, hooks, and exec policies from untrusted folders stay disabled. Trusted project folders can still contribute settings. Skills still load, and tools follow your permission settings. Opening will not change saved trust.",
    '未受信任文件夹的配置、钩子和执行策略将停用。受信任的项目文件夹仍可提供设置。技能仍会加载，工具遵循权限设置。打开文件夹不会改变已保存的信任状态。'],
  ["This existing task may retain settings and history, including project configuration or hooks loaded while it was trusted. To use restricted settings, start a new task. The folder's trust setting will not change.",
    '此任务可能保留设置和历史，包括受信任时加载的项目配置或钩子。要使用受限设置，请启动新任务。文件夹的信任设置不会改变。'],
  ['Note: You’re in a subdirectory of a Git project. Trusting will apply to the repository root:',
    '当前目录位于 Git 项目内。信任设置将应用于仓库根目录：'],
]);

const approvalTitles = new Map([
  ['Do you want to run this command?', '是否运行此命令？'],
  ['Would you like to run the following command?', '是否运行以下命令？'],
  ['Would you like to make the following edits?', '是否应用以下修改？'],
  ['Would you like to apply the following patch?', '是否应用以下补丁？'],
  ['Would you like to grant these permissions?', '是否授予这些权限？'],
  ['Would you like to send input to the existing terminal?', '是否向现有终端发送输入？'],
]);

const approvalOptions = new Map([
  ['Yes, proceed', '允许'],
  ['Yes, just this once', '仅允许本次'],
  ["Yes, and don't ask again for this command in this session", '允许，本会话内此命令无需再审批'],
  ["Yes, and don't ask again for these files", '允许，本会话内这些文件的修改无需再审批'],
  ['Yes, and allow this host for this conversation', '允许本会话访问此主机'],
  ['Yes, and allow these permissions for this session', '为本会话授予这些权限'],
  ['Yes, and allow this host in the future', '允许今后访问此主机'],
  ['Yes, grant these permissions for this turn', '仅为本轮授予这些权限'],
  ['Yes, grant for this turn with strict auto review', '仅为本轮授权，并启用严格自动审批'],
  ['Yes, grant these permissions for this session', '为本会话授予这些权限'],
  ['No, continue without permissions', '拒绝授权并继续'],
  ['No, and block this host in the future', '拒绝，今后也阻止访问此主机'],
  ['No, continue without running it', '跳过此命令并继续'],
  ['No, and tell Codex what to do differently', '拒绝并告诉 Codex 如何调整'],
]);

const permissionProfiles = new Map([
  ['Ask for approval', '先征求批准'],
  ['Approve for me', '自动审批'],
  ['Full Access', '完全访问'],
  ['Read Only', '只读'],
]);

const permissionDescriptions = new Map([
  ['Read and edit workspace files and run commands, with approval required for internet access or edits outside the workspace',
    '可读写工作区文件并运行命令。联网或修改工作区外的文件须经批准。'],
  ['Only ask for actions detected as potentially unsafe', '仅为可能有风险的操作请求批准'],
  ['Use with caution: Codex can edit files outside this workspace and access the internet without approval',
    '请谨慎使用。Codex 可直接联网和修改工作区外的文件。'],
  ['Read workspace files, with approval required for edits or internet access',
    '可读取工作区文件。修改文件或联网须经批准。'],
]);

const daemonLabels = new Map([
  ['Daemon', '后台'],
  ['Not connected to the local background server.', '未连接到本机后台服务。'],
  ['Install latest public stable', '安装最新公开稳定版'],
  ['Use this CLI build', '使用此 CLI 版本'],
  ['Restart background server', '重启后台服务'],
  ['Restart background server?', '重启后台服务？'],
  ['Active or queued work in other chats may be interrupted.', '其他会话中正在运行或排队的任务可能中断。'],
  ['Codex will reconnect automatically.', 'Codex 将自动重新连接。'],
  ['Restart', '重启'],
  ['Update daemon and exit Codex?', '更新后台服务并退出？'],
  ['Update and exit', '更新并退出'],
  ['Cancel', '取消'],
]);

const daemonMessages = new Map([
  ['Manage this server on its host. Local daemon updates are unavailable for remote connections.',
    '请在服务器所在主机上管理它。远程连接时无法更新本机后台服务。'],
  ['Run the Codex CLI to manage the daemon from this menu.', '请运行 Codex CLI，再从此菜单管理后台服务。'],
  ["Codex hasn't verified it manages this server. Restart it where it was started.", 'Codex 尚未确认由它管理此服务。请在启动它的位置重启。'],
  ['This may restart the daemon and interrupt active or queued work.', '此操作可能重启后台服务，中断正在运行或排队的任务。'],
  ['Codex exits to update in this terminal. Relaunch it afterward.', 'Codex 将退出并在当前终端更新。更新后请重新启动。'],
]);

const usageLabels = new Map([
  ['Usage', '用量'],
  ['Account usage and resets.', '账号用量和重置'],
  ['View analytics', '查看用量'],
  ['Usage history', '用量记录'],
  ['Redeem reset', '兑换重置'],
  ['Check availability', '检查可用次数'],
  ['None available', '无可用次数'],
  ['Usage limit resets', '用量额度重置'],
  ['Checking your available resets...', '正在检查可用的重置次数…'],
  ['Loading...', '加载中…'],
  ["You don't have any usage limit resets available.", '没有可用的额度重置次数。'],
  ["Couldn't load usage limit resets. Please try again.", '无法读取重置次数，请重试。'],
  ['Use this reset?', '使用此重置？'],
  ['Yes, use reset', '确认重置'],
  ['No, go back', '返回'],
  ['Choose a different reset', '选择其他重置'],
  ['Cancel', '取消'],
  ['Try again', '重试'],
  ['Resetting your usage...', '正在重置用量…'],
  ['Using a reset...', '正在使用重置次数…'],
  ["Couldn't reset usage. Please try again.", '无法重置用量，请重试。'],
  ['Usage reset. Checking your remaining resets...', '已重置用量，正在检查剩余次数…'],
  ['Refreshing...', '刷新中…'],
]);

const resumeLabels = new Map([
  ['Resume a previous session', '恢复之前的会话'],
  ['Type to search', '输入以搜索'],
  ['Loading sessions…', '正在加载会话…'],
  ['No sessions yet', '暂无会话'],
  ['No matching sessions', '没有匹配的会话'],
  ['Loading older sessions…', '正在加载更早的会话…'],
  ['No transcript available for this session', '此会话暂无记录'],
  ['Could not load transcript preview', '无法加载会话预览'],
]);

const resumeParts = new Map([
  ['Filter:', '范围：'], ['Cwd ', '当前'], ['All ', '全部'], ['Status:', '状态：'],
  ['Active', '活跃'], ['Archived', '已归档'], ['Sort:', '排序'], ['Updated', '更新'], ['Created', '创建'],
  ['Search:', '搜索：'],
  ['resume', '恢复'], ['archive', '归档'], ['restore', '还原'], ['exit', '退出'],
  ['start new', '新建'], ['new', '新'], ['quit', '退出'], ['clear search', '清空搜索'], ['clear', '清空'],
  ['focus sort/filter', '切换排序/筛选'], ['focus', '切换'], ['change option', '更改选项'], ['option', '选项'],
  ['comfortable view', '舒展视图'], ['comfy', '舒展'], ['dense view', '紧凑视图'], ['dense', '紧凑'],
  ['transcript', '会话记录'], ['preview', '预览'], ['expand', '展开'], ['exp', '展'], ['browse', '浏览'],
]);

const statusFields = new Map([
  ['Server:', '服务：'], ['Model:', '模型：'], ['Model provider:', '模型提供方：'],
  ['Directory:', '目录：'], ['Permissions:', '权限：'], ['Account:', '账号：'],
  ['ChatGPT workspace:', 'ChatGPT 工作区：'], ['Thread name:', '会话名称：'],
  ['Collaboration mode:', '协作模式：'], ['Session:', '会话：'], ['Forked from:', '分支来源：'],
  ['Token usage:', 'Token 用量：'], ['Context window:', '上下文窗口：'], ['Limits:', '额度：'],
  ['Weekly limit:', '每周额度：'],
]);

const statusValues = new Map([
  ['Account:', new Map([['API key configured (run codex login to use ChatGPT)', '已配置 API 密钥（运行 codex login 登录 ChatGPT）']])],
  ['Limits:', new Map([['data not available yet', '暂无数据']])],
  ['Collaboration mode:', new Map([['Default', '默认'], ['Plan', '计划']])],
]);

const panelTitles = new Set([
  'Daemon', 'Restart background server?', 'Update daemon and exit Codex?',
  'Usage', 'Usage limit resets', 'Use this reset?', 'Resume a previous session',
  'Folder access', 'Update Model Permissions', 'Select Permissions',
]);

const usageTitles = new Set(['Usage', 'Usage limit resets', 'Use this reset?']);
const approvalTitlePattern = /^(?:Would you like to send input to terminal \d+\?|Do you want to approve network access to ".+"\?)$/u;

const statusPermissions = new Map([
  ['Read Only (never)', '只读（不审批）'], ['Read Only', '只读'],
  ['(on-request)', '（按需审批）'],
]);

const warningActions = new Map([
  ['keep & next', '保留并继续'], ['dismiss & close', '忽略并关闭'], ['copy', '复制'], ['warning', '浏览'],
]);

const selectionActions = new Map([
  ['select', '选择'], ['back', '返回'], ['to confirm', '确认'], ['to cancel', '取消'],
  ['continue', '继续'], ['continue and create sandbox', '继续并创建沙箱'], ['quit', '退出'], ['cancel', '取消'],
  ['default', '默认'], ['session', '本会话'],
]);

const reasoningNotes = new Map([
  ['Fast responses with lighter reasoning', '推理较少，响应更快'],
  ['Balances speed and reasoning depth for everyday tasks', '兼顾速度和推理深度，适合日常任务'],
  ['Greater reasoning depth for complex problems', '加深推理，适合复杂问题'],
  ['Extra high reasoning depth for complex problems', '进一步加深推理，适合复杂问题'],
  ['Max and Ultra consume usage limits faster', '极高和最高强度消耗额度更快'],
]);

const trustLabels = new Map([
  ['Folder access', '文件夹访问'], ['Trust and continue', '信任并继续'],
  ['Open restricted', '以受限方式打开'], ['Open existing task', '打开现有任务'],
  ['Quit', '退出'], ['Back to Agent Command Center', '返回代理中心'], ['Keep current directory', '保留当前目录'],
]);

export function panelReplacements(screen) {
  const changes = [];
  const lines = [...screen].sort(([a], [b]) => a - b);
  const change = (row, index, source, text) => changes.push({ row, index, source, text });

  function parts(row, line, pattern, translations) {
    for (const match of line.matchAll(pattern)) {
      const translated = typeof translations === 'function' ? translations(match) : translations.get(match[0]);
      if (translated) change(row, match.index, match[0], translated);
    }
  }

  function label(row, line, translations, withDescription = false) {
    const match = /^ *(?:[›>] *)?(?:\d+\. +)?(.+?) *$/u.exec(line);
    if (!match) return;
    let offset = match[0].indexOf(match[1]);
    const sources = withDescription ? match[1].split(/ {2,}/u) : [match[1]];
    for (const source of sources) {
      const index = line.indexOf(source, offset);
      const translation = translations.get(source);
      if (translation) change(row, index, source, translation);
      offset = index + source.length;
    }
  }

  function paragraph(row, column, message, translation) {
    const spans = [];
    let remaining = message;
    for (let nextRow = row; remaining; nextRow += 1) {
      const line = screen.get(nextRow) ?? '';
      const source = (nextRow === row ? line.slice(column) : line.trimStart()).trimEnd();
      if (!source || (remaining !== source && !remaining.startsWith(source + ' '))) return;
      spans.push({ row: nextRow, index: nextRow === row ? column : line.indexOf(source), source });
      remaining = remaining.slice(source.length).trimStart();
    }
    const rendered = [];
    let text = translation;
    for (const span of spans) {
      const limit = stringWidth(span.source);
      let end = 0;
      let width = 0;
      while (end < text.length) {
        width += stringWidth(text[end]);
        if (width > limit) break;
        end += 1;
      }
      if (/\w/u.test(text[end] ?? '')) {
        const word = /[\w-]+$/u.exec(text.slice(0, end));
        if (word?.index) end = word.index;
      }
      rendered.push({ ...span, text: text.slice(0, end).trimEnd() });
      text = text.slice(end).trimStart();
    }
    if (!text) changes.push(...rendered);
  }

  const statusAnchor = lines.findLast(([row, line]) =>
    /^ +Permissions: {2,}\S/u.test(line) &&
    /^ +Agents\.md: {2,}\S/u.test(screen.get(row + 1) ?? '') &&
    lines.some(([earlier, detail]) => earlier >= row - 12 && earlier < row && /^ +Directory: {2,}\S/u.test(detail)));
  if (statusAnchor) {
    for (const [row, line] of lines) {
      if (row < statusAnchor[0] - 12 || row > statusAnchor[0] + 14) continue;
      const field = /^ +(\d+h limit:|[A-Z][\w .-]+:) {2,}(\S.*)$/u.exec(line);
      const source = field?.[1];
      if (source && (statusFields.has(source) || /^\d+h limit:/u.test(source))) {
        change(row, line.indexOf(source), source, statusFields.get(source) ?? source.replace(' limit:', ' 额度：'));
        const value = field[2].trimEnd();
        const translated = statusValues.get(source)?.get(value);
        if (translated) change(row, line.indexOf(value, line.indexOf(source) + source.length), value, translated);
        if (source === 'Permissions:') {
          parts(row, line, /Read Only(?: \(never\))?|\(on-request\)/g, statusPermissions);
        }
        if (source === 'Model:') parts(row, line, /reasoning (minimal|low|medium|high|xhigh|max|ultra)(, summaries auto)?/g,
          ([, level, summary]) => '推理 ' + reasoningEffort[level] + (summary ? '，摘要自动' : ''));
        if (source === 'Token usage:') parts(row, line, /([\d,.]+) total +\(([\d,.]+) input \+ ([\d,.]+) output\)/g,
          ([, total, input, output]) => '共 ' + total + '（输入 ' + input + ' + 输出 ' + output + '）');
      }
      if (/^ +Visit https:\/\/chatgpt\.com\/settings\/usage for up-to-date *$/u.test(line)) {
        change(row, line.indexOf('Visit '), 'Visit ', '访问 ');
        change(row, line.indexOf('for up-to-date'), 'for up-to-date', '获取最新');
      }
      if (line.trim() === 'information on rate limits and credits') {
        change(row, line.indexOf('information'), line.trim(), '用量限制和点数信息');
      }
    }
  }

  for (const [row, line] of lines) {
    const message = '■ Sign in with ChatGPT to use /usage.';
    if (line.trim() === message) change(row, line.indexOf(message) + 2, message.slice(2), '登录 ChatGPT 后使用 /usage。');
  }

  const panel = lines.findLast(([, line]) => {
    const title = line.trim();
    return panelTitles.has(title) || approvalTitles.has(title) || approvalTitlePattern.test(title) ||
      /^(?:Warnings(?: · \d+ of \d+ · .+)?|Select Reasoning Level for .+)$/u.test(title);
  });
  if (!panel) return changes;
  const [top, title] = [panel[0], panel[1].trim()];
  for (const [row, line] of lines) {
    if (row < top) continue;
    const body = line.trim();
    if (title.startsWith('Warnings')) {
      const heading = /^Warnings(?: · (\d+) of (\d+) · (.+))?$/u.exec(body);
      if (heading) change(row, line.indexOf(body), body, heading[1]
        ? '警告 · ' + heading[1] + '/' + heading[2] + ' · ' + (heading[3] === 'Startup' ? '启动' : heading[3]) : '警告');
      if (body === 'No warnings') change(row, line.indexOf(body), body, '暂无警告');
      for (const [source, translated] of startupNotices) {
        if (source.startsWith(body) && body) paragraph(row, line.indexOf(body), source, translated);
      }
      if (body.startsWith('Running without the shared background server: ')) {
        change(row, line.indexOf(body), 'Running without the shared background server:', '未使用共享后台服务：');
      }
      parts(row, line, /(?<= )keep & next|(?<= )dismiss & close|(?<=ctrl\+o )copy|(?<=←\/→ )warning/gu, warningActions);
    } else if (daemonLabels.has(title)) {
      label(row, line, daemonLabels);
      if (body.startsWith('Running daemon: ')) {
        change(row, line.indexOf('Running daemon:'), 'Running daemon:', '后台服务版本：');
      }
      for (const [source, translated] of daemonMessages) {
        if (source.startsWith(body) && body) paragraph(row, line.indexOf(body), source, translated);
      }
    } else if (title === 'Resume a previous session') {
      label(row, line, resumeLabels);
      if (/^ *(?:Filter:|Status:|Sort:)/u.test(line)) {
        parts(row, line, /Filter:|Cwd |All |Status:|Active|Archived|Sort:|Updated|Created/g, resumeParts);
      }
      if (/^ *Search:/u.test(line)) parts(row, line, /Search:/g, resumeParts);
      if (/^ *(?:enter|esc|ctrl\+[a-z]|tab|[←↑])/u.test(line)) {
        parts(row, line, /(?<= )(?:focus sort\/filter|change option|comfortable view|dense view|clear search|start new|transcript|preview|archive|restore|resume|exit|quit|clear|focus|option|expand|exp|browse|comfy|dense|new)(?= |$)/gu, resumeParts);
      }
    } else if (title === 'Folder access') {
      label(row, line, trustLabels);
      for (const [source, translated] of trustMessages) {
        if (source.startsWith(body) && body) paragraph(row, line.indexOf(body), source, translated);
      }
      if (/^(?:enter|esc) /u.test(body)) {
        parts(row, line, /(?<=enter )continue(?: and create sandbox)?|(?<=esc )(?:quit|back|cancel)/g, selectionActions);
      }
    } else if (approvalTitles.has(title) || approvalTitlePattern.test(title)) {
      label(row, line, approvalTitles);
      parts(row, line, /^ *Would you like to send input to terminal (?=\d+\? *$)|^ *Do you want to approve network access to (?=".+"\? *$)/gu,
        ([value]) => value.includes('terminal') ? ' 是否向终端发送输入 ' : ' 是否允许联网访问 ');
      const option = /^ *[›>]? *\d+\. +(.+?)(?: +\([\w+]+\))? *$/u.exec(line)?.[1];
      const translated = approvalOptions.get(option);
      if (translated) change(row, line.indexOf(option), option, translated);
      const prefix = "Yes, and don't ask again for commands that start with ";
      if (option?.startsWith(prefix)) {
        change(row, line.indexOf(prefix), prefix, '允许，今后以下列前缀开头的命令无需审批 ');
      }
    } else if (/^(?:Update Model Permissions|Select Permissions)$/u.test(title)) {
      const option = /^ *[›>]? *\d+\. +(Ask for approval|Approve for me|Full Access|Read Only) {2,}/u.exec(line)?.[1];
      if (option) {
        const index = line.indexOf(option);
        change(row, index, option, permissionProfiles.get(option));
        const description = line.slice(index + option.length).trim();
        for (const [source, translated] of permissionDescriptions) {
          if (description && source.startsWith(description)) {
            paragraph(row, line.indexOf(description, index + option.length), source, translated);
          }
        }
      }
    } else if (title.startsWith('Select Reasoning Level for ')) {
      if (row === top) change(row, line.indexOf(title), 'Select Reasoning Level for ', '选择推理强度：');
      const item = /^ *[›>]? *\d+\. +(Minimal|Low|Medium|High|Extra high|Max|Ultra|More reasoning…)(?= |$)/u.exec(line);
      if (item) {
        const level = item[1].toLowerCase().replace('extra high', 'xhigh');
        const source = level === 'max' && line[item[0].length] === ' ' ? item[1] + ' ' : item[1];
        change(row, item[0].length - item[1].length, source, reasoningEffort[level] ?? '更多推理强度');
        parts(row, line, /\(default\)/g, () => '（默认）');
        const description = line.slice(item[0].length).replace(/^ \(default\)/u, '').trim();
        for (const [english, chinese] of reasoningNotes) {
          if (description && english.startsWith(description)) {
            paragraph(row, line.indexOf(description, item[0].length), english, chinese);
          }
        }
      }
      if (body.startsWith('enter ')) {
        parts(row, line, /(?<=enter )default|(?<=s )session(?= ·)/g, selectionActions);
      }
    } else if (usageTitles.has(title)) {
      label(row, line, usageLabels, true);
      parts(row, line, /\b\d+ available\b/g, ([value]) => '可用 ' + value.split(' ')[0] + ' 次');
    }
    if (/^(?:Press )?enter /u.test(body)) {
      parts(row, line, /(?<=enter )select(?= ·)|(?<=esc )back(?= *$)|(?<=enter )to confirm|(?<=esc )to cancel/g, selectionActions);
    }
  }
  return changes;
}
