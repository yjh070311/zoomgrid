import type { CellImage, CellMetrics, ColormapName, RoiBox } from '../types';
import { decodeTiffBuffer, isTiffFileName, isTiffMagic } from './tiffDecoder.ts';

/** Load an HTMLImageElement from a data URL */
export function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = dataUrl;
  });
}

/** Read a File (PNG/JPG/WebP or 8/16-bit TIFF) into a CellImage, preserving raw16 for metrics */
export async function readImageFile(file: File): Promise<CellImage> {
  const headBuf = await file.slice(0, 8).arrayBuffer();
  if (isTiffFileName(file.name) || isTiffMagic(headBuf)) {
    const fullBuf = await file.arrayBuffer();
    const decoded = await decodeTiffBuffer(fullBuf);
    const c = document.createElement('canvas');
    c.width = decoded.width;
    c.height = decoded.height;
    const ctx = c.getContext('2d')!;
    const imgData = ctx.createImageData(decoded.width, decoded.height);
    imgData.data.set(decoded.displayRgba);
    ctx.putImageData(imgData, 0, 0);
    const dataUrl = c.toDataURL('image/png');
    c.width = 0;
    c.height = 0;
    return {
      dataUrl,
      width: decoded.width,
      height: decoded.height,
      fileName: file.name,
      bitDepth: decoded.bitDepth,
      rawChannels: decoded.samplesPerPixel,
      raw16: decoded.raw16,
    };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
  const img = await loadImage(dataUrl);
  return {
    dataUrl,
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    fileName: file.name,
    bitDepth: 8,
  };
}

/** Scientific perceptually-uniform colormaps (t in [0, 1]) -> [r, g, b] in 0..255 */
export function sampleColormap(name: ColormapName, tRaw: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, tRaw));
  const stops: Record<ColormapName, Array<[number, number, number]>> = {
    turbo: [
      [48, 18, 59],
      [65, 69, 171],
      [43, 131, 186],
      [46, 188, 152],
      [148, 224, 92],
      [240, 211, 56],
      [249, 134, 38],
      [214, 54, 24],
      [122, 4, 3],
    ],
    viridis: [
      [68, 1, 84],
      [71, 44, 122],
      [59, 81, 139],
      [44, 113, 142],
      [33, 144, 141],
      [39, 173, 129],
      [92, 200, 99],
      [170, 220, 50],
      [253, 231, 37],
    ],
    inferno: [
      [0, 0, 4],
      [31, 12, 72],
      [85, 15, 109],
      [136, 34, 106],
      [186, 54, 85],
      [227, 89, 51],
      [249, 140, 10],
      [249, 201, 50],
      [252, 255, 164],
    ],
  };

  const lut = stops[name];
  const scaled = t * (lut.length - 1);
  const idx = Math.min(lut.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = lut[idx];
  const b = lut[idx + 1];
  return [
    Math.round(a[0] + (b[0] - a[0]) * frac),
    Math.round(a[1] + (b[1] - a[1]) * frac),
    Math.round(a[2] + (b[2] - a[2]) * frac),
  ];
}

/** Maximum error intensity (0..255) mapped to 1.0 on the active residual colormap */
export function getErrorMaxValue(errorGain: number): number {
  return Math.min(255, Math.round(255 / Math.max(0.5, errorGain)));
}

