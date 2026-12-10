import { make } from '../utils.mjs';
import { makeDropHandler } from './dropHandler.mjs';
import { readData } from './reader.mjs';

const items = [];

const columns = [
  { label: 'Submitted', value: (o) => new Date(o.submitted).toISOString() },
  {
    label: 'Hardware',
    value: (o) =>
      `${o.info.manufacturer} ${o.info.hardware} ${o.info.hardwareVersion}`,
  },
  { label: 'OS', value: (o) => o.info.os },
  {
    label: 'Software',
    value: (o) => `${o.info.software} ${o.info.softwareVersion}`,
  },
  { label: 'Other', value: (o) => o.info.other },
  { label: 'Test Type', value: (o) => o.results.type },
];

const allTestKeys = new Set();

function redraw() {
  const sortedKeys = [...allTestKeys].sort(niceSort);

  document.body.replaceChildren(
    make('h1', {}, ['QR Code Reader Test Analysis']),
    make('table', {}, [
      make('thead', {}, [
        make('tr', {}, [
          ...columns.map((c) => make('th', {}, [c.label])),
          ...sortedKeys.map((k) => make('th', { class: 'r' }, [k])),
        ]),
      ]),
      make(
        'tbody',
        {},
        items.map((item) =>
          make('tr', {}, [
            ...columns.map((c) =>
              make('td', { title: (c.title ?? c.value)(item) }, [
                c.value(item),
              ]),
            ),
            ...sortedKeys.map((k) => {
              const v = item.results.results.find((r) => r.key === k);
              return make(
                'td',
                {
                  class: `r ${v?.state ?? ''} ${v?.state === 'fail' && v.message === 'succeeded in simple case but failed on noisy background' ? 'noise' : ''}`,
                  title: v
                    ? `${k}: ${v.state} ${v.observed ?? ''} ${v.message ?? ''}`
                    : `${k}: not part of this test`,
                },
                [v?.state ?? '-'],
              );
            }),
          ]),
        ),
      ),
    ]),
  );
}

const isDigit = (c) => c >= 0x30 && c < 0x3a;

const basicSort = (a, b) => (a === b ? 0 : a > b ? 1 : -1);
const iSort = (a, b) => {
  const al = (a ?? '').trim().toLowerCase();
  const bl = (b ?? '').trim().toLowerCase();
  return al === bl ? 0 : al > bl ? 1 : -1;
};

const numSep = /(?<=\d)(?=[^\d])|(?<=[^\d])(?=\d)/g;
function niceSort(a, b) {
  const ap = a.split(numSep);
  const bp = b.split(numSep);
  for (let i = 0; i < ap.length; ++i) {
    const ac = ap[i];
    const bc = bp[i] ?? '';
    if (ac !== bc) {
      if (isDigit(ac.charCodeAt(0)) && isDigit(bc.charCodeAt(0))) {
        const av = Number.parseInt(ac);
        const bv = Number.parseInt(bc);
        if (av !== bv) {
          return basicSort(av, bv);
        }
      } else {
        return basicSort(ac, bc);
      }
    }
  }
  return basicSort(ap.length, bp.length);
}

makeDropHandler(window, document.body, async (dropped) => {
  for (let i = 0; i < dropped.length; ++i) {
    const data = await dropped[i].getAsFile().text();
    for (const item of readData(data)) {
      items.push(item);
      for (const r of item.results.results) {
        allTestKeys.add(r.key);
      }
    }
  }
  items.sort(
    (a, b) =>
      iSort(a.info.manufacturer, b.info.manufacturer) ||
      iSort(a.info.hardware, b.info.hardware) ||
      iSort(a.info.hardwareVersion, b.info.hardwareVersion),
  );
  redraw();
});
