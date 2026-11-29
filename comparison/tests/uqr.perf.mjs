import { runPerformanceTest } from './common.mjs';

runPerformanceTest(
  'uqr',
  () => import('../build/uqr.mjs'),
  ({ renderUnicode }) =>
    (message) =>
      renderUnicode(message, { ecc: 'L', border: 4 }),
);
