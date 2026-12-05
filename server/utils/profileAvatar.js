const PHOTO_HEADER = 'data:image/jpeg;base64,';
const MAX_BASE64_LENGTH = 55_000;

function isSmallJpeg(image) {
  if (image.length < 5 || image.readUInt16BE(0) !== 0xffd8 ||
    image.readUInt16BE(image.length - 2) !== 0xffd9) return false;

  // Read the JPEG frame dimensions before storing it.
  for (let marker = 2; marker + 4 < image.length;) {
    if (image[marker] !== 0xff) return false;
    const length = image.readUInt16BE(marker + 2);
    if (length < 2 || marker + 2 + length > image.length) return false;

    if ([0xc0, 0xc1, 0xc2].includes(image[marker + 1])) {
      if (length < 8) return false;
      const height = image.readUInt16BE(marker + 5);
      const width = image.readUInt16BE(marker + 7);
      return width > 0 && width <= 256 && height > 0 && height <= 256;
    }
    if (image[marker + 1] === 0xda) return false;
    marker += length + 2;
  }
  return false;
}

export function isProfileAvatar(value) {
  if (typeof value !== 'string') return false;

  if (value.startsWith(PHOTO_HEADER)) {
    const encoded = value.slice(PHOTO_HEADER.length);
    if (
      !encoded || encoded.length > MAX_BASE64_LENGTH ||
      encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)
    ) return false;

    return isSmallJpeg(Buffer.from(encoded, 'base64'));
  }

  try {
    const url = new URL(value);
    return value.length <= 2048 && ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
}
