import stringWidth from 'string-width';
import { panelReplacements, reasoningEffort } from './panels.js';

const reset = '\x1b[0m';
const position = (row, col) => '\x1b[' + row + ';' + col + 'H';
// ConPTY treats the bare warning sign as one cell, with no emoji selector.
const terminalWidth = (text) => stringWidth(text.replace(/⚠(?!\uFE0F)/gu, '!'));
const graphemes = new Intl.Segmenter();
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

function localResetTime(time) {
  const date = /^(\d{1,2}:\d{2}) on (\d{1,2}) ([A-Z][a-z]{2})$/.exec(time);
  const month = date ? months.indexOf(date[3]) + 1 : 0;
  return month ? month + ' 月 ' + date[2] + ' 日 ' + date[1] : time;
}

const labels = [
  [/^ *(?:← +for agents +· +)?\? +for shortcuts(?= +|$)/u, /for agents|for shortcuts/g,
    (label) => label === 'for agents' ? '查看代理' : '查看快捷键'],
  [/ *⚠\uFE0F? *\d+ warnings? *· *f2 to view *$/u, /\d+ warnings?|to view/g,
    (label) => label === 'to view' ? '查看' : label.split(' ')[0] + ' 条警告'],
  [/^ *⚠\uFE0F? *(weekly|\d+h) limit: \d+% left · resets at .+ · \/status *$/u,
    /(weekly|\d+h) limit: (\d+%) left · resets at (.+) · \/status/g,
    (_label, window, percent, time) =>
      (window === 'weekly' ? '本周' : window.slice(0, -1) + ' 小时') +
      '额度剩余 ' + percent + ' · ' + localResetTime(time) + ' 重置 · /status'],
  [/^ *(?:gpt[-\w.]+|o[134][-\w.]*) (?:minimal|low|medium|high|xhigh|max|ultra|default)(?: fast)? *· /iu,
    /(?<= )(minimal|low|medium|high|xhigh|max|ultra|default)( fast)?( +)(?=· )/g,
    (_label, level, fast, gap) => reasoningEffort[level] + (fast ? ' 快速' : '') + (level === 'max' ? gap.slice(1) : gap)],
];

function paint(spans, cursor, restore = false) {
  if (!spans.length) return '';
  let output = '';
  for (const span of spans) {
    output += position(span.row, span.col);
    if (!restore) {
      output += span.cells[0].style + span.text;
      continue;
    }
    let previous;
    for (const cell of span.cells) {
      if (cell.style !== previous) output += cell.style;
      output += cell.text;
      previous = cell.style;
    }
  }
  output += position(cursor.row, cursor.col);
  if (cursor.edge) output += cursor.edge.style + cursor.edge.text;
  return output + cursor.style;
}

