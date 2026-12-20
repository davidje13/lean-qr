import { SubmitForm } from '../harness/SubmitForm.mjs';
import { diagnose, makeTest } from '../harness/test-runner.mjs';
import { getUADetails } from '../UserAgent.mjs';
import { make, makeButton } from '../utils.mjs';

export async function runLocal(container, title, manager, results) {
  await new Promise((resolve) => {
    title.textContent = ' \u2014 Introduction';
    container.replaceChildren(
      make('p', {}, [
        'Your browser will be tested for its ability to read various types of QR Code. This process should take a few seconds, and is fully automatic; you do not need to do anything.',
      ]),
      make('p', {}, [
        'Once the tests are complete, you will be shown the results (as well as automatically captured details about your browser) and given the choice of whether you wish to submit this data to be made publicly available, or discard it.',
      ]),
      make('div', { class: 'h big' }, [
        makeButton({}, () => window.location.reload(), ['Back']),
        makeButton({}, resolve, ['Begin']),
      ]),
    );
  });

  title.textContent = ' \u2014 Running';
  container.replaceChildren(
    make('p', {}, ['Please wait while the tests are completed\u2026']),
  );

  results.setClientData(await getUADetails());
  const canvas = make('canvas');
  while (true) {
    const test = manager.pickNextTest(results);
    if (!test) {
      break;
    }
    const result = results.get(test.key);
    result.begin(1);
    await browserDetectQR(canvas, test).then(
      () => result.pass(Date.now()),
      (err) => result.fail(Date.now(), err, { skipDependent: false }),
    );
  }

  const form = new SubmitForm(results);
  await form.display(container, title);
}

function browserDetectQR(canvas, test) {
  return Promise.race([
    (async () => {
      const detector = new BarcodeDetector({ formats: ['qr_code'] });
      makeTest(test, canvas, { scale: 10, forceNoise: false });
      const detected = await detector.detect(canvas);
      if (!detected.length) {
        throw new Error(`failed to detect QR Code`);
      }
      if (detected.length !== 1) {
        throw new Error(`detected ${detected.length} QR Codes`);
      }
      diagnose(test, detected[0].rawValue);

      makeTest(test, canvas, { scale: 10, forceNoise: true });
      const noisyDetected = await detector.detect(canvas);
      if (
        noisyDetected.length !== 1 ||
        noisyDetected[0].rawValue !== (test.expect ?? test.ascii)
      ) {
        throw new Error(
          `succeeded in simple case but failed on noisy background`,
        );
      }
    })(),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('timed out')), 1000),
    ),
  ]);
}
