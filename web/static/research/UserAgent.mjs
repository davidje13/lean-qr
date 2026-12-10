export class UserAgent {
  constructor(ua) {
    this.brands = new Map();
    for (const part of ua.matchAll(UA_PART)) {
      const [, brand = '', version = '', meta = ''] = part;
      this.brands.set(brand.toLowerCase(), version);
      for (const fragment of meta.split(';')) {
        const norm = fragment.replace(/[, ]+like.*/i, '').trim();
        if (norm) {
          const split = norm.match(META_PART);
          if (split) {
            let subBrand = (split[1] ?? '').toLowerCase();
            if (subBrand.startsWith('cros ')) {
              subBrand = 'cros';
            }
            this.brands.set(subBrand, split[2] ?? '');
          } else {
            this.brands.set(norm.toLowerCase(), '');
          }
        }
      }
    }
  }

  readBrand(lookup) {
    for (const { brands, name, vbrand } of lookup) {
      if (brands.every((b) => this.brands.has(b))) {
        const rawVersion = this.brands.get(vbrand);
        return {
          name: name,
          version: rawVersion?.split('.')[0] || null,
        };
      }
    }
    const first = this.brands.entries().next().value;
    if (first && first[0] !== 'gecko' && first[0] !== 'mozilla') {
      return { name: first[0], version: first[1]?.split('.')[0] || null };
    }
    return { name: null, version: null };
  }

  getSummary() {
    return {
      platform: this.readBrand(PLATFORM_BRANDS),
      browser: this.readBrand(BROWSER_BRANDS),
    };
  }
}

const PLATFORM_BRANDS = [
  'cros=Chrome OS',
  'windows mobile=Windows Mobile',
  'windows phone os=Windows Mobile',
  'android=Android',
  'iphone=iPhone',
  'ipad=iPad',
  'ipod=iPod',
  'linux+mobile=Android',
  'mobile=Mobile',
  'linux=Linux',
  'xbox=Xbox',
  'windows nt=Windows',
  'win64=Windows',
  'macintosh=Mac',
  'microsoft=Windows',
].map(readBrandLookup);

const BROWSER_BRANDS = [
  'samsungbrowser=Samsung Internet',
  'ucbrowser=UC',
  'mqqbrowser=QQ',
  'ddg=DuckDuckGo',
  'netscape=Netscape',
  'navigator=Netscape',
  'vivaldi=Vivaldi',
  'opera=Opera',
  'opr=Opera',
  'fxios=Firefox (webkit)',
  'edgios=Edge (webkit)',
  'crios=Chrome (webkit)',
  'firefox=Firefox',
  'edge=Edge',
  'edg=Edge',
  'edga=Edge',
  'yabrowser=Yandex',
  'chrome=Chrome',
  'safari=Safari@version',
  'applewebkit=Safari@version',
  'iemobile=IE Mobile',
  'msie=IE',
  'trident=IE@rv',
  'mozilla=Netscape',
].map(readBrandLookup);

function readBrandLookup(data) {
  const [find, assign = ''] = data.split('=');
  const brands = find.split('+');
  const [name, vbrand = brands[0]] = assign.split('@');
  return { brands, name, vbrand: vbrand };
}

const UA_PART = /([^/ ]+)(?:\/([^/ ]+))?(?: \(([^)]+)\))?/g;
const META_PART = /^([^:/]+)[:/ ]([^:/ ]+)$/;

export async function getUADetails() {
  const details = { userAgent: navigator.userAgent };
  if (navigator.userAgentData) {
    details.ua = readBrands(navigator.userAgentData.brands);
    details.platform = navigator.userAgentData.platform;
    details.mobile = navigator.userAgentData.mobile;
  }
  if (navigator.userAgentData?.getHighEntropyValues) {
    try {
      const hev = await navigator.userAgentData.getHighEntropyValues([
        'architecture',
        'bitness',
        'formFactors',
        'fullVersionList',
        'model',
        'platformVersion',
        'uaFullVersion',
        'wow64',
      ]);
      details.arch = hev.architecture;
      details.bitness = hev.bitness;
      details.formFactors = hev.formFactors;
      details.fullVersion = readBrands(hev.fullVersionList);
      details.model = hev.model;
      details.platformVersion = hev.platformVersion;
      details.uaFullVersion = hev.uaFullVersion;
      details.wow64 = hev.wow64;
    } catch (err) {
      console.warn('unable to get high entropy user agent data', err);
    }
  }
  return details;
}

function readBrands(brands) {
  return Object.fromEntries(
    brands
      .filter((o) => !/^[^a-z]*not[^a-z]*a[^a-z]*brand[^a-z]*$/i.test(o.brand))
      .map((o) => [o.brand, o.version]),
  );
}
