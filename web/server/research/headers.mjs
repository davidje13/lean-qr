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

export function getUADetails(req) {
  return {
    userAgent: req.headers['user-agent'] ?? null,
    ua: readBrands(req.headers['sec-ch-ua']),
    platform: req.headers['sec-ch-ua-platform'] ?? null,
    platformVersion: req.headers['sec-ch-ua-platform-version'] ?? null,
    wow64: readBool(req.headers['sec-ch-ua-wow64']),
    mobile: readBool(req.headers['sec-ch-ua-mobile']),
    arch: req.headers['sec-ch-ua-arch'] ?? null,
    bitness: req.headers['sec-ch-ua-bitness'] ?? null,
    model: req.headers['sec-ch-ua-model'] ?? null,
    formFactors: req.headers['sec-ch-ua-form-factors'] ?? null,
    fullVersion: readBrands(req.headers['sec-ch-ua-full-version-list']),
  };
}
