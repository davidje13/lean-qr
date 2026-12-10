import { readHTTPQualityValues } from 'web-listener';

export function readBrands(v) {
  if (!v) {
    return null;
  }
  return Object.fromEntries(
    readHTTPQualityValues(v)
      .filter((o) => !/^[^a-z]*not[^a-z]*a[^a-z]*brand[^a-z]*$/i.test(o.name))
      .map(({ name, specifiers }) => [name, specifiers.get('v') ?? null]),
  );
}

export function readBool(v) {
  switch (v) {
    case '?0':
      return false;
    case '?1':
      return true;
    default:
      return null;
  }
}

function readQuoted(v) {
  if (typeof v !== 'string') {
    return null;
  }
  if (v.length > 1 && v[0] === '"' && v[v.length - 1] === '"') {
    return v.substring(1, v.length - 1);
  }
  return v;
}

export function getUADetails(req) {
  return {
    userAgent: req.headers['user-agent'] ?? null,
    ua: readBrands(req.headers['sec-ch-ua']),
    platform: readQuoted(req.headers['sec-ch-ua-platform']),
    platformVersion: readQuoted(req.headers['sec-ch-ua-platform-version']),
    wow64: readBool(req.headers['sec-ch-ua-wow64']),
    mobile: readBool(req.headers['sec-ch-ua-mobile']),
    arch: readQuoted(req.headers['sec-ch-ua-arch']),
    bitness: readQuoted(req.headers['sec-ch-ua-bitness']),
    model: readQuoted(req.headers['sec-ch-ua-model']),
    formFactors: readQuoted(req.headers['sec-ch-ua-form-factors']),
    fullVersion: readBrands(req.headers['sec-ch-ua-full-version-list']),
  };
}
