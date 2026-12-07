/**
 * Removes APP1 (EXIF/XMP, which may carry GPS coordinates) and comment segments from a JPEG.
 * Returns the original buffer if the structure is not recognised.
 */
export function stripJpegMetadata(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const parts = [buf.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff) return buf;
    const marker = buf[i + 1];
    // invariant: after Start-Of-Scan (0xDA) comes entropy-coded data, copied untouched.
    if (marker === 0xda) { parts.push(buf.subarray(i)); return Buffer.concat(parts); }
    const len = buf.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > buf.length) return buf;
    const drop = marker === 0xe1 || marker === 0xfe;
    if (!drop) parts.push(buf.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return buf;
}
