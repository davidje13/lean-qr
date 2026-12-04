import { SubmitForm } from '../harness/SubmitForm.mjs';
import { diagnose, makeTest } from '../harness/test-runner.mjs';
import { animateTransition, make, makeButton, shuffle } from '../utils.mjs';

export async function runOffline(container, title, manager, results) {
  await new Promise((resolve) => {
    title.textContent = ' \u2014 Introduction';
    container.replaceChildren(
      make('p', {}, [
        `You will be asked to scan up to ${results.total()} QR Codes on your device. After scanning each code, click the button which matches the text your device displays. The whole process usually takes a little over 5 minutes.`,
      ]),
      make('p', {}, [
        'Once the tests are complete, you will be shown the results, asked to enter details about your device, and given the choice of whether you wish to submit this data to be made publicly available, or discard it.',
      ]),
      make('div', { class: 'h big' }, [
        makeButton({}, () => window.location.reload(), ['Back']),
        makeButton({}, resolve, ['Begin']),
      ]),
    );
  });

  const canvas = document.createElement('canvas');
  while (true) {
    const test = manager.pickNextTest(results);
    if (!test) {
      break;
    }
    const result = results.get(test.key);
    makeTest(test, canvas);
    const expect = test.expect ?? test.ascii;
    const options = [{ value: expect }, { value: '\uFFFD' }];
    let diagnoses = test.diagnoses ?? [];
    if (diagnoses.length > 2) {
      diagnoses = diagnoses.filter((o) => o.show);
    }
    for (const d of diagnoses) {
      options.push({ value: d.value });
    }
    if (!diagnoses.length) {
      options.push({ value: '31EZ' }); // these characters are not possible in the random values
    }

    title.textContent = ` \u2014 ${results.complete() + 1} / ${results.total()}: "${test.name}"`;
    await getUserAnswer(options, (buttons) =>
      animateTransition(() => {
        result.begin(1);
        container.replaceChildren(canvas, make('div', { class: 'h' }, buttons));
      }, ['next']),
    )
      .then((observed) => {
        diagnose(test, observed);
        result.pass(Date.now());
      })
      .catch((err) => result.fail(Date.now(), err));
  }

  const form = new SubmitForm(results);
  await form.display(container, title);
}

function getUserAnswer(options, addButtons) {
  return new Promise((resolve, reject) => {
    const buttons = [];
    for (const option of options) {
      buttons.push(
        makeButton(
          { class: 'zoom', translate: option.label ? undefined : 'no' },
          () => (option.error ? reject(option.error) : resolve(option.value)),
          [option.label ?? option.value],
        ),
      );
    }
    shuffle(buttons);
    buttons.push(
      makeButton({}, () => reject(new Error('unexpected value')), [
        '[Something else]',
      ]),
    );
    buttons.push(
      makeButton({}, () => resolve(''), ['[QR Code detected but no message]']),
    );
    buttons.push(
      makeButton({}, () => reject(new Error('failed to detect QR Code')), [
        '[QR Code not detected]',
      ]),
    );
    for (const button of buttons) {
      button.disabled = true;
    }
    buttons.push(
      makeButton({}, () => reject(new Error('skipped')), ['[skip]']),
    );
    addButtons(buttons).then(() => {
      // force a delay of a realistic time to scan the next code,
      // to avoid accidental double-clicks
      setTimeout(() => {
        for (const button of buttons) {
          button.disabled = false;
        }
      }, 1000);
    });
  });
}
