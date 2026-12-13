import { SubmitForm } from '../harness/SubmitForm.mjs';
import { diagnose, makeLink, makeTest } from '../harness/test-runner.mjs';
import {
  animateTransition,
  make,
  makeButton,
  pageVisible,
  randomStr,
} from '../utils.mjs';

export async function runNetwork(container, title, manager, results) {
  await new Promise((resolve) => {
    title.textContent = ' \u2014 Introduction';
    container.replaceChildren(
      make('p', {}, [
        'You will be shown a series of QR Codes containing links. Please scan each code as it appears and follow the link. The test results will be captured automatically, along with information about the device you are using, and a new QR Code will be displayed. The whole process usually takes less than 5 minutes.',
      ]),
      make('p', {}, [
        `In total, you will need to scan between ${manager.minimumTests()} and ${results.total()} QR Codes (the better your device\u2019s support for QR Code features, the fewer codes it will need to scan).`,
      ]),
      make('p', {}, [
        'Note that your device may be unable to scan some of these QR Codes. This is expected, and is part of the test. If you encounter a QR Code which is not scanning, try switching to a different app and back again (to confirm that it is not a momentary glitch), then click the "Code not scanning" button beneath the QR Code if it still will not scan.',
      ]),
      make('p', {}, [
        'Once you have finished scanning all the codes, you will be shown the results (as well as automatically captured details about your device) and given the choice of whether you wish to submit this data to be made publicly available, or discard it.',
      ]),
      make('div', { class: 'h big' }, [
        makeButton({}, () => window.location.reload(), ['Back']),
        makeButton({}, resolve, ['Begin']),
      ]),
    );
  });
  container.replaceChildren(make('p', {}, ['Please wait...']));

  let previousNoScan = false;
  const attempted = new Set();
  while (true) {
    const test = manager.pickNextTest(results, { allowBatch: true });
    if (!test) {
      break;
    }
    if (!test.parts.length) {
      window.diagnosticsService?.error(`Empty test: ${test.name}`);
      break;
    }
    for (const t of test.parts) {
      results.get(t.key).begin(test.parts.length);
    }
    if (!previousNoScan || !results.pass()) {
      const identifier = test.parts.map((p) => p.key).join('.');
      if (attempted.has(identifier)) {
        window.diagnosticsService?.error(
          `Attempted to run same test twice: ${test.name} ${identifier}`,
        );
        for (const t of test.parts) {
          results
            .get(t.key)
            .fail(resultTime, new Error('Internal error: test harness loop'));
        }
        continue;
      } else {
        attempted.add(identifier);
      }
    }
    title.textContent = ` \u2014 ${test.name}`;
    const { begin, answerRaw, answerParts, client, request } =
      await runNetworkStage(container, test);
    const resultTime = Date.now();
    results.setClientData(client);
    if (answerRaw !== null) {
      previousNoScan = false;
      results.addRawResult({
        keys: test.parts.map((p) => p.key),
        q: answerRaw,
        time: resultTime,
        delay: resultTime - begin,
        request,
      });
    } else if (previousNoScan && results.pass() > 0) {
      previousNoScan = false;
      // two consecutive QR Codes have failed to scan; this may mean the
      // device is "stuck" and only the first scan should be considered
      // failed (this behaviour is observed with iPhones). Show a test
      // code which should scan successfully. If it fails, show guidance
      // and have the user retry the second scan.
      const outcome = await recover(container, title);
      if (outcome === 'rerun') {
        continue; // retry current test rather than recording potentially invalid results
      } else if (outcome === 'stop') {
        break; // jump to submission with partial results
      }
    } else {
      previousNoScan = true;
    }
    for (const t of test.parts) {
      const handler = results.get(t.key);
      const observed = answerParts.get(t.key);
      if (observed === null) {
        handler.lost(resultTime);
      } else {
        try {
          diagnose(t, observed);
          handler.pass(resultTime);
        } catch (err) {
          handler.fail(resultTime, err);
        }
      }
    }
  }

  const form = new SubmitForm(results);
  await form.display(container, title);
}