function computeSsimPlane(
  pred: Uint8ClampedArray | Uint16Array | Float32Array,
  gt: Uint8ClampedArray | Uint16Array | Float32Array,
  width: number,
  height: number,
  stride: number,
  offset: number,
  maxVal = 255
): number {
  const C1 = (0.01 * maxVal) ** 2;
  const C2 = (0.03 * maxVal) ** 2;
  const blockSize = 8;
  let ssimSum = 0;
  let blockCount = 0;

  if (width >= blockSize && height >= blockSize) {
    const cnt = blockSize * blockSize;
    for (let by = 0; by + blockSize <= height; by += blockSize) {
      for (let bx = 0; bx + blockSize <= width; bx += blockSize) {
        let sumP = 0;
        let sumG = 0;
        let sumP2 = 0;
        let sumG2 = 0;
        let sumPG = 0;
        for (let dy = 0; dy < blockSize; dy++) {
          let idx = ((by + dy) * width + bx) * stride + offset;
          for (let dx = 0; dx < blockSize; dx++) {
            const vp = pred[idx];
            const vg = gt[idx];
            sumP += vp;
            sumG += vg;
            sumP2 += vp * vp;
            sumG2 += vg * vg;
            sumPG += vp * vg;
            idx += stride;
          }
        }
        const meanP = sumP / cnt;
        const meanG = sumG / cnt;
        const varP = Math.max(0, (sumP2 - sumP * meanP) / (cnt - 1));
        const varG = Math.max(0, (sumG2 - sumG * meanG) / (cnt - 1));
        const covPG = (sumPG - sumP * meanG) / (cnt - 1);
        const num = (2 * meanP * meanG + C1) * (2 * covPG + C2);
        const den = (meanP * meanP + meanG * meanG + C1) * (varP + varG + C2);
        ssimSum += num / den;
        blockCount++;
      }
    }
  } else {
    const cnt = width * height;
    if (cnt > 1) {
      let sumP = 0;
      let sumG = 0;
      let sumP2 = 0;
      let sumG2 = 0;
      let sumPG = 0;
      for (let i = 0; i < cnt; i++) {
        const idx = i * stride + offset;
        const vp = pred[idx];
        const vg = gt[idx];
        sumP += vp;
        sumG += vg;
        sumP2 += vp * vp;
        sumG2 += vg * vg;
        sumPG += vp * vg;
      }
      const meanP = sumP / cnt;
      const meanG = sumG / cnt;
      const varP = Math.max(0, (sumP2 - sumP * meanP) / (cnt - 1));
      const varG = Math.max(0, (sumG2 - sumG * meanG) / (cnt - 1));
      const covPG = (sumPG - sumP * meanG) / (cnt - 1);
      const num = (2 * meanP * meanG + C1) * (2 * covPG + C2);
      const den = (meanP * meanP + meanG * meanG + C1) * (varP + varG + C2);
      ssimSum = num / den;
      blockCount = 1;
    }
  }

  return blockCount > 0 ? Math.max(0, Math.min(1, ssimSum / blockCount)) : 1;
}

/**
 * Compute exact unquantized 16-bit PSNR, SSIM, and normalized MAE directly from raw Uint16Array buffers
 * (MAX_I = 65535), preserving 1-LSB distinctions such as 256 vs 257 that collapse in 8-bit buffers.
 */
export function computeRaw16Metrics(
  predRaw: Uint16Array,
  gtRaw: Uint16Array,
  width: number,
  height: number,
  channels: number,
  psnrChannel: 'rgb' | 'y' = 'rgb'
): CellMetrics {
  const nPixels = width * height;
  const maxVal = 65535;
  let mseSum = 0;
  let maeSum = 0;
  let ssim: number;

  if (channels === 1) {
    for (let i = 0; i < nPixels; i++) {
      const d = predRaw[i] - gtRaw[i];
      mseSum += d * d;
      maeSum += Math.abs(d);
    }
    ssim = computeSsimPlane(predRaw, gtRaw, width, height, 1, 0, maxVal);
  } else if (psnrChannel === 'y') {
    const lumP = new Float32Array(nPixels);
    const lumG = new Float32Array(nPixels);
    for (let i = 0; i < nPixels; i++) {
      const o = i * channels;
      const yp = 0.299 * predRaw[o] + 0.587 * predRaw[o + 1] + 0.114 * predRaw[o + 2];
      const yg = 0.299 * gtRaw[o] + 0.587 * gtRaw[o + 1] + 0.114 * gtRaw[o + 2];
      lumP[i] = yp;
      lumG[i] = yg;
      const dy = yp - yg;
      mseSum += dy * dy;
      maeSum += Math.abs(dy);
    }
    ssim = computeSsimPlane(lumP, lumG, width, height, 1, 0, maxVal);
  } else {
    const colorCh = Math.min(3, channels);
    for (let i = 0; i < nPixels; i++) {
      const o = i * channels;
      let sq = 0;
      let ab = 0;
      for (let c = 0; c < colorCh; c++) {
        const d = predRaw[o + c] - gtRaw[o + c];
        sq += d * d;
        ab += Math.abs(d);
      }
      mseSum += sq / colorCh;
      maeSum += ab / colorCh;
    }
    let ssimAcc = 0;
    for (let c = 0; c < colorCh; c++) {
      ssimAcc += computeSsimPlane(predRaw, gtRaw, width, height, channels, c, maxVal);
    }
    ssim = ssimAcc / colorCh;
  }

  const mse = mseSum / Math.max(1, nPixels);
  const psnr = mse < 1e-9 ? 99.9 : 10 * Math.log10((maxVal * maxVal) / mse);
  const mae = maeSum / Math.max(1, nPixels) / maxVal;
  return { psnr, ssim, mae };
}

/**
 * Compute PSNR, SSIM, MAE and a |Pred - GT| error residual heatmap locally in browser.
 * When both pred and gt carry raw 16-bit buffers (raw16), metrics and error maps are computed
 * directly from the unquantized 16-bit values (0..65535) with zero 8-bit loss.
 */
