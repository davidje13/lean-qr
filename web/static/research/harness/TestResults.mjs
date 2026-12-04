import { make } from '../utils.mjs';

export class ExpectationError extends Error {
  constructor(value, message) {
    super(message);
    this.value = value;
  }
}

export class TestResults extends EventTarget {
  constructor(tests, type) {
    super();
    this.type = type;
    this.begin = Date.now();
    this.tests = tests;
    this.clientData = {};
    this.raw = [];
    this.results = new Map();
    for (const test of tests) {
      const o = {
        test,
        state: 'pending',
        observed: null,
        message: null,
        attemptedBatchSize: Number.POSITIVE_INFINITY,
        started: null,
        completed: null,
        begin: (batchSize = 1) => {
          o.state = 'running';
          o.attemptedBatchSize = batchSize;
          o.started = Date.now();
          this.dispatchEvent(new CustomEvent('change', { detail: o }));
        },
        pass: (resultTime) => {
          o.state = 'pass';
          o.completed = resultTime;
          this.dispatchEvent(new CustomEvent('change', { detail: o }));
        },
        fail: (resultTime, e) => {
          o.state = 'fail';
          o.completed = resultTime;
          o.observed = e instanceof ExpectationError ? e.value : null;
          o.message = e instanceof Error ? e.message : String(e);
          this.dispatchEvent(new CustomEvent('change', { detail: o }));
          for (const o2 of this.results.values()) {
            if (
              o2.state === 'pending' &&
              o2.test.require?.includes(o.test.key)
            ) {
              o2.fail(
                resultTime,
                new Error('skipped due to unmet requirement'),
              );
            }
          }
        },
        lost: (resultTime) => {
          if (o.attemptedBatchSize <= 1) {
            o.state = 'fail';
            o.observed = null;
            o.message = 'failed to detect or read QR code';
          } else {
            o.state = 'lost';
          }
          o.completed = resultTime;
          this.dispatchEvent(new CustomEvent('change', { detail: o }));
        },
      };
      this.results.set(test.key, o);
    }
  }

  get(key) {
    return this.results.get(key);
  }

  complete() {
    let n = 0;
    for (const v of this.results.values()) {
      if (v.state === 'pass' || v.state === 'fail') {
        ++n;
      }
    }
    return n;
  }

  pass() {
    let n = 0;
    for (const v of this.results.values()) {
      if (v.state === 'pass') {
        ++n;
      }
    }
    return n;
  }

  total() {
    return this.results.size;
  }

  addRawResult(startTime, resultTime, keys, q) {
    this.raw.push({
      keys,
      q,
      time: resultTime,
      delay: resultTime - startTime,
    });
  }

  setClientData(client) {
    for (const [k, v] of Object.entries(client ?? {})) {
      if (v) {
        Object.defineProperty(this.clientData, k, {
          value: v,
          enumerable: true,
          configurable: true,
          writable: true,
        });
      }
    }
  }

  serialise() {
    return {
      type: this.type,
      detectedClient: this.clientData,
      begin: this.begin,
      complete: Date.now(),
      raw: this.raw,
      results: [...this.results.values()].map((r) => ({
        key: r.test.key,
        state: r.state,
        started: r.started,
        delay: r.started && r.completed ? r.completed - r.started : undefined,
        observed: r.observed ?? undefined,
        message: r.message ?? undefined,
      })),
    };
  }
}

export class TestResultsTable {
  constructor(results) {
    this.results = results;
    const resultTBody = make('tbody');
    const elements = new Map();
    for (const test of results.tests) {
      const o = make('td', {}, ['pending']);
      resultTBody.append(
        make('tr', {}, [
          make('td', {}, [test.name, test.nonstandard ? ' (nonstandard)' : '']),
          o,
        ]),
      );
      elements.set(test.key, o);
    }
    results.addEventListener('change', (e) => {
      const { state, observed, message, test } = e.detail;
      const o = elements.get(test.key);
      if (!o) {
        console.warn('unexpected missing test key in results table', test.key);
        return;
      }
      switch (state) {
        case 'pending':
          o.replaceChildren('pending');
          break;
        case 'running':
          o.replaceChildren('\u23F3\uFE0F in progress\u2026');
          break;
        case 'pass':
          o.replaceChildren('\u2705\uFE0F PASS');
          break;
        case 'fail':
          o.replaceChildren(
            test.nonstandard ? '\u2796\uFE0F unsupported' : '\u274C\uFE0F FAIL',
          );
          o.setAttribute(
            'title',
            (observed === null ? '' : JSON.stringify(observed) + ' ') + message,
          );
          break;
        case 'lost':
          o.replaceChildren('\u23F3\uFE0F interference');
          break;
      }
    });

    this.table = make('table', { 'aria-live': 'off' }, [
      make('thead', {}, [
        make('tr', {}, [
          make('th', {}, ['Test']),
          make('th', { class: 'status' }, ['Status']),
        ]),
      ]),
      resultTBody,
    ]);
  }
}
