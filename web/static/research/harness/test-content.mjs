import { mode, correction } from '../../../../src/index.mjs';
import { randomStr } from '../utils.mjs';

const CHARSETS = [
  { id: 'iso-8859-1', name: 'ECI 3 (Latin-1)', show: true },
  { id: 'iso-8859-2', name: 'ECI 4 (Latin-2)' },
  { id: 'iso-8859-3', name: 'ECI 5 (Latin-3)' },
  { id: 'iso-8859-4', name: 'ECI 6 (Latin-4)' },
  { id: 'iso-8859-5', name: 'ECI 7 (Latin/Cyrillic)' },
  { id: 'iso-8859-6', name: 'ECI 8 (Latin/Arabic)' },
  { id: 'iso-8859-7', name: 'ECI 9 (Latin/Greek)' },
  { id: 'iso-8859-8', name: 'ECI 10 (Latin/Hebrew)' },
  { id: 'iso-8859-9', name: 'ECI 11 (Latin-5)' },
  { id: 'iso-8859-10', name: 'ECI 12 (Latin-6)' },
  { id: 'iso-8859-11', name: 'ECI 13 (Latin/Thai)' },
  { id: 'iso-8859-13', name: 'ECI 15 (Latin-7)' },
  { id: 'iso-8859-14', name: 'ECI 16 (Latin-8)' },
  { id: 'iso-8859-15', name: 'ECI 17 (Latin-9)' },
  { id: 'iso-8859-16', name: 'ECI 18 (Latin-10)' },
  { id: 'shift_jis', name: 'ECI 20 (Shift JIS)', show: true },
  { id: 'windows-1250', name: 'ECI 21 (Windows-1250)' },
  { id: 'windows-1251', name: 'ECI 22 (Windows-1251)' },
  { id: 'windows-1252', name: 'ECI 23 (Windows-1252)' },
  { id: 'windows-1256', name: 'ECI 24 (Windows-1256)' },
  { id: 'utf-16be', name: 'ECI 25 (UTF-16BE)' },
  { id: 'utf-8', name: 'ECI 26 (UTF-8)', show: true },
  // 27 ASCII
  { id: 'big5', name: 'ECI 28 (Big5)' },
  // 29 GB/T 2312
  // 30 KS X 1001
  { id: 'gbk', name: 'ECI 31 (GBK)' },
  { id: 'gb18030', name: 'ECI 32 (GB 18030)' },
  { id: 'utf-16le', name: 'ECI 33 (UTF-16LE)' },
  // 34 UTF-32BE
  // 35 UTF-32LE

  // Misc encodings supported by TextDecoder but not assigned ECI values
  { id: 'ibm866', name: 'IBM 866' },
  { id: 'koi8-r', name: 'koi8-r' },
  { id: 'koi8-u', name: 'koi8-u' },
  { id: 'macintosh', name: 'macintosh' },
  { id: 'windows-1253', name: 'Windows-1253' },
  { id: 'windows-1255', name: 'Windows-1255' },
  { id: 'windows-1257', name: 'Windows-1257' },
  { id: 'windows-1258', name: 'Windows-1258' },
  { id: 'x-mac-cyrillic', name: 'x-mac-cyrillic' },
  { id: 'euc-jp', name: 'euc-jp' },
  { id: 'iso-2022-jp', name: 'ISO-2022-jp' },
  { id: 'euc-kr', name: 'euc-kr' },
];

