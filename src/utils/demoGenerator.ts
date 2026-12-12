import type { CellImage, MethodColumn, SampleRow } from '../types';
import { loadImage } from './imageMetrics';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Generate degraded benchmark variants locally in browser Canvas from a real Public-Domain GT image */
function buildDegradedVariants(
  gtImg: HTMLImageElement,
  mode: 'sr' | 'microscopy',
  baseName: string
): Record<'input' | 'baseline' | 'ours' | 'gt', CellImage> {
  const width = gtImg.naturalWidth || gtImg.width;
  const height = gtImg.naturalHeight || gtImg.height;

  const gtCanvas = document.createElement('canvas');
  gtCanvas.width = width;
  gtCanvas.height = height;
  const gtCtx = gtCanvas.getContext('2d')!;
  gtCtx.drawImage(gtImg, 0, 0, width, height);
  const gtUrl = gtCanvas.toDataURL('image/png');

  const makeVariant = (quality: 'input' | 'baseline' | 'ours'): CellImage => {
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const octx = out.getContext('2d')!;

    if (mode === 'sr') {
      if (quality === 'input') {
        // Authentic 4x LR downscale + nearest-neighbor blockiness + mild sensor noise
        const tmp = document.createElement('canvas');
        tmp.width = Math.max(16, Math.round(width / 4));
        tmp.height = Math.max(16, Math.round(height / 4));
        const tctx = tmp.getContext('2d')!;
        tctx.imageSmoothingEnabled = true;
        tctx.imageSmoothingQuality = 'high';
        tctx.drawImage(gtCanvas, 0, 0, tmp.width, tmp.height);

        octx.imageSmoothingEnabled = false;
        octx.drawImage(tmp, 0, 0, width, height);
        const imgData = octx.getImageData(0, 0, width, height);
        const rng = seededRandom(108);
        for (let i = 0; i < imgData.data.length; i += 4) {
          const n = (rng() - 0.5) * 28;
          imgData.data[i] = Math.max(0, Math.min(255, imgData.data[i] + n));
          imgData.data[i + 1] = Math.max(0, Math.min(255, imgData.data[i + 1] + n));
          imgData.data[i + 2] = Math.max(0, Math.min(255, imgData.data[i + 2] + n));
        }
        octx.putImageData(imgData, 0, 0);
        tmp.width = 0;
        tmp.height = 0;
      } else if (quality === 'baseline') {
        // Classic over-smoothed Bicubic / CNN baseline (3.2x downscale + smooth blur)
        const tmp = document.createElement('canvas');
        tmp.width = Math.max(16, Math.round(width / 3.2));
        tmp.height = Math.max(16, Math.round(height / 3.2));
        const tctx = tmp.getContext('2d')!;
        tctx.imageSmoothingEnabled = true;
        tctx.imageSmoothingQuality = 'high';
        tctx.drawImage(gtCanvas, 0, 0, tmp.width, tmp.height);

        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.filter = 'blur(0.75px)';
        octx.drawImage(tmp, 0, 0, width, height);
        octx.filter = 'none';
        tmp.width = 0;
        tmp.height = 0;
      } else {
        // High-fidelity Ours: subtle realistic residual (<0.3px softening + tiny sensor grain)
        octx.filter = 'blur(0.28px) contrast(1.015)';
        octx.drawImage(gtCanvas, 0, 0);
        octx.filter = 'none';
        const imgData = octx.getImageData(0, 0, width, height);
        const rng = seededRandom(308);
        for (let i = 0; i < imgData.data.length; i += 4) {
          const n = (rng() - 0.5) * 6;
          imgData.data[i] = Math.max(0, Math.min(255, imgData.data[i] + n));
          imgData.data[i + 1] = Math.max(0, Math.min(255, imgData.data[i + 1] + n));
          imgData.data[i + 2] = Math.max(0, Math.min(255, imgData.data[i + 2] + n));
        }
        octx.putImageData(imgData, 0, 0);
      }
    } else {
      // Fluorescence microscopy Poisson-Gaussian low-SNR denoising benchmark
      if (quality === 'input') {
        octx.drawImage(gtCanvas, 0, 0);
        const imgData = octx.getImageData(0, 0, width, height);
        const rng = seededRandom(512);
        for (let i = 0; i < imgData.data.length; i += 4) {
          for (let c = 0; c < 3; c++) {
            const val = imgData.data[i + c];
            // Signal-dependent Poisson shot noise + readout floor
            const sigma = 16 + Math.sqrt(Math.max(1, val)) * 2.8;
            const u = (rng() + rng() + rng() - 1.5) * 0.9;
            imgData.data[i + c] = Math.max(0, Math.min(255, val * 0.9 + u * sigma));
          }
        }
        octx.putImageData(imgData, 0, 0);
      } else if (quality === 'baseline') {
        // Over-smoothed denoiser blurs fine green microtubules & red actin filaments
        octx.filter = 'blur(2.4px)';
        octx.drawImage(gtCanvas, 0, 0);
        octx.filter = 'none';
        const imgData = octx.getImageData(0, 0, width, height);
        const rng = seededRandom(612);
        for (let i = 0; i < imgData.data.length; i += 4) {
          const n = (rng() - 0.5) * 10;
          imgData.data[i] = Math.max(0, Math.min(255, imgData.data[i] + n));
          imgData.data[i + 1] = Math.max(0, Math.min(255, imgData.data[i + 1] + n));
          imgData.data[i + 2] = Math.max(0, Math.min(255, imgData.data[i + 2] + n));
        }
        octx.putImageData(imgData, 0, 0);
      } else {
        // Structure-preserving Ours: crisp cytoskeletal filaments with tiny residual
        octx.filter = 'blur(0.35px)';
        octx.drawImage(gtCanvas, 0, 0);
        octx.filter = 'none';
        const imgData = octx.getImageData(0, 0, width, height);
        const rng = seededRandom(712);
        for (let i = 0; i < imgData.data.length; i += 4) {
          const n = (rng() - 0.5) * 5;
          imgData.data[i] = Math.max(0, Math.min(255, imgData.data[i] + n));
          imgData.data[i + 1] = Math.max(0, Math.min(255, imgData.data[i + 1] + n));
          imgData.data[i + 2] = Math.max(0, Math.min(255, imgData.data[i + 2] + n));
        }
        octx.putImageData(imgData, 0, 0);
      }
    }

    const dataUrl = out.toDataURL('image/png');
    out.width = 0;
    out.height = 0;
    return {
      dataUrl,
      width,
      height,
      fileName: `${baseName}_${quality}.png`,
    };
  };

  const variants = {
    input: makeVariant('input'),
    baseline: makeVariant('baseline'),
    ours: makeVariant('ours'),
    gt: {
      dataUrl: gtUrl,
      width,
      height,
      fileName: `${baseName}_gt.png`,
    },
  };

  gtCanvas.width = 0;
  gtCanvas.height = 0;
  return variants;
}

