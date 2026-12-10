export function readData(content) {
  const r = [];
  for (const line of content.split('\n')) {
    const item = readLine(line);
    if (item) {
      r.push(item);
    }
  }
  return r;
}

function readLine(line) {
  if (line.startsWith('{')) {
    try {
      const j = JSON.parse(line);
      if (j && typeof j === 'object') {
        if (typeof j['submitted'] === 'number') {
          return j;
        }
        if (typeof j['message'] === 'string') {
          return readLine(j['message']);
        }
        return null;
      }
    } catch {}
  }
  const p = line.indexOf('lean-qr research result: {');
  if (p === -1) {
    return null;
  }
  return readLine(line.substring(p + 25));
}