const TEST_ECIs = [
  { eci: 2, name: 'Code Page 437', bytes: [0xb2], expect: '\u2593' },
  { eci: 3, name: 'Latin-1', bytes: [0xc2, 0xa3], expect: '\xC2\xA3' },
  { eci: 4, name: 'Latin-2', bytes: [0xa3], expect: '\u0141' },
  { eci: 5, name: 'Latin-3', bytes: [0xa1], expect: '\u0126' },
  { eci: 6, name: 'Latin-4', bytes: [0xa2], expect: '\u0138' },
  { eci: 7, name: 'Latin/Cyrillic', bytes: [0xa2], expect: '\u0402' },
  { eci: 8, name: 'Latin/Arabic', bytes: [0xbf], expect: '\u061F' },
  { eci: 9, name: 'Latin/Greek', bytes: [0xd3], expect: '\u03A3' },
  { eci: 10, name: 'Latin/Hebrew', bytes: [0xaa], expect: '\u00D7' },
  { eci: 11, name: 'Latin-5', bytes: [0xfd], expect: '\u0131' },
  { eci: 12, name: 'Latin-6', bytes: [0xff], expect: '\u0138' },
  { eci: 13, name: 'Latin/Thai', bytes: [0xdf], expect: '\u0E3F' },
  { eci: 15, name: 'Latin-7', bytes: [0xaf], expect: '\u00C6' },
  { eci: 16, name: 'Latin-8', bytes: [0xa4], expect: '\u010A' },
  { eci: 17, name: 'Latin-9', bytes: [0xa4], expect: '\u20AC' },
  { eci: 18, name: 'Latin-10', bytes: [0xbc], expect: '\u0152' },
  { eci: 20, name: 'Shift-JIS', bytes: [0x82, 0x81], expect: '\uFF41' },
  {
    eci: 21,
    name: 'Windows-1250',
    bytes: [0x80, 0x8c],
    expect: '\u20AC\u015A',
  },
  { eci: 22, name: 'Windows-1251', bytes: [0x80], expect: '\u0402' },
  { eci: 23, name: 'Windows-1252', bytes: [0x80], expect: '\u20AC' },
  { eci: 24, name: 'Windows-1256', bytes: [0xbf], expect: '\u061F' },
  {
    eci: 25,
    name: 'UTF-16BE',
    bytes: [0x00, 0xa3, 0xd8, 0x3d, 0xde, 0x0a],
    expect: '\u00A3\u{1F60A}',
  },
  {
    eci: 26,
    name: 'UTF-8',
    bytes: [0xc2, 0xa3, 0xe2, 0x80, 0xa1],
    expect: '\u00A3\u2021',
  },
  { eci: 27, name: 'US-ASCII', bytes: [0x41], expect: 'A' },
  { eci: 28, name: 'Big5', bytes: [0xa1, 0x48], expect: '\uFF1F' },
  { eci: 29, name: 'GB/T 2312', bytes: [0xa1, 0xad], expect: '\u2026' },
  { eci: 30, name: 'KS X 1001', bytes: [0x5c, 0xa1, 0xc5], expect: '\\\u2234' },
  { eci: 31, name: 'GBK', bytes: [0xa1, 0xef], expect: '\u2605' },
  { eci: 32, name: 'GB 18030', bytes: [0xa2, 0xa7], expect: '\u2176' },
  {
    eci: 33,
    name: 'UTF-16LE',
    bytes: [0xa3, 0x00, 0x3d, 0xd8, 0x0a, 0xde],
    expect: '\u00A3\u{1F60A}',
  },
  {
    eci: 34,
    name: 'UTF-32BE',
    bytes: [0x00, 0x00, 0x00, 0xa3, 0x00, 0x01, 0xf6, 0x0a],
    expect: '\u00A3\u{1F60A}',
  },
  {
    eci: 35,
    name: 'UTF-32LE',
    bytes: [0xa3, 0x00, 0x00, 0x00, 0x0a, 0xf6, 0x01, 0x00],
    expect: '\u00A3\u{1F60A}',
  },
  { eci: 170, name: 'ISO 646 INV', bytes: [0x42], expect: 'B' },

  {
    eci: 0,
    name: 'Code Page 437 + GLI',
    nonstandard: true,
    bytes: [0xb2],
    expect: '\u2593',
  },
  {
    eci: 1,
    name: 'Latin-1 + GLI',
    nonstandard: true,
    bytes: [0xc2, 0xa3],
    expect: '\xC2\xA3',
  },
];

