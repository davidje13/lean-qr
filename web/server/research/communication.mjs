import {
  getPathParameter,
  getSearch,
  HTTPError,
  Router,
  sendJSON,
  setSoftCloseHandler,
} from 'web-listener';
import { CommunicationChannels } from './CommunicationChannels.mjs';
import { getUADetails } from './headers.mjs';

const router = new Router();
export default router;

// This endpoint expects requests to the same path (excluding query string)
// to be routed to the same server, e.g. using `hash $uri consistent` in nginx.

const comm = new CommunicationChannels({
  maxCapacity: 1000,
  maxLifespan: 5 * 60 * 1000,
});

router.put('/:id', async (req, res) => {
  const id = getPathParameter(req, 'id');
  res.setHeader('cache-control', 'no-cache, no-store, max-age=0');
  res.setHeader('expires', '0');
  res.setHeader('pragma', 'no-cache');
  if (id.length !== 20) {
    throw new HTTPError(400);
  }
  comm.add(id);
  res.statusCode = 201;
  return sendJSON(res, { id });
});

router.get('/:id', async (req, res) => {
  const id = getPathParameter(req, 'id');
  const search = getSearch(req);

  res.setHeader('cache-control', 'no-cache, no-store, max-age=0');
  res.setHeader('expires', '0');
  res.setHeader('pragma', 'no-cache');

  if (search === '?poll=y') {
    setSoftCloseHandler(req, () => {
      res.statusCode = 410;
      return res.end();
    });
    const data = await comm.poll(id, 7000);
    comm.rm(id, 5000);
    return sendJSON(res, JSON.parse(data));
  }

  const secFetchDest = req.headers['sec-fetch-dest'];
  const secFetchMode = req.headers['sec-fetch-mode'];
  const secFetchSite = req.headers['sec-fetch-site'];

  if (
    (secFetchDest ?? 'document') !== 'document' ||
    (secFetchMode ?? 'navigate') !== 'navigate' ||
    !['none', 'cross-site'].includes(secFetchSite ?? 'none') // Chrome on Android sets sec-fetch-site to 'cross-site' when opening QR code links
  ) {
    console.log(
      `lean-qr research: sec-fetch-dest=${JSON.stringify(secFetchDest || '-')} sec-fetch-mode=${JSON.stringify(secFetchMode || '-')} sec-fetch-site=${JSON.stringify(secFetchSite || '-')}`,
    );
  }

  const data = JSON.stringify({
    client: getUADetails(req),
    request: {
      referrer: req.headers['referer'],
      origin: req.headers['origin'],
      secFetchDest,
      secFetchMode,
      secFetchSite,
    },
    q: search,
  });
  if (data.length > 20 * 1024) {
    res.statusCode = 414;
    sendHTML(res, '<body class="error"><p>Too much data.</p></body>');
  }
  if (comm.populate(id, data)) {
    // tell browser to send extra fields on _subsequent_ requests
    // (we will not get these details until the participant scans a second QR code)
    res.setHeader(
      'accept-ch',
      'sec-ch-ua-arch, sec-ch-ua-bitness, sec-ch-ua-form-factors, sec-ch-ua-full-version-list, sec-ch-ua-model, sec-ch-ua-platform-version, sec-ch-ua-wow64',
    );
    res.statusCode = 200;
    sendHTML(
      res,
      '<body class="success"><p class="icon">&#9989;</p><p class="info">You can close this tab. Check your other device for the results.</p></body>',
    );
  } else {
    res.statusCode = 404;
    sendHTML(
      res,
      '<body class="error"><p>This link has expired. If you are attempting to scan a new QR Code, please try the following:</p><ol><li>Close this tab then re-scan the QR Code;</li><li>If you still see this error, close this tab, close and re-open your camera / QR Code scanning app, then scan the QR code again;</li><li>If you still see this error, select "Code not scanning" on the main page.</li></ol></body>',
    );
  }
});

const sendHTML = (res, ...content) => {
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(
    [
      '<!doctype html>',
      '<html lang="en">',
      '<head>',
      '<meta charset="utf-8" />',
      '<title>QR Code Reader Tester &mdash; Lean QR</title>',
      '<link rel="icon" href="/resources/favicon.png" />',
      '<meta name="viewport" content="initial-scale=1.0" />',
      '<link rel="stylesheet" href="/research/sub.css" />',
      '<script src="/research/client.min.mjs"></script>',
      '</head>',
      ...content,
      '</html>',
    ].join(''),
    'utf-8',
  );
};
