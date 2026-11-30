import { makeUint8Array } from '../util.mjs';

export const Bitmap1D = () => ({
  _bytes: makeUint8Array(2956), // max capacity of any code
  _bits: 0,
  push(value, bits) {
    for (let r = 8 - (this._bits & 7); bits > 0; bits -= r, r = 8) {
      this._bytes[this._bits >> 3] |= (value << r) >> bits;
      this._bits += bits < r ? bits : r; // min(bits, r)
    }
  },
});
