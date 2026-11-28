import { HTTPError } from 'web-listener';

export class CommunicationChannels {
  constructor({ maxCapacity, maxLifespan }) {
    this.active = new Map();
    this.maxCapacity = maxCapacity;
    this.maxLifespan = maxLifespan;
  }

  add(id) {
    if (this.active.size >= this.maxCapacity) {
      throw ERROR_BUSY;
    }
    if (this.active.has(id)) {
      throw ERROR_DUPLICATE;
    }

    let tm;
    const o = {
      data: null,
      pending: new Set(),
      expiry: Number.POSITIVE_INFINITY,
      rm: (delay) => {
        const now = Date.now();
        const exp = now + delay;
        if (exp <= now) {
          rm();
        } else if (exp < o.expiry) {
          o.expiry = exp;
          clearTimeout(tm);
          tm = setTimeout(rm, exp - Date.now()).unref();
        }
      },
    };
    const rm = () => {
      clearTimeout(tm);
      for (const { reject } of o.pending) {
        reject(ERROR_EXPIRED);
      }
      o.pending.length = 0;
      this.active.delete(id);
    };
    this.active.set(id, o);
    o.rm(this.maxLifespan);
  }

  poll(id, timeout) {
    const o = this.active.get(id);
    if (!o) {
      return Promise.reject(ERROR_NOT_FOUND);
    }
    if (o.data !== null) {
      return Promise.resolve(o.data);
    }
    let tm = null;
    return new Promise((resolve, reject) => {
      const c = { resolve, reject };
      o.pending.add(c);
      if (timeout) {
        tm = setTimeout(() => {
          o.pending.delete(c);
          reject(ERROR_TIMEOUT);
        }, timeout).unref();
      }
    }).finally(() => {
      if (tm) {
        clearTimeout(tm);
      }
    });
  }

  rm(id, delay = 0) {
    this.active.get(id)?.rm(delay);
  }

  populate(id, value) {
    const o = this.active.get(id);
    if (!o) {
      return false;
    }
    if (o.data === null) {
      o.data = value;
      for (const { resolve } of o.pending) {
        resolve(value);
      }
      o.pending.length = 0;
    }
    return true;
  }
}

const ERROR_EXPIRED = new HTTPError(410, { body: 'This QR code has expired.' });
const ERROR_NOT_FOUND = new HTTPError(404);
const ERROR_TIMEOUT = new HTTPError(204, { body: 'Timeout.' });
const ERROR_BUSY = new HTTPError(507, {
  body: 'Server busy. Try again later.',
});
const ERROR_DUPLICATE = new HTTPError(409, { body: 'Requested ID is in use.' });