async function runNetworkStage(container, test) {
  const canvas = document.createElement('canvas');
  const identifier = test.parts.map((p) => p.key).join('.');
  let consecFailures = 0;
  while (true) {
    const begin = Date.now();
    const waitTimeout = setTimeout(() => {
      animateTransition(() => {
        container.replaceChildren(make('p', {}, 'Please wait\u2026'));
      }, ['next']);
    }, 1000);
    const offlineTimeout = setTimeout(() => {
      container.replaceChildren(
        make('p', {}, 'Please check your internet connection.'),
      );
    }, 6000);
    const basePath = await getCommunicationURL(identifier);
    clearTimeout(waitTimeout);
    clearTimeout(offlineTimeout);
    try {
      makeTest({ ...test, data: makeLink(basePath, test.parts) }, canvas);
    } catch (err) {
      if (consecFailures === 0) {
        window.diagnosticsService?.error(
          `failed to create QR Code for ${identifier}`,
          err,
        );
        await new Promise((resolve) => {
          container.replaceChildren(
            make('p', {}, [
              'Something went wrong. This error has been recorded. You might be able to continue by retrying.',
            ]),
            make('div', { class: 'h' }, [makeButton({}, resolve, ['Retry'])]),
          );
        });
      } else {
        await new Promise((resolve) => {
          container.replaceChildren(
            make('p', {}, ['Retry failed.']),
            make('div', { class: 'h' }, [
              makeButton({}, resolve, ['Skip to next code']),
            ]),
          );
        });
        return {
          begin,
          answerRaw: 'error',
          answerParts: new URLSearchParams(),
          client: null,
          request: null,
        };
      }
      ++consecFailures;
      continue;
    }
    consecFailures = 0;

    let tmNoScan;
    let tmExpire;
    const buttons = [];
    const ac = new AbortController();
    const answer = await new Promise((resolve) => {
      const noScan = makeButton({}, () => resolve({ state: 'noscan' }), [
        'Code not scanning? Click here.',
      ]);
      noScan.style.visibility = 'hidden';
      const retry = makeButton({}, () => resolve({ state: 'retry' }), [
        'Retry',
      ]);
      retry.style.display = 'none';
      buttons.push(noScan, retry);

      animateTransition(() => {
        container.replaceChildren(
          canvas,
          make('div', { class: 'h sm' }, buttons),
        );
      }, ['next']);
      tmNoScan = setTimeout(() => {
        noScan.style.visibility = 'visible';
      }, 3000);
      const expired = () => {
        clearTimeout(tmExpire);
        tmExpire = null;
        canvas.replaceWith(
          make('div', { class: 'expired' }, ['QR Code expired.']),
        );
        noScan.replaceChildren('Code failed to scan');
        retry.style.display = 'inline';
      };
      tmExpire = setTimeout(expired, (5 * 60 - 30) * 1000);
      pollCommunicationURL(basePath, ac.signal).then(
        (data) => {
          if (data) {
            resolve({ state: 'data', data });
          } else if (tmExpire) {
            expired();
          }
        },
        () => {},
      );
    });
    ac.abort();
    for (const button of buttons) {
      button.disabled = true;
    }
    clearTimeout(tmNoScan);
    clearTimeout(tmExpire);
    switch (answer.state) {
      case 'data':
        canvas.replaceWith(make('div', { class: 'icon' }, ['\u2705\uFE0F']));
        await new Promise((resolve) => setTimeout(resolve, 1000));
        return {
          begin,
          answerRaw: answer.data.q,
          answerParts: new URLSearchParams(answer.data.q),
          client: answer.data.client,
          request: answer.data.request,
        };
      case 'noscan':
        canvas.replaceWith(make('div', { class: 'icon' }, ['\u274C\uFE0F']));
        await new Promise((resolve) => setTimeout(resolve, 1000));
        return {
          begin,
          answerRaw: null,
          answerParts: new URLSearchParams(),
          client: null,
          request: null,
        };
      case 'retry':
        break; // loop
    }
  }
}