// Codex sends screen updates against the English cells. Keep those cells to
// recognize UI labels even when ConPTY sends only the changed letters.
export function createScreenTranslator(size) {
  let [cols, rows] = size();
  const lines = new Map();
  const touched = new Set();
  let active = false;
  let row = 0;
  let col = 0;
  let style = reset;
  let rendered = [];
  let before;
  let previousLanguage;

  function cursor() {
    // A write to the last cell leaves the terminal there with a wrap pending.
    // Rewriting that cell after painting restores the pending wrap.
    if (col === cols + 1) {
      const cells = lines.get(row);
      const edgeColumn = cells?.[cols - 1]?.text === '' ? cols - 1 : cols;
      return { row, col: edgeColumn, style, edge: cells?.[edgeColumn - 1] };
    }
    return { row, col, style };
  }

  function begin() {
    const [nextCols, nextRows] = size();
    if (nextCols !== cols || nextRows !== rows) {
      [cols, rows] = [nextCols, nextRows];
      lines.clear();
      rendered = [];
      row = col = 0;
    }
    before = cursor();
    touched.clear();
  }

  function clear() {
    for (const line of lines.keys()) touched.add(line);
    lines.clear();
  }

  function control(sequence) {
    if (/^\x1b\[\?(?:1049|1047|47)[hl]$/.test(sequence)) {
      active = sequence.endsWith('h');
      clear();
      row = col = 0;
      return;
    }
    const sgr = /^\x1b\[([\d;:]*)m$/.exec(sequence);
    if (sgr) {
      if (!sgr[1] || sgr[1] === '0') style = reset;
      else if (sgr[1].startsWith('0;')) style = sequence;
      else if (style.length < 1024) style += sequence;
      return;
    }
    if (!active) return;
    const absolute = /^\x1b\[(\d*)(?:;(\d*))?[Hf]$/.exec(sequence);
    if (absolute) {
      row = Number(absolute[1]) || 1;
      col = Number(absolute[2]) || 1;
      return;
    }
    if (sequence === '\r') col = 1;
    else if (sequence === '\n' || sequence === '\v' || sequence === '\f') {
      if (row && row < rows) row += 1;
      else clear();
    } else if (sequence === '\b') col = Math.max(1, col - 1);
    else if (sequence === '\t') col = Math.min(cols, 8 * Math.floor((col - 1) / 8) + 9);
    else {
      const move = /^\x1b\[(\d*)([ABCDGd])$/.exec(sequence);
      const erase = /^\x1b\[([012]?)K$/.exec(sequence);
      if (move) {
        const distance = Number(move[1]) || 1;
        const direction = move[2];
        if (row && direction === 'A') row = Math.max(1, row - distance);
        if (row && direction === 'B') row = Math.min(rows, row + distance);
        if (col && direction === 'C') col = Math.min(cols, col + distance);
        if (col && direction === 'D') col = Math.max(1, col - distance);
        if (direction === 'G') col = distance;
        if (direction === 'd') row = distance;
      } else if (erase && lines.has(row)) {
        const cells = lines.get(row);
        if (erase[1] === '1') cells.fill(undefined, 0, col);
        else cells.length = erase[1] === '2' ? 0 : Math.min(cells.length, Math.max(0, col - 1));
        touched.add(row);
      } else if (/^\x1b(?:\[[\d;?]*[JSTLMP@Xrstu]|[78DEM])$/.test(sequence)) {
        clear();
        if (!sequence.endsWith('J')) row = col = 0;
      }
    }
  }

  function text(value) {
    if (!active || !row || col < 1 || col > cols) return;
    const cells = lines.get(row) || [];
    lines.set(row, cells);
    touched.add(row);
    for (const { segment: character } of graphemes.segment(value)) {
      const width = character.charCodeAt(0) < 127 ? 1 : terminalWidth(character);
      if (col + width - 1 > cols) {
        clear();
        row = col = 0;
        return;
      }
      if (!width) continue;
      cells[col - 1] = { text: character, style };
      if (width === 2) cells[col] = { text: '', style };
      col += width;
    }
  }

  function finish(output, language) {
    if (previousLanguage !== language) {
      for (const line of lines.keys()) touched.add(line);
    }
    previousLanguage = language;
    if (!touched.size) return output;
    const localized = [];
    const after = cursor();
    if (active && language === 'zh-CN' && row && col >= 1 && col <= cols + 1) {
      const screen = new Map([...lines].map(([line, cells]) =>
        [line, Array.from(cells, (cell) => cell?.text ?? ' ').join('')]));
      const replacements = panelReplacements(screen);
      for (const [line, plain] of screen) {
        if (line < rows - 10) continue;
        for (const [context, pattern, translate] of labels) {
          const region = context.exec(plain);
          if (!region) continue;
          for (const match of region[0].matchAll(pattern)) {
            replacements.push({ row: line, index: region.index + match.index, source: match[0], text: translate(...match) });
          }
        }
      }
      for (const entry of replacements) {
        const start = terminalWidth(screen.get(entry.row).slice(0, entry.index));
        const width = terminalWidth(entry.source);
        const translatedWidth = terminalWidth(entry.text);
        if (translatedWidth > width) continue;
        if (entry.row === after.row && after.edge && start + width >= after.col) continue;
        const source = Array.from(lines.get(entry.row).slice(start, start + width), (cell) =>
          cell ?? { text: ' ', style: reset });
        if (source.length !== width || source.some((cell) => !cell.text)) continue;
        localized.push({ row: entry.row, col: start + 1, cells: source,
          text: entry.text + ' '.repeat(width - translatedWidth) });
      }
    }
    const key = ({ row, col, text }) => row + ':' + col + ':' + text;
    const previous = new Set(rendered.map(key));
    const next = new Set(localized.map(key));
    const restore = rendered.filter((span) => touched.has(span.row) || !next.has(key(span)));
    const update = localized.filter((span) => touched.has(span.row) || !previous.has(key(span)));
    rendered = localized;
    return paint(restore, before, true) + output + paint(update, after);
  }

  return { begin, control, text, finish };
}
