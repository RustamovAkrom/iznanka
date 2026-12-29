// The film parts: cards over the living world, typed out like an old tape, and the documents.

const $ = (id) => document.getElementById(id);
let running = null;

/**
 * Shows [heading, text] cards one after another. Space, Enter or a click moves on; Escape skips
 * the lot. `onCard` lets the world answer (a sound, a camera move). Resolves when done.
 */
export function play(cards, { onCard } = {}) {
  running?.skip();
  return new Promise((resolve) => {
    const screen = $('cinema');
    const head = $('cinemaHead');
    const body = $('cinemaText');
    let index = -1;
    let typed = 0;
    let timer = 0;

    function finish() {
      clearInterval(timer);
      removeEventListener('keydown', key, true);
      screen.removeEventListener('click', forward);
      screen.hidden = true;
      running = null;
      resolve();
    }
    function show() {
      index += 1;
      if (index >= cards.length) { finish(); return; }
      const [heading, text] = cards[index];
      head.textContent = heading;
      body.textContent = '';
      typed = 0;
      let rest = 0;
      onCard?.(index);
      clearInterval(timer);
      timer = setInterval(() => {
        if (typed < text.length) { typed += 1; body.textContent = text.slice(0, typed); return; }
        rest += 1;
        // Long enough to read it twice, then on by itself.
        if (rest > 70 + text.length * 1.2) show();
      }, 34);
    }
    function forward() {
      const text = cards[index]?.[1] ?? '';
      if (typed < text.length) { typed = text.length; body.textContent = text; } else show();
    }
    function key(e) {
      if (!['Space', 'Enter', 'Escape'].includes(e.code)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') finish(); else forward();
    }

    running = { skip: finish };
    addEventListener('keydown', key, true);
    screen.addEventListener('click', forward);
    screen.hidden = false;
    show();
  });
}

export const showing = () => running !== null;
export const skip = () => running?.skip();

let paperTimer = 0;
/** A found document, held up without stopping the world. */
export function paper(author, text) {
  $('paperHead').textContent = author;
  $('paperText').textContent = text;
  $('paper').classList.add('shown');
  clearTimeout(paperTimer);
  paperTimer = setTimeout(hidePaper, 5000 + text.length * 70);
}

export function hidePaper() {
  clearTimeout(paperTimer);
  $('paper').classList.remove('shown');
}
