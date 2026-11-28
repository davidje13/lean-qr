import { mode, generate } from '../../../../src/index.mjs';
import { ExpectationError } from './TestResults.mjs';

export function makeTest(test, canvas, { scale = 1, forceNoise } = {}) {
  const ctx = canvas.getContext('2d');
  const content = test.data ?? mode.ascii(test.ascii);
  const imageData = generate(content, test.generate ?? {}).toImageData(ctx, {
    ...VANILLA_DISPLAY,
    ...(test.display ?? {}),
  });
  if (test.mirror) {
    mirror(imageData);
  }

  const noise =
    forceNoise ??
    (Object.keys(test.generate ?? {}).length > 0 ||
      Object.keys(test.display ?? {}).length > 0);

  const noisySurround = noise ? 20 : 0;
  const ww = imageData.width + noisySurround * 2;
  const hh = imageData.height + noisySurround * 2;
  canvas.width = ww * scale;
  canvas.height = hh * scale;
  if (noisySurround) {
    const back = ctx.createImageData(ww, hh);
    makeNoise(back);
    ctx.putImageData(back, 0, 0);
    ctx.putImageData(imageData, noisySurround, noisySurround);
  } else {
    ctx.putImageData(imageData, 0, 0);
  }
  if (scale > 1) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, 0, 0, ww, hh, 0, 0, ww * scale, hh * scale);
  }
}

export function diagnose(test, observed) {
  const expect = test.expect ?? test.ascii;
  if (observed === expect) {
    return;
  }
  for (const diagnosis of test.diagnoses ?? []) {
    if (observed === diagnosis.value) {
      throw new ExpectationError(observed, diagnosis.description);
    }
  }
  if (!observed) {
    throw new ExpectationError(
      '',
      'detected QR Code but failed to read content',
    );
  }
  if (observed.includes('\uFFFD')) {
    throw new ExpectationError(observed, 'interpreted as unknown encoding');
  }
  throw new ExpectationError(observed, `expected ${JSON.stringify(expect)}`);
}

function mirror(imageData) {
  const w = imageData.width;
  const h = imageData.height;
  const pxData = new Uint32Array(
    imageData.data.buffer,
    imageData.data.byteOffset,
  );
  const w2 = w >>> 1;
  for (let y = 0; y < h; ++y) {
    const p = y * w;
    for (let x = 0; x < w2; ++x) {
      [pxData[p + x], pxData[p + w - x - 1]] = [
        pxData[p + w - x - 1],
        pxData[p + x],
      ];
    }
  }
}

function makeNoise(imageData) {
  const w = imageData.width;
  const h = imageData.height;
  for (let y = 0; y < h; ++y) {
    for (let x = 0; x < w; ++x) {
      const p = (y * w + x) * 4;
      imageData.data[p + 2] =
        imageData.data[p + 1] =
        imageData.data[p] =
          (x + y) & 1 ? 255 : 0;
      imageData.data[p + 3] = 255;
    }
  }
}

const VANILLA_DISPLAY = {
  on: [0, 0, 0, 255],
  off: [255, 255, 255, 255],
};

export function makeLink(base, tests) {
  let start = base + '?type=net';
  const parts = [];
  for (const test of tests) {
    if (test.data) {
      parts.push(mode.utf8(`&${test.key}=`), test.data);
    } else if (test.ascii) {
      start += `&${test.key}=${test.ascii}`;
    } else {
      parts.push(mode.utf8(`&${test.key}=${test.text}`));
    }
  }
  return mode.multi(mode.ascii(start), ...parts);
}