export const TEST_HIERARCHY = [
  // first test just confirms user is able to scan a code at all, and checks basic URL handling
  {
    name: 'ASCII and URL handling',
    sub: [
      { name: 'ASCII', key: 'ascii', ascii: 'AaBb', expect: 'AaBb' },
      {
        name: 'URL encoding',
        key: 'url',
        ascii: 'a%20b%25c',
        expect: 'a b%c',
        onlyNetwork: true,
      },
    ],
  },

  // check for basic features which are needed for other tests
  {
    name: 'Modes',
    require: ['ascii'],
    sub: [
      {
        name: 'Multiple segments',
        key: 'multi',
        data: mode.multi(mode.ascii('a'), mode.ascii('b')),
        expect: 'ab',
        diagnoses: [{ value: 'a', description: 'subsequent segments dropped' }],
      },
      {
        name: 'Core modes',
        require: ['multi'],
        sub: [
          {
            name: 'Numeric',
            key: 'num',
            data: mode.numeric('123'),
            expect: '123',
          },
          {
            name: 'Alphanumeric',
            key: 'alnum',
            data: mode.alphaNumeric('ABC123.'),
            expect: 'ABC123.',
          },
          {
            name: 'ASCII mixed encodings',
            key: 'mixed',
            require: ['num', 'alnum'],
            data: mode.multi(
              mode.ascii('a'),
              mode.numeric('1'),
              mode.alphaNumeric('A'),
              mode.ascii('b'),
            ),
            expect: 'a1Ab',
            diagnoses: [
              { value: 'a', description: 'subsequent segments dropped' },
            ],
          },
        ],
      },
    ],
  },

  // check for encoding support
  {
    name: 'Encodings',
    require: ['ascii', 'multi'],
    sub: [
      {
        name: 'Latin-1 / UTF-8',
        sub: [
          {
            name: 'Default to ECI 3 (UTF-8-looking sequence)',
            key: 'ed-utf8',
            ascii: '\xE2\xA6\xA9\xC2\xA3.',
            expect: '\xE2\xA6\xA9\xC2\xA3.',
            diagnoses: makeEncodingDiagnoses(
              new Uint8Array([0xe2, 0xa6, 0xa9, 0xc2, 0xa3, 0x2e]),
              '\xE2\xA6\xA9\xC2\xA3.',
            ),
          },
          {
            name: 'ECI 3 with ASCII subset',
            key: 'e3a',
            data: mode.iso8859_1('abc'),
            expect: 'abc',
          },
          {
            name: 'ECI 26 with ASCII subset',
            key: 'e26a',
            data: mode.utf8('abc'),
            expect: 'abc',
          },
          {
            name: 'Explicit ECI 3 with UTF-8-looking sequence',
            key: 'e3-ambig',
            data: mode.iso8859_1('\xE2\xA6\xA9\xC2\xA3.'),
            expect: '\xE2\xA6\xA9\xC2\xA3.',
            diagnoses: makeEncodingDiagnoses(
              new Uint8Array([0xe2, 0xa6, 0xa9, 0xc2, 0xa3, 0x2e]),
              '\xE2\xA6\xA9\xC2\xA3.',
            ),
          },
        ],
      },

      {
        name: 'Shift-JIS',
        sub: [
          {
            name: 'Shift-JIS with CJK character',
            key: 'sjis',
            data: mode.shift_jis('\u4E95'),
            expect: '\u4E95',
          },
          {
            name: 'Shift-JIS with Cyrillic character',
            key: 'sjis-c',
            data: mode.shift_jis('\u0444'),
            expect: '\u0444',
          },
          {
            name: 'Non-ASCII mixed encodings',
            key: 'mixed2',
            require: ['alnum', 'sjis-c'],
            data: mode.multi(
              mode.ascii('a'),
              mode.alphaNumeric('A'),
              mode.shift_jis('\u0444'),
              mode.ascii('b'),
            ),
            expect: 'aA\u0444b',
            diagnoses: [
              { value: 'a', description: 'subsequent segments dropped' },
              {
                value: 'aA',
                description: 'Shift-JIS segment and following content dropped',
              },
              { value: 'aAb', description: 'Shift-JIS segment dropped' },
              {
                value: 'aA\uFFFDb',
                description: 'Shift-JIS segment unreadable',
              },
            ],
          },
        ],
      },

      {
        name: 'ECI',
        sub: [
          {
            name: 'Mixed ECI',
            key: 'mixed-eci',
            data: mode.multi(
              mode.eci(7),
              mode.bytes([0xa2]),
              mode.eci(8),
              mode.bytes([0xbf]),
            ),
            expect: '\u0402\u061F',
            diagnoses: makeEncodingDiagnoses(new Uint8Array([0xa2, 0xbf])),
          },
          {
            name: 'ECI 2-18', // should have wide support
            combineRequire: ['mixed-eci'],
            sub: TEST_ECIs.filter((c) => !c.nonstandard && c.eci <= 18).map(
              makeECITest,
            ),
          },
          {
            name: 'ECI 20-26',
            combineRequire: ['mixed-eci'],
            sub: TEST_ECIs.filter(
              (c) => !c.nonstandard && c.eci > 18 && c.eci <= 26,
            ).map(makeECITest),
          },
        ],
      },
    ],
  },

  {
    name: 'Default to ECI 3 (Latin-1-looking sequence)',
    key: 'ed-l1',
    require: ['ascii', 'multi'],
    ascii: '\xA30',
    expect: '\xA30',
    diagnoses: makeEncodingDiagnoses(new Uint8Array([0xa3, 0x30]), '\xA3\x30'),
  },

  {
    name: 'Explicit ECI 26 with latin-1-looking sequence',
    key: 'e26-ambig',
    data: mode.utf8('gro\u07EE'), // looks like "groß®" in latin-1
    expect: 'gro\u07EE',
    diagnoses: makeEncodingDiagnoses(
      new Uint8Array([0x67, 0x72, 0x6f, 0xdf, 0xae]),
      'gro\u07EE',
    ),
  },

  {
    name: 'Inverted',
    key: 'inv',
    ascii: randomStr(4),
    generate: { maxCorrection: correction.L },
    display: { on: [255, 255, 255, 255], off: [0, 0, 0, 255] },
  },
  {
    name: 'Thin padding',
    key: 'p1',
    nonstandard: true,
    ascii: randomStr(4),
    generate: { maxCorrection: correction.L },
    display: { pad: 1 },
  },
  {
    name: 'No padding',
    key: 'p0',
    nonstandard: true,
    ascii: randomStr(4),
    generate: { maxCorrection: correction.L },
    display: { pad: 0 },
  },
  {
    name: 'Inverted + thin padding',
    key: 'inv-p1',
    nonstandard: true,
    ascii: randomStr(4),
    generate: { maxCorrection: correction.L },
    display: { pad: 1, on: [255, 255, 255, 255], off: [0, 0, 0, 255] },
  },
  {
    name: 'Inverted + no padding',
    key: 'inv-p0',
    nonstandard: true,
    ascii: randomStr(4),
    generate: { maxCorrection: correction.L },
    display: { pad: 0, on: [255, 255, 255, 255], off: [0, 0, 0, 255] },
  },
  {
    name: 'Mirrored',
    key: 'mirror',
    ascii: randomStr(4),
    generate: { maxCorrection: correction.L },
    mirror: true,
  },
  ...seq(1, 40).map((v) => ({
    name: `Version ${v}`,
    key: `v${v}`,
    skippable: v % 20 !== 0,
    ascii: randomStr(4),
    generate: { minVersion: v, maxCorrection: correction.L },
  })),
  ...['L', 'M', 'Q', 'H'].map((c) => ({
    name: `${c} Correction`,
    key: `c${c}`,
    skippable: true,
    ascii: randomStr(4),
    generate: { minCorrection: correction[c], maxCorrection: correction[c] },
  })),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((m) => ({
    name: `Mask ${m}`,
    key: `m${m}`,
    skippable: true,
    ascii: randomStr(4),
    generate: { mask: m, maxCorrection: correction.L },
  })),

  {
    name: 'ECI 27-30, 170', // may have less support
    require: ['ascii', 'multi', 'e25', 'e26'],
    combineRequire: ['mixed-eci'],
    sub: TEST_ECIs.filter(
      (c) => !c.nonstandard && ((c.eci > 26 && c.eci <= 30) || c.eci === 170),
    ).map(makeECITest),
  },

  {
    name: 'ECI 31+', // newest
    require: ['ascii', 'multi', 'e30'],
    combineRequire: ['mixed-eci'],
    sub: TEST_ECIs.filter(
      (c) => !c.nonstandard && c.eci > 30 && c.eci !== 170,
    ).map(makeECITest),
  },

  {
    name: 'ECI 0-1 (deprecated)',
    require: ['ascii', 'multi', 'e3', 'e26'],
    combineRequire: ['mixed-eci'],
    nonstandard: true,
    sub: TEST_ECIs.filter((c) => c.nonstandard).map(makeECITest),
  },

  {
    name: 'Custom trailer data 0000',
    key: 't0000',
    nonstandard: true,
    ascii: randomStr(4),
    generate: {
      trailer: 0x0000,
      minVersion: 20,
      maxCorrection: correction.L,
    },
  },
  {
    name: 'Custom trailer data ABCD',
    key: 'tABCD',
    nonstandard: true,
    ascii: randomStr(4),
    generate: {
      trailer: 0xabcd,
      minVersion: 20,
      maxCorrection: correction.L,
    },
  },
];