export async function computeMetricsAndErrorMap(
  pred: CellImage,
  gt: CellImage,
  colormap: ColormapName,
  errorGain: number,
  psnrChannel: 'rgb' | 'y' = 'rgb'
): Promise<{ metrics: CellMetrics; errorMapDataUrl: string; errorMaxValue: number }> {
  const safeGain = Math.max(0.5, errorGain);
  const errorMaxValue = getErrorMaxValue(safeGain);

  // Raw 16-bit scientific comparison path (preserves full 16-bit precision, e.g. 256 vs 257)
  if (
    pred.raw16 &&
    gt.raw16 &&
    pred.width === gt.width &&
    pred.height === gt.height &&
    (pred.rawChannels ?? 1) === (gt.rawChannels ?? 1)
  ) {
    const w = gt.width;
    const h = gt.height;
    const ch = gt.rawChannels ?? 1;
    const metrics = computeRaw16Metrics(pred.raw16, gt.raw16, w, h, ch, psnrChannel);

    const cErr = document.createElement('canvas');
    cErr.width = w;
    cErr.height = h;
    const ctxErr = cErr.getContext('2d')!;
    const errImgData = ctxErr.createImageData(w, h);
    const dErr = errImgData.data;
    const nPixels = w * h;
    const colorCh = Math.min(3, ch);

    for (let i = 0; i < nPixels; i++) {
      const o = i * 4;
      let absErr: number;
      if (ch === 1) {
        absErr = Math.abs(pred.raw16[i] - gt.raw16[i]);
      } else if (psnrChannel === 'y') {
        const s = i * ch;
        const yp = 0.299 * pred.raw16[s] + 0.587 * pred.raw16[s + 1] + 0.114 * pred.raw16[s + 2];
        const yg = 0.299 * gt.raw16[s] + 0.587 * gt.raw16[s + 1] + 0.114 * gt.raw16[s + 2];
        absErr = Math.abs(yp - yg);
      } else {
        const s = i * ch;
        let sum = 0;
        for (let c = 0; c < colorCh; c++) sum += Math.abs(pred.raw16[s + c] - gt.raw16[s + c]);
        absErr = sum / colorCh;
      }
      const normErr = Math.min(1, (absErr / 65535) * safeGain);
      const [cr, cg, cb] = sampleColormap(colormap, normErr);
      dErr[o] = cr;
      dErr[o + 1] = cg;
      dErr[o + 2] = cb;
      dErr[o + 3] = 255;
    }

    ctxErr.putImageData(errImgData, 0, 0);
    const errorMapDataUrl = cErr.toDataURL('image/png');
    cErr.width = 0;
    cErr.height = 0;
    return { metrics, errorMapDataUrl, errorMaxValue };
  }

  const [predImg, gtImg] = await Promise.all([loadImage(pred.dataUrl), loadImage(gt.dataUrl)]);

  const natW = gtImg.naturalWidth || gt.width || 1;
  const natH = gtImg.naturalHeight || gt.height || 1;
  const maxDim = 2048;
  const scale = Math.min(1, maxDim / Math.max(1, natW, natH));
  const evalW = Math.max(1, Math.round(natW * scale));
  const evalH = Math.max(1, Math.round(natH * scale));

  const cPred = document.createElement('canvas');
  cPred.width = evalW;
  cPred.height = evalH;
  const ctxPred = cPred.getContext('2d', { willReadFrequently: true })!;
  ctxPred.imageSmoothingEnabled =
    (predImg.naturalWidth || pred.width) !== evalW ||
    (predImg.naturalHeight || pred.height) !== evalH;
  ctxPred.imageSmoothingQuality = 'high';
  ctxPred.drawImage(predImg, 0, 0, evalW, evalH);
  const dPred = ctxPred.getImageData(0, 0, evalW, evalH).data;

  const cGt = document.createElement('canvas');
  cGt.width = evalW;
  cGt.height = evalH;
  const ctxGt = cGt.getContext('2d', { willReadFrequently: true })!;
  ctxGt.imageSmoothingEnabled = natW !== evalW || natH !== evalH;
  ctxGt.imageSmoothingQuality = 'high';
  ctxGt.drawImage(gtImg, 0, 0, evalW, evalH);
  const dGt = ctxGt.getImageData(0, 0, evalW, evalH).data;

  const cErr = document.createElement('canvas');
  cErr.width = evalW;
  cErr.height = evalH;
  const ctxErr = cErr.getContext('2d')!;
  const errImgData = ctxErr.createImageData(evalW, evalH);
  const dErr = errImgData.data;

  const nPixels = evalW * evalH;
  let mseSum = 0;
  let maeSum = 0;
  let ssim: number;

  if (psnrChannel === 'y') {
    const lumP = new Float32Array(nPixels);
    const lumG = new Float32Array(nPixels);
    for (let i = 0; i < nPixels; i++) {
      const o = i * 4;
      const yp = 0.299 * dPred[o] + 0.587 * dPred[o + 1] + 0.114 * dPred[o + 2];
      const yg = 0.299 * dGt[o] + 0.587 * dGt[o + 1] + 0.114 * dGt[o + 2];
      lumP[i] = yp;
      lumG[i] = yg;

      const dy = yp - yg;
      mseSum += dy * dy;
      const absErr = Math.abs(dy);
      maeSum += absErr;

      const normErr = Math.min(1, (absErr / 255) * safeGain);
      const [cr, cg, cb] = sampleColormap(colormap, normErr);
      dErr[o] = cr;
      dErr[o + 1] = cg;
      dErr[o + 2] = cb;
      dErr[o + 3] = 255;
    }
    ssim = computeSsimPlane(lumP, lumG, evalW, evalH, 1, 0);
  } else {
    for (let i = 0; i < nPixels; i++) {
      const o = i * 4;
      const dr = dPred[o] - dGt[o];
      const dg = dPred[o + 1] - dGt[o + 1];
      const db = dPred[o + 2] - dGt[o + 2];

      mseSum += (dr * dr + dg * dg + db * db) / 3;
      const absErr = (Math.abs(dr) + Math.abs(dg) + Math.abs(db)) / 3;
      maeSum += absErr;

      const normErr = Math.min(1, (absErr / 255) * safeGain);
      const [cr, cg, cb] = sampleColormap(colormap, normErr);
      dErr[o] = cr;
      dErr[o + 1] = cg;
      dErr[o + 2] = cb;
      dErr[o + 3] = 255;
    }
    const ssimR = computeSsimPlane(dPred, dGt, evalW, evalH, 4, 0);
    const ssimG = computeSsimPlane(dPred, dGt, evalW, evalH, 4, 1);
    const ssimB = computeSsimPlane(dPred, dGt, evalW, evalH, 4, 2);
    ssim = (ssimR + ssimG + ssimB) / 3;
  }

  ctxErr.putImageData(errImgData, 0, 0);
  const errorMapDataUrl = cErr.toDataURL('image/png');

  // Release temporary canvas backing stores promptly
  cPred.width = 0;
  cPred.height = 0;
  cGt.width = 0;
  cGt.height = 0;
  cErr.width = 0;
  cErr.height = 0;

  const mse = mseSum / nPixels;
  const psnr = mse < 1e-6 ? 99.9 : 10 * Math.log10((255 * 255) / mse);
  const mae = maeSum / nPixels / 255;

  return {
    metrics: { psnr, ssim, mae },
    errorMapDataUrl,
    errorMaxValue,
  };
}

