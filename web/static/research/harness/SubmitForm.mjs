import { UserAgent } from '../UserAgent.mjs';
import { make } from '../utils.mjs';

export class SubmitForm {
  constructor(results) {
    this.data = results.serialise();
  }

  async display(container, title) {
    title.textContent = ' \u2014 Done';

    const prepopulate = getPrepopulatedForm(this.data);

    const form = make('form', { method: 'POST', action: '/research/submit' }, [
      make('label', {}, [
        'Device brand name or model',
        make('input', {
          type: 'text',
          name: 'hardware',
          maxLength: '128',
          value: prepopulate.hardware || '',
        }),
      ]),
      make('label', {}, [
        'Hardware version',
        make('input', {
          type: 'text',
          name: 'hardwareVersion',
          maxLength: '128',
          value: prepopulate.hardwareVersion || '',
        }),
      ]),
      make('label', {}, [
        'Manufacturer',
        make('input', {
          type: 'text',
          name: 'manufacturer',
          maxLength: '128',
          value: prepopulate.manufacturer || '',
        }),
      ]),
      make('label', {}, [
        'Operating system and version (if applicable)',
        make('input', {
          type: 'text',
          name: 'os',
          maxLength: '128',
          value: prepopulate.os || '',
        }),
      ]),
      make('label', {}, [
        'QR-Code scanning software / app name (if applicable)',
        make('input', {
          type: 'text',
          name: 'software',
          maxLength: '128',
          value: prepopulate.software || '',
        }),
      ]),
      make('label', {}, [
        'QR-Code scanning software / app version',
        make('input', {
          type: 'text',
          name: 'softwareVersion',
          maxLength: '128',
          value: prepopulate.softwareVersion || '',
        }),
      ]),
      make('label', {}, [
        'Other identifying information',
        make('input', {
          type: 'text',
          name: 'other',
          maxLength: '512',
          value: prepopulate.other || '',
        }),
      ]),
      make('p', {}, [make('strong', {}, ['Results being submitted:'])]),
      make('pre', { class: 'data-preview' }, [
        JSON.stringify(this.data, undefined, 2),
      ]),
      make('input', {
        type: 'hidden',
        name: 'results',
        value: JSON.stringify(this.data),
      }),
      make('label', {}, [
        make('input', {
          type: 'checkbox',
          name: 'consent',
          required: 'required',
        }),
        ' I consent to this data being processed and made publicly available.',
      ]),
      make('input', { type: 'submit', value: 'Submit' }),
    ]);

    // prevent duplicate submissions
    let hasSubmitted = false;
    form.addEventListener('submit', (e) => {
      if (hasSubmitted) {
        e.preventDefault();
      }
      hasSubmitted = true;
    });

    container.replaceChildren(
      make('p', {}, [
        'Your results are shown in the result table. If you do not want to share these, you can simply close this tab to clear the data.',
      ]),
      make('p', {}, [
        'If you want to submit your results to be made publicly available, please provide as much information as you can about the device you tested, and check any pre-populated fields for accuracy: (all fields are optional, but your results will not be useful if the device is unknown)',
      ]),
      form,
    );
  }
}

const isGeneric = (brand) => ['chromium'].includes(brand.toLowerCase());

function getPrepopulatedForm({ type, detectedClient }) {
  try {
    const userAgent = new UserAgent(
      detectedClient.userAgent ?? '',
    ).getSummary();
    const r = {};
    if (type === 'network' || type === 'browser') {
      const platform = detectedClient.platform || userAgent.platform.name || '';
      const platformVersion =
        detectedClient.platformVersion || userAgent.platform.version || '';
      switch (platform) {
        case 'Chrome OS':
          r.manufacturer = 'Google';
          r.os = `${platform} ${platformVersion}`.trim();
          break;
        case 'iPhone':
        case 'iPad':
        case 'iPod':
        case 'iOS':
          r.hardware = platform;
          r.manufacturer = 'Apple';
          r.os = `iOS ${platformVersion}`.trim();
          break;
        case 'Mac':
        case 'macOS':
          r.hardware = 'macBook or Apple desktop';
          r.manufacturer = 'Apple';
          r.os = `macOS ${platformVersion}`.trim();
          break;
        default:
          r.os = `${platform} ${platformVersion}`.trim();
      }
      if (
        detectedClient.arch ||
        detectedClient.bitness ||
        detectedClient.wow64
      ) {
        r.other =
          `${detectedClient.arch || ''} ${detectedClient.bitness || (detectedClient.wow64 ? '64' : '?')}-bit`.trim();
      }
    }
    if (type === 'browser') {
      const brand = Object.entries(
        detectedClient.fullVersion ?? detectedClient.ua ?? {},
      ).sort((a, b) => (isGeneric(a[0]) ? 1 : isGeneric(b[0]) ? -1 : 0))[0] ?? [
        userAgent.browser.name,
        detectedClient.uaFullVersion || userAgent.browser.version,
      ];

      r.software = brand[0] ?? '';
      r.softwareVersion = brand[1] ?? '';
    }
    return r;
  } catch (err) {
    console.warn('failed to pre-populate form', err);
    return {};
  }
}
