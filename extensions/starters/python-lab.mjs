// Links into the BlockML Python Lab (blockml.codeai.ltd/python.html). The lesson's program
// and small data files travel in the address after "#lab=": JSON { title, code, files },
// raw-deflated and base64url'd (the Lab's src/python/share.js reads it). Nothing is stored
// on a server, and a link keeps working offline once the Lab has been opened.
// LAB_URL changes where links point (for local tests).
import zlib from 'node:zlib';

export const LAB_URL = process.env.LAB_URL || 'https://blockml.codeai.ltd/python.html';

export function labLink({ title, code, files = {} }) {
  const packed = zlib.deflateRawSync(Buffer.from(JSON.stringify({ title, code, files })), { level: 9 }).toString('base64url');
  return `${LAB_URL}#lab=${packed}`;
}

/** A small seeded random number generator, so practice data is the same on every build. */
export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