async function recover(container, title) {
  let failures = 0;
  while (true) {
    title.textContent = ' \u2014 Confirmation';
    const confirmation = await runNetworkStage(container, {
      parts: [{ key: 'confirm', ascii: 'y' }],
    });
    if (confirmation.answerParts.get('confirm') === 'y') {
      break;
    }
    // test code failed to scan: show guidance then retry previous test

    ++failures;
    if (failures === 1) {
      await new Promise((resolve) => {
        title.textContent = ' \u2014 Scanner error';
        container.replaceChildren(
          make('p', {}, [
            'Your device appears to be "stuck". This happens for some devices after scanning an unsupported QR Code. Switching to another app and back again is usually enough to fix this. If that does not work, fully closing and re-opening the camera / scanner app, or even restarting the device, may be required. When you are ready: press "Ready" to scan a QR Code which will confirm if the issue has been resolved.',
          ]),
          make('div', { class: 'h' }, [makeButton({}, resolve, ['Ready'])]),
        );
      });
    } else {
      const choice = await new Promise((resolve) => {
        title.textContent = ' \u2014 Scanner error';
        container.replaceChildren(
          make('p', {}, [
            'Your device is still stuck. Press "retry" if you wish to try again (note that fully closing and re-opening the camera / scanner app, or even restarting the device, may be required). If you are unable to resolve the issue, click "report" to skip to the end of the test where you can fill in your device details to be submitted along with your results so far.',
          ]),
          make('div', { class: 'h' }, [
            makeButton({}, () => resolve(true), ['Retry']),
            makeButton({}, () => resolve(false), ['Report']),
          ]),
        );
      });
      if (!choice) {
        return 'stop';
      }
    }
  }
  if (!failures) {
    return 'next';
  }

  await new Promise((resolve) => {
    title.textContent = ' \u2014 Error resolved';
    container.replaceChildren(
      make('p', {}, [
        'Your device is scanning QR Codes correctly again. Press "Continue" to continue with the test. Don\u2019t worry if you encounter more unscannable codes; most devices are not able to scan all of them.',
      ]),
      make('div', { class: 'h' }, [
        makeButton({}, resolve, ['Continue testing']),
      ]),
    );
  });
  return 'rerun';
}

async function getCommunicationURL(identifier) {
  // the identifier is not used by the code, but is included
  // in access logs which can be useful for debugging issues
  let delay = 5000;
  while (true) {
    const id = randomStr(20);
    const path = `/r/${encodeURIComponent(id)}`;
    try {
      const rPut = await fetch(
        `${path}?${new URLSearchParams({ for: identifier })}`,
        { method: 'PUT' },
      );
      switch (rPut.status) {
        case 201: // success
          return new URL(path, document.location.href);
        case 409: // duplicate; try another ID (no backoff)
          await new Promise((resolve) => setTimeout(resolve, 100));
          break;
        case 507: // server busy
        default:
          throw new Error(`HTTP error ${rPut.status}`);
      }
    } catch (err) {
      console.warn('failed to get communication ID', err);
      await new Promise((resolve) => setTimeout(resolve, delay));
      await pageVisible();
      delay = Math.min(delay * 1.5, 60000);
    }
  }
}

async function pollCommunicationURL(url, signal) {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  let delay = 1000;
  while (true) {
    await pageVisible();
    signal.throwIfAborted();
    try {
      const r = await fetch(url + '?poll=y', { signal });
      switch (r.status) {
        case 200: // done
          return await r.json();
        case 204: // timeout
          delay = 1000;
          await new Promise((resolve) => setTimeout(resolve, 1000));
          break;
        case 410: // expired
        case 404: // not found
        default:
          return null;
      }
    } catch (err) {
      if (signal.aborted) {
        throw err;
      }
      console.warn('failed to read communication URL', err);
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay = Math.min(delay * 1.5, 60000);
    }
  }
}