/**
 * Extract an exact ROI crop from a source image and render it to a PNG dataUrl
 * at target pixel resolution, preserving crisp Nearest-Neighbor vs Smooth without border bleed.
 */
export async function extractRoiPatchDataUrl(
  srcDataUrl: string,
  roi: RoiBox,
  targetWidthPx: number,
  targetHeightPx: number,
  pixelated: boolean
): Promise<string> {
  const img = await loadImage(srcDataUrl);
  const w = Math.max(1, img.naturalWidth || img.width);
  const h = Math.max(1, img.naturalHeight || img.height);

  const sw = Math.max(1, Math.min(w, Math.round(roi.w * w)));
  const sh = Math.max(1, Math.min(h, Math.round(roi.h * h)));
  const sx = Math.max(0, Math.min(w - sw, Math.round(roi.x * w)));
  const sy = Math.max(0, Math.min(h - sh, Math.round(roi.y * h)));

  const outW = Math.max(16, Math.round(targetWidthPx));
  const outH = Math.max(16, Math.round(targetHeightPx));

  // Isolate the exact 1:1 crop first so smooth resampling never bleeds outside ROI borders
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = sw;
  cropCanvas.height = sh;
  const cropCtx = cropCanvas.getContext('2d')!;
  cropCtx.imageSmoothingEnabled = false;
  cropCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = !pixelated;
  if (!pixelated) {
    ctx.imageSmoothingQuality = 'high';
  }
  ctx.drawImage(cropCanvas, 0, 0, sw, sh, 0, 0, outW, outH);
  const result = canvas.toDataURL('image/png');

  cropCanvas.width = 0;
  cropCanvas.height = 0;
  canvas.width = 0;
  canvas.height = 0;
  return result;
}
