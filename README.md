# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/dian566/iban-validator-dec17/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/dian566/iban-validator-dec17/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github)

Entry for the [make.fun](https://make.fun) bounty "Fastest Bulk IBAN Checksum
Validator in Node": validate ~100k IBAN lines per test as fast as possible.

## Approach

`main.ts` makes exactly one pass over the input `Buffer`:

- Byte classification via a 256-entry lookup table (digit value, letter
  value, space, LF, other) — spaces are skipped and `a-z` is uppercased
  implicitly by the table, so no strings are ever built.
- The mod-97 checksum is accumulated incrementally over the suffix
  (chars from position 4 on): digits `rem = rem*10 + d`, letters
  `rem = rem*100 + v`, reduced mod 97 only when `rem` grows past 1e13,
  so plain doubles stay exact — no BigInt anywhere.
- The first 4 chars are folded into a 6-digit `first4` value; since the
  rearranged IBAN is `suffix ++ first4`, validity is
  `((rem % 97) * 27 + first4) % 97 === 1` (10^6 mod 97 = 27).
- Answers are written as raw bytes into a preallocated, doubling output
  buffer and flushed with a single `writeFileSync`.

Verified against the kit's brief/edges/practice examples and a 120k-line
fuzz run against a BigInt reference implementation (0 mismatches).

## Run

Node 22, standard library only:

```
node main.ts   # reads /input/<id>.in, writes /output/<id>.out
```
