import { getFormData, HTTPError, requestHandler } from 'web-listener';

export default requestHandler(async (req, res) => {
  const form = await getFormData(req, {
    maxFields: 16,
    maxFiles: 0,
    maxContentBytes: 128 * 1024,
  });
  if (!form.getBoolean('consent')) {
    throw new HTTPError(400);
  }
  const info = {
    hardware: readShortString(form.getString('hardware'), 128),
    hardwareVersion: readShortString(form.getString('hardwareVersion'), 128),
    manufacturer: readShortString(form.getString('manufacturer'), 128),
    os: readShortString(form.getString('os'), 128),
    software: readShortString(form.getString('software'), 128),
    softwareVersion: readShortString(form.getString('softwareVersion'), 128),
    other: readShortString(form.getString('other'), 512),
  };
  const results = JSON.parse(form.getString('results') ?? 'null');
  if (!results || typeof results !== 'object' || Array.isArray(results)) {
    throw new HTTPError(400);
  }

  // dumb persistence: just write it to the log output
  console.log(
    'lean-qr research result: ' +
      JSON.stringify({ submitted: Date.now(), info, results }),
  );

  return sendHTML(
    res,
    '<h1>Thank you!</h1><p>Your results have been saved, and will be made publicly available after being manually aggregated.</p><p><a href="/research/">Click here if you would like to test another device.</a></p>',
  );
});

const readShortString = (value, maxLength) => {
  const s = value?.trim() ?? '';
  if (s.length > maxLength) {
    throw new HTTPError(400);
  }
  return s;
};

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
      '<link rel="stylesheet" href="/research/index.css" />',
      '</head>',
      ...content,
      '</html>',
    ].join(''),
    'utf-8',
  );
};
