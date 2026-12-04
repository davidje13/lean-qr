import { getBodyJSON, HTTPError, Router } from 'web-listener';

const router = new Router();
export default router;

router.post('/error', async (req, res) => {
  const body = await getBodyJSON(req, { maxContentBytes: 16 * 1024 });
  if (!Array.isArray(body)) {
    throw new HTTPError(400);
  }
  for (const report of body) {
    console.error(
      `lean-qr research frontend error: ${report.message} ${JSON.stringify(report.error)}`,
    );
  }
  res.end();
});

router.post('/report', async (req, res) => {
  if (req.headers['content-type'] !== 'application/reports+json') {
    throw new HTTPError(415, { body: 'Invalid report' });
  }
  const body = await getBodyJSON(req, { maxContentBytes: 64 * 1024 });
  if (!Array.isArray(body)) {
    throw new HTTPError(400);
  }
  const now = Date.now();
  for (const item of body) {
    const time = now - (item.age ?? 0);
    console.error(
      `lean-qr research browser report: ${item.type} ${JSON.stringify({
        time,
        body: item.body,
      })}`,
    );
  }
  res.end();
});