/** Ready-to-fill 4-column academic blank template (zero images, ready for drag/drop/paste) */
export function createBlankTemplate(): { columns: MethodColumn[]; rows: SampleRow[] } {
  const columns: MethodColumn[] = [
    { id: 'col_input', label: 'Input' },
    { id: 'col_base', label: 'Baseline' },
    { id: 'col_ours', label: 'Ours' },
    { id: 'col_gt', label: 'Ground Truth', isGroundTruth: true },
  ];

  const rows: SampleRow[] = [
    {
      id: 'row_1',
      label: 'Sample-01',
      rois: [
        { id: 'roi_1', x: 0.34, y: 0.30, w: 0.30, h: 0.28, color: '#ef4444' },
      ],
      cells: {
        col_input: null,
        col_base: null,
        col_ours: null,
        col_gt: null,
      },
    },
  ];

  return { columns, rows };
}

/**
 * Load real Kodak PhotoCD benchmark (`kodim08.png`, classic CVPR/TIP super-resolution test image)
 */
export async function loadCvDemo(): Promise<{ columns: MethodColumn[]; rows: SampleRow[] }> {
  const img = await loadImage('./samples/kodim08.png');
  const v = buildDegradedVariants(img, 'sr', 'kodim08');

  const columns: MethodColumn[] = [
    { id: 'col_input', label: 'Input (×4 LR)' },
    { id: 'col_base', label: 'Bicubic' },
    { id: 'col_ours', label: 'Ours' },
    { id: 'col_gt', label: 'Ground Truth', isGroundTruth: true },
  ];

  const rows: SampleRow[] = [
    {
      id: 'row_1',
      label: 'Kodak-08',
      rois: [
        { id: 'roi_1', x: 0.71, y: 0.45, w: 0.25, h: 0.21, color: '#ef4444' },
        { id: 'roi_2', x: 0.20, y: 0.49, w: 0.25, h: 0.21, color: '#22c55e' },
      ],
      cells: {
        col_input: v.input,
        col_base: v.baseline,
        col_ours: v.ours,
        col_gt: v.gt,
      },
    },
  ];

  return { columns, rows };
}

/**
 * Load real NIH Public-Domain Fluorescence Microscopy benchmark (`FluorescentCells.jpg`)
 */
export async function loadMicroscopyDemo(): Promise<{ columns: MethodColumn[]; rows: SampleRow[] }> {
  const img = await loadImage('./samples/fluorescent_cells.jpg');
  const v = buildDegradedVariants(img, 'microscopy', 'nih_cells');

  const columns: MethodColumn[] = [
    { id: 'col_input', label: 'Raw (Low-SNR)' },
    { id: 'col_base', label: 'Baseline' },
    { id: 'col_ours', label: 'Ours' },
    { id: 'col_gt', label: 'GT (Confocal)', isGroundTruth: true },
  ];

  const rows: SampleRow[] = [
    {
      id: 'row_1',
      label: 'BPAE-Cells',
      rois: [
        { id: 'roi_1', x: 0.42, y: 0.46, w: 0.28, h: 0.24, color: '#ef4444' },
        { id: 'roi_2', x: 0.56, y: 0.27, w: 0.28, h: 0.24, color: '#22c55e' },
      ],
      cells: {
        col_input: v.input,
        col_base: v.baseline,
        col_ours: v.ours,
        col_gt: v.gt,
      },
    },
  ];

  return { columns, rows };
}
