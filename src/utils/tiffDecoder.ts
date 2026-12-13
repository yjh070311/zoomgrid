/**
 * Pure client-side TIFF decoder preserving raw 16-bit (Uint16Array) values
 * across both Little-Endian ('II') and Big-Endian ('MM') byte orders.
 *
 * Raw values are kept intact for scientific PSNR / SSIM / MAE / |Pred - GT|
 * comparisons; 8-bit scaling is applied strictly for visual display.
 */

export interface DecodedTiff {
  width: number;
  height: number;
  bitDepth: 8 | 16;
  samplesPerPixel: number;
  /** Raw unquantized 16-bit samples (present when bitDepth === 16) */
  raw16?: Uint16Array;
  /** 8-bit RGBA display buffer (width * height * 4) scaled for viewing */
  displayRgba: Uint8ClampedArray;
  byteOrder: 'II' | 'MM';
}

const TYPE_SIZES: Record<number, number> = {
  1: 1, // BYTE
  2: 1, // ASCII
  3: 2, // SHORT
  4: 4, // LONG
  5: 8, // RATIONAL
  6: 1, // SBYTE
  7: 1, // UNDEFINED
  8: 2, // SSHORT
  9: 4, // SLONG
  10: 8, // SRATIONAL
  11: 4, // FLOAT
  12: 8, // DOUBLE
};

function readTagValues(
  view: DataView,
  type: number,
  count: number,
  valueOffsetFieldPos: number,
  le: boolean
): number[] {
  const elemSize = TYPE_SIZES[type] ?? 1;
  const totalBytes = elemSize * count;
  const dataStart =
    totalBytes <= 4 ? valueOffsetFieldPos : view.getUint32(valueOffsetFieldPos, le);

  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const pos = dataStart + i * elemSize;
    if (pos + elemSize > view.byteLength) break;
    switch (type) {
      case 1:
      case 2:
      case 7:
        out.push(view.getUint8(pos));
        break;
      case 3:
        out.push(view.getUint16(pos, le));
        break;
      case 4:
        out.push(view.getUint32(pos, le));
        break;
      case 6:
        out.push(view.getInt8(pos));
        break;
      case 8:
        out.push(view.getInt16(pos, le));
        break;
      case 9:
        out.push(view.getInt32(pos, le));
        break;
      case 11:
        out.push(view.getFloat32(pos, le));
        break;
      case 12:
        out.push(view.getFloat64(pos, le));
        break;
      default:
        out.push(view.getUint8(pos));
    }
  }
  return out;
}

function decodePackBits(src: Uint8Array): Uint8Array {
  const out: number[] = [];
  let i = 0;
  while (i < src.length) {
    const n = (src[i++] << 24) >> 24; // signed int8
    if (n >= 0) {
      const count = n + 1;
      for (let k = 0; k < count && i < src.length; k++) out.push(src[i++]);
    } else if (n !== -128) {
      const count = 1 - n;
      if (i < src.length) {
        const val = src[i++];
        for (let k = 0; k < count; k++) out.push(val);
      }
    }
  }
  return new Uint8Array(out);
}

async function inflateZlib(src: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Deflate-compressed TIFF requires DecompressionStream support.');
  }
  const copy = new Uint8Array(src.byteLength);
  copy.set(src);
  const ds = new DecompressionStream('deflate');
  const stream = new Blob([copy]).stream().pipeThrough(ds);
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

export function isTiffMagic(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 4) return false;
  const b = new Uint8Array(buffer, 0, 4);
  const isLE = b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2a && b[3] === 0x00;
  const isBE = b[0] === 0x4d && b[1] === 0x4d && b[2] === 0x00 && b[3] === 0x2a;
  return isLE || isBE;
}

export function isTiffFileName(name: string): boolean {
  return /\.tiff?$/i.test(name);
}

/**
 * Decode a classic TIFF ArrayBuffer (II little-endian or MM big-endian, 8-bit or 16-bit,
 * uncompressed / PackBits / Deflate, grayscale / RGB / RGBA).
 */
