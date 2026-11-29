const escape = '\x1b';
const toggle = '\x1d';
const pasteStart = `${escape}[200~`;
const pasteEnd = `${escape}[201~`;

export function createInputHandler(forward, switchLanguage) {
  let pending = '';
  let pasting = false;
  let timer;

  function flush() {
    clearTimeout(timer);
    if (pending) forward(pending);
    pending = '';
  }

  function write(chunk) {
    clearTimeout(timer);
    pending += chunk;

    while (pending) {
      const nextControl = pending.search(/[\x1b\x1d]/);
      if (nextControl < 0) {
        flush();
        return;
      }
      if (nextControl > 0) {
        forward(pending.slice(0, nextControl));
        pending = pending.slice(nextControl);
      }

      const pasteMarker = pasting ? pasteEnd : pasteStart;
      if (pending.startsWith(toggle)) {
        if (pasting) forward(toggle);
        else switchLanguage();
        pending = pending.slice(1);
      } else if (pending.startsWith(pasteMarker)) {
        forward(pasteMarker);
        pending = pending.slice(pasteMarker.length);
        pasting = !pasting;
      } else if (pasteMarker.startsWith(pending)) {
        timer = setTimeout(flush, 25);
        return;
      } else {
        const sequence = /^(?:\x1b\[[0-?]*[ -/]*[@-~]|\x1bO.)/s.exec(pending)?.[0];
        if (!sequence && /^(?:\x1b\[[0-?]*[ -/]*|\x1bO)$/.test(pending)) {
          timer = setTimeout(flush, 25);
          return;
        }
        const actual = sequence || escape;
        forward(actual);
        pending = pending.slice(actual.length);
      }
    }
  }

  return { write, flush };
}
