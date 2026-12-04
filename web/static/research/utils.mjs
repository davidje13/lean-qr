// base 16 alphabet, omitting any character pairs which may be ambiguous on
// low-resolution displays, and all vowels to reduce the chance of creating
// offensive words
const alphabet = '26789FGHKLMNPTWX';

export function randomStr(length) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  let r = '';
  for (let i = 0; i < length; ++i) {
    r += alphabet[array[i] & 0xf];
  }
  return r;
}

export function pageVisible() {
  return new Promise((resolve) => {
    if (window.visibilityState === 'hidden') {
      window.addEventListener('visibilitychange', resolve, { once: true });
    } else {
      resolve();
    }
  });
}

export function make(tag, attrs = {}, children = []) {
  const o = document.createElement(tag);
  Object.entries(attrs).map(([k, v]) => o.setAttribute(k, v));
  o.append(...children);
  return o;
}

export function makeButton(attrs, onClick, children = []) {
  const btn = make('button', { type: 'button', ...attrs }, children);
  if (onClick) {
    btn.addEventListener('click', onClick);
  }
  return btn;
}

export async function animateTransition(fn, types = []) {
  try {
    if (document.startViewTransition) {
      const tr = document.startViewTransition({ update: fn, types });
      await tr.updateCallbackDone;
    }
  } catch {
    fn();
  }
}

export function shuffle(list) {
  // Thanks, https://stackoverflow.com/a/6274381/1180785
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
}