function makeECITest(c) {
  return {
    name: `ECI ${c.eci} (${c.name})`,
    nonstandard: c.nonstandard,
    key: `e${c.eci}`,
    data: mode.multi(mode.eci(c.eci), mode.bytes(c.bytes)),
    expect: c.expect,
    diagnoses: makeEncodingDiagnoses(new Uint8Array(c.bytes), c.expect),
  };
}

function seq(from, to) {
  const r = [];
  for (let i = from; i <= to; ++i) {
    r.push(i);
  }
  return r;
}

function makeEncodingDiagnoses(bytes, expect = '') {
  const interpretations = new Map();
  const partialInterpretations = new Map();
  for (const cs of CHARSETS) {
    try {
      const v = new TextDecoder(cs.id).decode(bytes);
      if (v && v !== expect && !v.includes('\uFFFD')) {
        let l = interpretations.get(v);
        if (!l) {
          l = [];
          interpretations.set(v, l);
        }
        l.push(cs);
        if (v.length > 1) {
          const sub = v.substring(1);
          let l = partialInterpretations.get(sub);
          if (!l) {
            l = [];
            partialInterpretations.set(sub, l);
          }
          l.push(cs);
        }
      }
    } catch {}
  }
  const diagnoses = [];
  for (const [value, charsets] of interpretations) {
    diagnoses.push({
      value,
      description: `interpreted as ${charsets.map((cs) => cs.name).join(' or ')}`,
      show: charsets.some((c) => c.show),
    });
  }
  for (const [value, charsets] of partialInterpretations) {
    if (!interpretations.has(value) && charsets.length === 1) {
      diagnoses.push({
        value,
        description: `interpreted as partial ${charsets.map((cs) => cs.name).join(' or ')}`,
        show: charsets.some((c) => c.show),
      });
    }
  }
  return diagnoses;
}
