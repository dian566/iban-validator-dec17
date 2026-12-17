// Fastest Bulk IBAN Checksum Validator — one pass over the input bytes.
// Per line: strip spaces, uppercase a-z on the fly, track the running
// mod-97 remainder of the rearranged IBAN (first 4 chars moved to the end)
// without ever building strings or BigInts. Byte classification is a
// 256-entry table: 0-9 digit value, 10-35 letter value, 100 space,
// 101 LF, -1 anything else (incl. every non-ASCII byte).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const TBL = new Int8Array(256).fill(-1);
for (let i = 0; i < 10; i++) TBL[48 + i] = i;
for (let i = 0; i < 26; i++) { TBL[65 + i] = 10 + i; TBL[97 + i] = 10 + i; }
TBL[32] = 100;
TBL[10] = 101;

const inName = readdirSync('/input').find((n) => n.endsWith('.in'));
if (!inName) process.exit(0); // no test file mounted: nothing to answer
const buf = readFileSync('/input/' + inName);
const n = buf.length;

let out = Buffer.allocUnsafe(Math.max(1024, n >> 1));
let o = 0;

let pos = 0; // non-space chars seen on this line
let c0 = 88; // 'X'
let c1 = 88;
let lead = 0; // leading A-Z chars (capped at 2); CC prints only if lead===2
let bad = 0;
let rem = 0; // expanded value of chars from pos 4 on, mod 97 (lazily reduced)
let first4 = 0; // expanded first 4 chars as a 6-digit number
let dirty = 0; // current line has any byte at all (for a final line w/o LF)

function emit() {
  if (o + 16 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2);
    out.copy(bigger, 0, 0, o);
    out = bigger;
  }
  // rearranged = suffix ++ first4(6 digits); 10^6 mod 97 = 27
  const valid =
    !bad && pos >= 15 && pos <= 34 && ((rem % 97) * 27 + first4) % 97 === 1;
  out[o++] = lead === 2 ? c0 : 88;
  out[o++] = lead === 2 ? c1 : 88;
  out[o++] = 32;
  if (valid) {
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
  } else {
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
    out[o++] = 76; out[o++] = 73; out[o++] = 68;
  }
  out[o++] = 10;
  pos = 0; lead = 0; bad = 0; rem = 0; first4 = 0; dirty = 0;
}

for (let i = 0; i < n; i++) {
  const v = TBL[buf[i]];
  if (v >= 0 && v < 36) {
    dirty = 1;
    if (pos >= 4) {
      if (!bad && pos <= 34) {
        rem = v < 10 ? rem * 10 + v : rem * 100 + v;
        if (rem > 1e13) rem %= 97;
      }
    } else if (pos === 0) {
      if (v >= 10) { c0 = v + 55; lead = 1; } else bad = 1;
      first4 = v * 10000;
    } else if (pos === 1) {
      if (v >= 10) { c1 = v + 55; if (lead === 1) lead = 2; } else bad = 1;
      first4 += v * 100;
    } else if (pos === 2) {
      if (v > 9) bad = 1;
      first4 += v * 10;
    } else {
      if (v > 9) bad = 1;
      first4 += v;
    }
    pos++;
  } else if (v === 100) {
    dirty = 1;
  } else if (v === 101) {
    emit();
  } else {
    dirty = 1;
    bad = 1;
    pos++;
  }
}
if (dirty) emit();

writeFileSync('/output/' + inName.slice(0, -3) + '.out', out.subarray(0, o));