export async function decodeTiffBuffer(buffer: ArrayBuffer): Promise<DecodedTiff> {
  if (buffer.byteLength < 8) {
    throw new Error('Invalid TIFF: file too small');
  }
  const view = new DataView(buffer);
  const b0 = view.getUint8(0);
  const b1 = view.getUint8(1);

  let le: boolean;
  let byteOrder: 'II' | 'MM';
  if (b0 === 0x49 && b1 === 0x49) {
    le = true;
    byteOrder = 'II';
  } else if (b0 === 0x4d && b1 === 0x4d) {
    le = false;
    byteOrder = 'MM';
  } else {
    throw new Error('Invalid TIFF byte order header');
  }

  const magic = view.getUint16(2, le);
  if (magic !== 42) {
    throw new Error(`Unsupported TIFF magic number: ${magic}`);
  }

  const ifdOffset = view.getUint32(4, le);
  if (ifdOffset + 2 > view.byteLength) {
    throw new Error('Invalid TIFF IFD offset');
  }

  const entryCount = view.getUint16(ifdOffset, le);
  const tags = new Map<number, number[]>();

  for (let i = 0; i < entryCount; i++) {
    const pos = ifdOffset + 2 + i * 12;
    if (pos + 12 > view.byteLength) break;
    const tagId = view.getUint16(pos, le);
    const type = view.getUint16(pos + 2, le);
    const count = view.getUint32(pos + 4, le);
    tags.set(tagId, readTagValues(view, type, count, pos + 8, le));
  }

  const width = tags.get(256)?.[0] ?? 0;
  const height = tags.get(257)?.[0] ?? 0;
  if (width <= 0 || height <= 0) {
    throw new Error('TIFF missing valid ImageWidth / ImageLength');
  }

  const bitsPerSampleArr = tags.get(258) ?? [8];
  const bitDepthRaw = bitsPerSampleArr[0] ?? 8;
  if (bitDepthRaw !== 8 && bitDepthRaw !== 16) {
    throw new Error(`Unsupported TIFF BitsPerSample: ${bitDepthRaw} (supported: 8 or 16)`);
  }
  const bitDepth: 8 | 16 = bitDepthRaw;

  const compression = tags.get(259)?.[0] ?? 1;
  const photometric = tags.get(262)?.[0] ?? 1; // 0 = WhiteIsZero, 1 = BlackIsZero, 2 = RGB
  const samplesPerPixel = tags.get(277)?.[0] ?? bitsPerSampleArr.length;
  const planarConfig = tags.get(284)?.[0] ?? 1; // 1 = chunky, 2 = planar
  const predictor = tags.get(317)?.[0] ?? 1; // 1 = none, 2 = horizontal differencing

  const stripOffsets = tags.get(273);
  const stripByteCounts = tags.get(279);
  if (!stripOffsets || stripOffsets.length === 0) {
    throw new Error('Only strip-based TIFFs are currently supported.');
  }

  // Decode all strips into a contiguous byte buffer
  const stripChunks: Uint8Array[] = [];
  let totalDecodedBytes = 0;

  for (let s = 0; s < stripOffsets.length; s++) {
    const off = stripOffsets[s];
    const len = stripByteCounts?.[s] ?? buffer.byteLength - off;
    const rawStrip = new Uint8Array(buffer, off, Math.min(len, buffer.byteLength - off));
    let decoded: Uint8Array;

    if (compression === 1) {
      decoded = rawStrip;
    } else if (compression === 32773) {
      decoded = decodePackBits(rawStrip);
    } else if (compression === 8 || compression === 32946) {
      decoded = await inflateZlib(rawStrip);
    } else {
      throw new Error(`Unsupported TIFF compression scheme: ${compression}`);
    }

    stripChunks.push(decoded);
    totalDecodedBytes += decoded.byteLength;
  }

  const rawBytes = new Uint8Array(totalDecodedBytes);
  let writePos = 0;
  for (const chunk of stripChunks) {
    rawBytes.set(chunk, writePos);
    writePos += chunk.byteLength;
  }

  const pixelCount = width * height;
  const totalSamples = pixelCount * samplesPerPixel;
  const displayRgba = new Uint8ClampedArray(pixelCount * 4);

  if (bitDepth === 16) {
    const rawView = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
    const raw16 = new Uint16Array(totalSamples);

    if (planarConfig === 2 && samplesPerPixel > 1) {
      for (let c = 0; c < samplesPerPixel; c++) {
        for (let p = 0; p < pixelCount; p++) {
          const byteIdx = (c * pixelCount + p) * 2;
          const val = byteIdx + 2 <= rawView.byteLength ? rawView.getUint16(byteIdx, le) : 0;
          raw16[p * samplesPerPixel + c] = photometric === 0 ? 65535 - val : val;
        }
      }
    } else {
      for (let i = 0; i < totalSamples; i++) {
        const byteIdx = i * 2;
        const val = byteIdx + 2 <= rawView.byteLength ? rawView.getUint16(byteIdx, le) : 0;
        raw16[i] = photometric === 0 ? 65535 - val : val;
      }
    }

    // Undo horizontal differencing predictor (Predictor = 2) if present
    if (predictor === 2 && planarConfig === 1) {
      for (let y = 0; y < height; y++) {
        const rowStart = y * width * samplesPerPixel;
        for (let x = 1; x < width; x++) {
          const base = rowStart + x * samplesPerPixel;
          for (let c = 0; c < samplesPerPixel; c++) {
            raw16[base + c] = (raw16[base + c] + raw16[base - samplesPerPixel + c]) & 0xffff;
          }
        }
      }
    }

    // Scale strictly for 8-bit display (keep raw16 completely untouched!)
    let minVal = 65535;
    let maxVal = 0;
    for (let i = 0; i < totalSamples; i++) {
      const v = raw16[i];
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }
    const range = maxVal > minVal ? maxVal - minVal : 1;
    // Use full 16-bit scaling if image spans wide dynamic range, else min-max auto-stretch so 12-bit/depth TIFFs are visible
    const useAutoStretch = maxVal < 16384 && maxVal > minVal;

    const toDisplay8 = (v: number): number => {
      if (useAutoStretch) {
        return Math.max(0, Math.min(255, Math.round(((v - minVal) / range) * 255)));
      }
      return Math.round((v / 65535) * 255);
    };

    for (let p = 0; p < pixelCount; p++) {
      const o = p * 4;
      if (samplesPerPixel === 1) {
        const g = toDisplay8(raw16[p]);
        displayRgba[o] = g;
        displayRgba[o + 1] = g;
        displayRgba[o + 2] = g;
        displayRgba[o + 3] = 255;
      } else {
        const s = p * samplesPerPixel;
        displayRgba[o] = toDisplay8(raw16[s]);
        displayRgba[o + 1] = toDisplay8(raw16[s + 1] ?? raw16[s]);
        displayRgba[o + 2] = toDisplay8(raw16[s + 2] ?? raw16[s]);
        displayRgba[o + 3] = samplesPerPixel >= 4 ? toDisplay8(raw16[s + 3]) : 255;
      }
    }

    return { width, height, bitDepth: 16, samplesPerPixel, raw16, displayRgba, byteOrder };
  }

  // 8-bit TIFF path
  const raw8 = new Uint8Array(totalSamples);
  if (planarConfig === 2 && samplesPerPixel > 1) {
    for (let c = 0; c < samplesPerPixel; c++) {
      for (let p = 0; p < pixelCount; p++) {
        const val = rawBytes[c * pixelCount + p] ?? 0;
        raw8[p * samplesPerPixel + c] = photometric === 0 ? 255 - val : val;
      }
    }
  } else {
    for (let i = 0; i < totalSamples; i++) {
      const val = rawBytes[i] ?? 0;
      raw8[i] = photometric === 0 ? 255 - val : val;
    }
  }

  if (predictor === 2 && planarConfig === 1) {
    for (let y = 0; y < height; y++) {
      const rowStart = y * width * samplesPerPixel;
      for (let x = 1; x < width; x++) {
        const base = rowStart + x * samplesPerPixel;
        for (let c = 0; c < samplesPerPixel; c++) {
          raw8[base + c] = (raw8[base + c] + raw8[base - samplesPerPixel + c]) & 0xff;
        }
      }
    }
  }

  for (let p = 0; p < pixelCount; p++) {
    const o = p * 4;
    if (samplesPerPixel === 1) {
      const g = raw8[p];
      displayRgba[o] = g;
      displayRgba[o + 1] = g;
      displayRgba[o + 2] = g;
      displayRgba[o + 3] = 255;
    } else {
      const s = p * samplesPerPixel;
      displayRgba[o] = raw8[s];
      displayRgba[o + 1] = raw8[s + 1] ?? raw8[s];
      displayRgba[o + 2] = raw8[s + 2] ?? raw8[s];
      displayRgba[o + 3] = samplesPerPixel >= 4 ? raw8[s + 3] : 255;
    }
  }

  return { width, height, bitDepth: 8, samplesPerPixel, displayRgba, byteOrder };
}
