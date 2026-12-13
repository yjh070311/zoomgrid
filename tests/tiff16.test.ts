/**
 * Automated verification test for ZoomGrid 16-bit TIFF decoder & raw metric precision.
 * Implements the exact 4-pixel test vector suggested by @a-r-d on Issue #1:
 *   pixels = [0, 256, 257, 65535]
 * Tests BOTH Little-Endian ('II') and Big-Endian ('MM') 16-bit TIFFs and verifies:
 *   1. All four raw 16-bit values survive intact (256 !== 257).
 *   2. Raw 16-bit PSNR detects the 1-LSB difference (256 vs 257) instead of collapsing at 8-bit.
 */
import assert from 'node:assert/strict';
import { decodeTiffBuffer, isTiffMagic } from '../src/utils/tiffDecoder.ts';
import { computeRaw16Metrics } from '../src/utils/imageMetrics.ts';

function buildMinimal16BitTiff(
  pixels: number[],
  width: number,
  height: number,
  byteOrder: 'II' | 'MM'
): ArrayBuffer {
  const le = byteOrder === 'II';
  const numEntries = 8;
  const ifdOffset = 8;
  const pixelDataOffset = ifdOffset + 2 + numEntries * 12 + 4;
  const pixelByteCount = pixels.length * 2;
  const buf = new ArrayBuffer(pixelDataOffset + pixelByteCount);
  const view = new DataView(buf);

  // Header
  view.setUint8(0, le ? 0x49 : 0x4d);
  view.setUint8(1, le ? 0x49 : 0x4d);
  view.setUint16(2, 42, le);
  view.setUint32(4, ifdOffset, le);

  // IFD
  view.setUint16(ifdOffset, numEntries, le);
  const entries: Array<[number, number, number, number]> = [
    [256, 4, 1, width], // ImageWidth (LONG)
    [257, 4, 1, height], // ImageLength (LONG)
    [258, 3, 1, 16], // BitsPerSample = 16 (SHORT)
    [259, 3, 1, 1], // Compression = 1 (Uncompressed)
    [262, 3, 1, 1], // PhotometricInterpretation = 1 (BlackIsZero)
    [273, 4, 1, pixelDataOffset], // StripOffsets
    [277, 3, 1, 1], // SamplesPerPixel = 1
    [279, 4, 1, pixelByteCount], // StripByteCounts
  ];

  entries.forEach(([tag, type, count, val], idx) => {
    const pos = ifdOffset + 2 + idx * 12;
    view.setUint16(pos, tag, le);
    view.setUint16(pos + 2, type, le);
    view.setUint32(pos + 4, count, le);
    if (type === 3) {
      view.setUint16(pos + 8, val, le);
      view.setUint16(pos + 10, 0, le);
    } else {
      view.setUint32(pos + 8, val, le);
    }
  });
  view.setUint32(ifdOffset + 2 + numEntries * 12, 0, le); // Next IFD = 0

  // Pixel payload
  pixels.forEach((p, idx) => {
    view.setUint16(pixelDataOffset + idx * 2, p, le);
  });

  return buf;
}

async function run() {
  const testPixels = [0, 256, 257, 65535];

  for (const order of ['II', 'MM'] as const) {
    const tiffBuf = buildMinimal16BitTiff(testPixels, 2, 2, order);
    assert.equal(isTiffMagic(tiffBuf), true, `${order}: magic should be detected`);

    const decoded = await decodeTiffBuffer(tiffBuf);
    assert.equal(decoded.width, 2);
    assert.equal(decoded.height, 2);
    assert.equal(decoded.bitDepth, 16);
    assert.equal(decoded.byteOrder, order);
    assert.ok(decoded.raw16, `${order}: raw16 must be preserved`);
    assert.deepEqual(
      Array.from(decoded.raw16),
      testPixels,
      `${order}: raw16 must keep exact [0, 256, 257, 65535]`
    );

    // Confirm 8-bit display collapses 256 and 257 to identical 8-bit values (1 === 1)
    assert.equal(decoded.displayRgba[4], decoded.displayRgba[8], `${order}: 8-bit display collapses 256 & 257`);

    // Confirm raw16 metric comparison distinguishes 256 vs 257 accurately!
    const altered = new Uint16Array([0, 256, 256, 65535]);
    const m = computeRaw16Metrics(decoded.raw16, altered, 2, 2, 1, 'rgb');
    const expectedPsnr = 10 * Math.log10((65535 * 65535) / 0.25); // 102.35 dB
    assert.ok(
      Math.abs(m.psnr - expectedPsnr) < 0.01,
      `${order}: expected PSNR ~${expectedPsnr.toFixed(2)} dB, got ${m.psnr.toFixed(2)} dB`
    );
    assert.ok(m.mae > 0, `${order}: MAE must be non-zero for 257 vs 256`);

    console.log(
      `PASS [${order}] raw16=${JSON.stringify(Array.from(decoded.raw16))} | display8=[${decoded.displayRgba[0]},${decoded.displayRgba[4]},${decoded.displayRgba[8]},${decoded.displayRgba[12]}] | 1-LSB PSNR=${m.psnr.toFixed(2)} dB`
    );
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
