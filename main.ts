const fs = require("fs");

const inputName = fs.readdirSync("/input")[0];
const data = fs.readFileSync("/input/" + inputName);
const length = data.length;

// Byte-level scan: comma is 44, double-quote is 34, LF is 10.
// UTF-8 continuation/lead bytes are all >= 128, so no multi-byte
// character can be mistaken for one of these ASCII markers.
// Counts go straight into a preallocated output buffer: at most
// one line per LF in the input, and a count is at most 5 digits
// (fewer than 70,000 fields) plus its LF, so 6 bytes per LF plus
// a small slack for a possible final unterminated line is enough.
const out = Buffer.alloc((length + 1) * 6 + 16);
let outPos = 0;
let fields = 1;
let inQuotes = false;
let lineHasBytes = false;

function writeCount(value) {
  // Write the decimal digits of value, then an LF, into out.
  let divisor = 1;
  while (divisor * 10 <= value) divisor *= 10;
  while (divisor >= 1) {
    const digit = Math.floor(value / divisor);
    out[outPos++] = 48 + digit;
    value -= digit * divisor;
    divisor = Math.floor(divisor / 10);
  }
  out[outPos++] = 10;
}

for (let i = 0; i < length; i++) {
  const byte = data[i];
  if (byte === 10) {
    writeCount(fields);
    fields = 1;
    inQuotes = false;
    lineHasBytes = false;
  } else {
    lineHasBytes = true;
    if (byte === 34) {
      if (inQuotes && i + 1 < length && data[i + 1] === 34) {
        // Doubled quote inside quotes: one literal quote, flag stays on.
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (byte === 44 && !inQuotes) {
      fields++;
    }
  }
}

// The file ends with a trailing LF, so a final partial line only
// exists if bytes followed the last LF (which cannot happen per the
// brief, but guard anyway without inventing an extra line).
if (lineHasBytes) {
  writeCount(fields);
}

fs.writeFileSync(
  "/output/" + inputName.slice(0, -3) + ".out",
  out.subarray(0, outPos)
);
