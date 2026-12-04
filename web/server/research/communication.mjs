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
  if (search === '?poll=y') {
    setSoftCloseHandler(req, () => {
      res.statusCode = 410;
      return res.end();
    });
    const data = await comm.poll(id, 7000);
    comm.rm(id, 5000);
    return sendJSON(res, JSON.parse(data));
  }

  if (
    (req.headers['sec-fetch-dest'] ?? 'document') !== 'document' ||
    (req.headers['sec-fetch-mode'] ?? 'navigate') !== 'navigate' ||
    !['none', 'cross-site'].includes(req.headers['sec-fetch-site'] ?? 'none') // Chrome on Android sets sec-fetch-site to 'cross-site' when opening QR code links
  ) {
    console.log(
      `lean-qr research: sec-fetch-dest=${JSON.stringify(req.headers['sec-fetch-dest'] || '-')} sec-fetch-mode=${JSON.stringify(req.headers['sec-fetch-mode'] || '-')} sec-fetch-site=${JSON.stringify(req.headers['sec-fetch-site'] || '-')}`,
    );
    //res.statusCode = 400;
    //return sendHTML(
    //  res,
    //  `<body class="error"><p>Unexpected navigation:</p><pre>sec-fetch-dest: ${encodeHTML(req.headers['sec-fetch-dest'] || '-')}\nsec-fetch-mode: ${encodeHTML(req.headers['sec-fetch-mode'] || '-')}\nsec-fetch-site: ${encodeHTML(req.headers['sec-fetch-site'] || '-')}</pre></body>`,
    //);
  }

  const data = JSON.stringify({ client: getUADetails(req), q: search });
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
      '<body class="error"><p>This link has expired. Please try scanning the QR Code again. If you continue to see this error, try closing and re-opening your camera / QR Code scanning app.</p></body>',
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

const encodeHTML = (v) =>
  v
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
