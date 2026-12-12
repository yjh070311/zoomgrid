import type { CellImage, CellMetrics, ColormapName, RoiBox } from '../types';

/** Load an HTMLImageElement from a data URL */
export function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = dataUrl;
  });
}

/** Read a File (PNG/JPG/WebP) into a CellImage with natural dimensions */
export async function readImageFile(file: File): Promise<CellImage> {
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

/**
 * Compute PSNR, SSIM, MAE and a |Pred - GT| error residual heatmap locally in browser.
 * Resamples both images to a common evaluation grid if dimensions differ slightly.
 */
export async function computeMetricsAndErrorMap(
  pred: CellImage,
  gt: CellImage,
  colormap: ColormapName,
  errorGain: number
): Promise<{ metrics: CellMetrics; errorMapDataUrl: string }> {
  const [predImg, gtImg] = await Promise.all([loadImage(pred.dataUrl), loadImage(gt.dataUrl)]);

  const evalW = Math.min(gtImg.naturalWidth || gt.width, 512);
  const evalH = Math.max(
    1,
    Math.round(((gtImg.naturalHeight || gt.height) / Math.max(1, gtImg.naturalWidth || gt.width)) * evalW)
  );

  const cPred = document.createElement('canvas');
  cPred.width = evalW;
  cPred.height = evalH;
  const ctxPred = cPred.getContext('2d', { willReadFrequently: true })!;
  ctxPred.drawImage(predImg, 0, 0, evalW, evalH);
  const dPred = ctxPred.getImageData(0, 0, evalW, evalH).data;

  const cGt = document.createElement('canvas');
  cGt.width = evalW;
  cGt.height = evalH;
  const ctxGt = cGt.getContext('2d', { willReadFrequently: true })!;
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

  // Luminance arrays for fast global+patch SSIM
  const lumP = new Float32Array(nPixels);
  const lumG = new Float32Array(nPixels);

  for (let i = 0; i < nPixels; i++) {
    const o = i * 4;
    const dr = dPred[o] - dGt[o];
    const dg = dPred[o + 1] - dGt[o + 1];
    const db = dPred[o + 2] - dGt[o + 2];

    mseSum += (dr * dr + dg * dg + db * db) / 3;
    const absErr = (Math.abs(dr) + Math.abs(dg) + Math.abs(db)) / 3;
    maeSum += absErr;

    lumP[i] = 0.299 * dPred[o] + 0.587 * dPred[o + 1] + 0.114 * dPred[o + 2];
    lumG[i] = 0.299 * dGt[o] + 0.587 * dGt[o + 1] + 0.114 * dGt[o + 2];

    const normErr = Math.min(1, (absErr / 255) * errorGain);
    const [cr, cg, cb] = sampleColormap(colormap, normErr);
    dErr[o] = cr;
    dErr[o + 1] = cg;
    dErr[o + 2] = cb;
    dErr[o + 3] = 255;
  }

  ctxErr.putImageData(errImgData, 0, 0);

  const mse = mseSum / nPixels;
  const psnr = mse < 1e-6 ? 99.9 : 10 * Math.log10((255 * 255) / mse);
  const mae = maeSum / nPixels / 255;

  // Block-averaged SSIM (8x8 patches) for realistic scientific SSIM value
  const C1 = (0.01 * 255) ** 2;
  const C2 = (0.03 * 255) ** 2;
  const blockSize = 8;
  let ssimSum = 0;
  let blockCount = 0;

  for (let by = 0; by + blockSize <= evalH; by += blockSize) {
    for (let bx = 0; bx + blockSize <= evalW; bx += blockSize) {
      let sumP = 0;
      let sumG = 0;
      const cnt = blockSize * blockSize;
      for (let dy = 0; dy < blockSize; dy++) {
        const rowOff = (by + dy) * evalW + bx;
        for (let dx = 0; dx < blockSize; dx++) {
          sumP += lumP[rowOff + dx];
          sumG += lumG[rowOff + dx];
        }
      }
      const meanP = sumP / cnt;
      const meanG = sumG / cnt;
      let varP = 0;
      let varG = 0;
      let covPG = 0;
      for (let dy = 0; dy < blockSize; dy++) {
        const rowOff = (by + dy) * evalW + bx;
        for (let dx = 0; dx < blockSize; dx++) {
          const dp = lumP[rowOff + dx] - meanP;
          const dg = lumG[rowOff + dx] - meanG;
          varP += dp * dp;
          varG += dg * dg;
          covPG += dp * dg;
        }
      }
      varP /= cnt - 1;
      varG /= cnt - 1;
      covPG /= cnt - 1;
      const num = (2 * meanP * meanG + C1) * (2 * covPG + C2);
      const den = (meanP * meanP + meanG * meanG + C1) * (varP + varG + C2);
      ssimSum += num / den;
      blockCount++;
    }
  }

  const ssim = blockCount > 0 ? Math.max(0, Math.min(1, ssimSum / blockCount)) : 1;

  return {
    metrics: { psnr, ssim, mae },
    errorMapDataUrl: cErr.toDataURL('image/png'),
  };
}

/**
 * Extract an exact ROI crop from a source image and render it to a PNG dataUrl
 * at target pixel resolution, respecting crisp Nearest-Neighbor vs Smooth interpolation.
 */
export async function extractRoiPatchDataUrl(
  srcDataUrl: string,
  roi: RoiBox,
  targetWidthPx: number,
  targetHeightPx: number,
  pixelated: boolean
): Promise<string> {
  const img = await loadImage(srcDataUrl);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const sx = Math.max(0, Math.min(w - 1, Math.round(roi.x * w)));
  const sy = Math.max(0, Math.min(h - 1, Math.round(roi.y * h)));
  const sw = Math.max(2, Math.min(w - sx, Math.round(roi.w * w)));
  const sh = Math.max(2, Math.min(h - sy, Math.round(roi.h * h)));

  const outW = Math.max(16, Math.round(targetWidthPx));
  const outH = Math.max(16, Math.round(targetHeightPx));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = !pixelated;
  if (!pixelated) {
    ctx.imageSmoothingQuality = 'high';
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  return canvas.toDataURL('image/png');
}
