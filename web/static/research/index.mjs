import { TEST_HIERARCHY } from './harness/test-content.mjs';
import { TestManager } from './harness/TestManager.mjs';
import { TestResults, TestResultsTable } from './harness/TestResults.mjs';
import { DiagnosticsService } from './harness/DiagnosticsService.mjs';
import { runLocal } from './versions/local.mjs';
import { runNetwork } from './versions/network.mjs';
import { runOffline } from './versions/offline.mjs';
import { make, makeButton } from './utils.mjs';

const diagnosticsService = new DiagnosticsService('/research', 5);

window.diagnosticsService = diagnosticsService;
window.addEventListener('error', (e) => {
  diagnosticsService.error(
    `uncaught error at ${e.filename}:${e.lineno}:${e.colno}`,
    e.error,
  );
  e.preventDefault();
});

window.addEventListener('unhandledrejection', (e) => {
  diagnosticsService.error('unhandled rejection', e.reason);
  e.preventDefault();
});

const title = document.getElementById('title');
const mainArea = document.getElementById('view');
const resultsArea = document.getElementById('results');

const btnBrowser = makeButton({}, null, ['This browser (BarcodeDetector API)']);

const btnNetwork = makeButton(
  {},
  () => {
    const manager = new TestManager(TEST_HIERARCHY, (t) => !t.skippable);
    const results = new TestResults(manager.getAllTests(), 'network');
    const resultsTable = new TestResultsTable(results);
    const titleExt = make('span');

    title.append(': Internet-connected device', titleExt);
    resultsArea.className = '';
    resultsArea.replaceChildren(resultsTable.table);

    runNetwork(mainArea, titleExt, manager, results);
  },
  ['Internet-connected device with a browser (smartphone, tablet, laptop)'],
);

const btnOffline = makeButton(
  {},
  () => {
    const manager = new TestManager(
      TEST_HIERARCHY,
      (t) => !t.skippable && !t.onlyNetwork,
    );
    const results = new TestResults(manager.getAllTests(), 'offline');
    const resultsTable = new TestResultsTable(results);
    const titleExt = make('span');

    title.append(': Offline device', titleExt);
    resultsArea.className = '';
    resultsArea.replaceChildren(resultsTable.table);

    runOffline(mainArea, titleExt, manager, results);
  },
  ['Offline device (dedicated scanner, etc.)'],
);

mainArea.append(
  make('p', {}, [
    'To begin, please select the type of device you wish to test:',
  ]),
  make('div', { class: 'h big' }, [btnBrowser, btnNetwork, btnOffline]),
);

if (typeof window.BarcodeDetector === 'undefined') {
  btnBrowser.setAttribute('disabled', 'disabled');
  btnBrowser.append(make('br'), make('br'), '\u274C\uFE0F API not available');

  if (
    navigator.userAgent.includes(' Safari/') &&
    !navigator.userAgent.includes(' Chrome/')
  ) {
    // show explanation if user is on desktop Safari
    mainArea.append(
      make(
        'p',
        {},
        'Note: if you want to test the BarcodeDetector API in this browser, go to Safari \u2192 Settings \u2192 Feature Flags, and enable the Shape Detection API.',
      ),
    );
  }
} else if (!(await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
  btnBrowser.setAttribute('disabled', 'disabled');
  btnBrowser.append(
    make('br'),
    make('br'),
    '\u274C\uFE0F QR Code detection not available',
  );
} else {
  btnBrowser.addEventListener('click', async () => {
    const manager = new TestManager(TEST_HIERARCHY, (t) => !t.onlyNetwork);
    const results = new TestResults(manager.getAllTests(), 'browser');
    const resultsTable = new TestResultsTable(results);
    const titleExt = make('span');

    title.append(': BarcodeDetector API in this browser', titleExt);
    resultsArea.className = '';
    resultsArea.replaceChildren(resultsTable.table);

    await runLocal(mainArea, titleExt, manager, results);
  });
}
