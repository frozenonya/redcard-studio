/**
 * RedCard Studio — Zero-Dependency Pure-JS PKZIP Builder
 *
 * Builds standard, UTF-8 filename-safe ZIP archives using STORE (method 0)
 * and IEEE 802.3 CRC-32 so it runs identically in browsers and Node.js.
 */

const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC32_TABLE[i] = c >>> 0;
}

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function getDosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const dosDate =
    ((year - 1980) << 9) |
    ((date.getMonth() + 1) << 5) |
    date.getDate();
  const dosTime =
    (date.getHours() << 11) |
    (date.getMinutes() << 5) |
    Math.floor(date.getSeconds() / 2);
  return { dosDate, dosTime };
}

/**
 * Create a PKZIP archive buffer from an array of { name, data: Uint8Array }.
 * @param {Array<{ name: string, data: Uint8Array }>} files
 * @returns {Uint8Array}
 */
export function createZipBytes(files) {
  const encoder = new TextEncoder();
  const { dosDate, dosTime } = getDosDateTime();

  const localChunks = [];
  const centralChunks = [];
  let localOffset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = file.data instanceof Uint8Array ? file.data : new Uint8Array(file.data);
    const checksum = crc32(dataBytes);
    const size = dataBytes.length;

    // Local File Header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true);         // version needed to extract (2.0)
    lv.setUint16(6, 0x0800, true);     // general purpose flag: UTF-8
    lv.setUint16(8, 0, true);          // compression method: STORE
    lv.setUint16(10, dosTime, true);   // last mod file time
    lv.setUint16(12, dosDate, true);   // last mod file date
    lv.setUint32(14, checksum, true);  // crc-32
    lv.setUint32(18, size, true);      // compressed size
    lv.setUint32(22, size, true);      // uncompressed size
    lv.setUint16(26, nameBytes.length, true); // file name length
    lv.setUint16(28, 0, true);         // extra field length
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, dataBytes);

    // Central Directory File Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // signature
    cv.setUint16(4, 20, true);         // version made by
    cv.setUint16(6, 20, true);         // version needed to extract
    cv.setUint16(8, 0x0800, true);     // general purpose flag: UTF-8
    cv.setUint16(10, 0, true);         // compression method: STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);         // extra length
    cv.setUint16(32, 0, true);         // file comment length
    cv.setUint16(34, 0, true);         // disk number start
    cv.setUint16(36, 0, true);         // internal file attributes
    cv.setUint32(38, 0, true);         // external file attributes
    cv.setUint32(42, localOffset, true); // relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    localOffset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const chunk of centralChunks) centralSize += chunk.length;

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);                // disk number
  ev.setUint16(6, 0, true);                // disk with CD start
  ev.setUint16(8, files.length, true);     // entries on this disk
  ev.setUint16(10, files.length, true);    // total entries
  ev.setUint32(12, centralSize, true);     // size of central directory
  ev.setUint32(16, localOffset, true);     // offset of start of CD
  ev.setUint16(20, 0, true);               // zip comment length

  const totalLength = localOffset + centralSize + eocd.length;
  const result = new Uint8Array(totalLength);
  let cursor = 0;
  for (const chunk of localChunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  for (const chunk of centralChunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  result.set(eocd, cursor);
  return result;
}

/**
 * Convenience helper returning a downloadable ZIP Blob.
 * @param {Array<{ name: string, data: Uint8Array }>} files
 * @returns {Blob}
 */
export function createZipBlob(files) {
  const bytes = createZipBytes(files);
  return new Blob([bytes], { type: 'application/zip' });
}
