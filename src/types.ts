export type Lang = 'zh' | 'en';

export type JournalPresetId =
  | 'cvpr_double'
  | 'cvpr_single'
  | 'ieee_double'
  | 'ieee_single'
  | 'nature_double'
  | 'nature_single'
  | 'custom';

export interface JournalPreset {
  id: JournalPresetId;
  nameEn: string;
  nameZh: string;
  widthMm: number;
  defaultFont: FontFamily;
  defaultFontSizePt: number;
  latexEnv: 'figure*' | 'figure';
}

export const JOURNAL_PRESETS: JournalPreset[] = [
  {
    id: 'cvpr_double',
    nameEn: 'CVPR / ICCV (2-Col · 175 mm)',
    nameZh: 'CVPR / ICCV 双栏 (175 mm)',
    widthMm: 175,
    defaultFont: 'times',
    defaultFontSizePt: 9,
    latexEnv: 'figure*',
  },
  {
    id: 'cvpr_single',
    nameEn: 'CVPR / ICCV (1-Col · 83 mm)',
    nameZh: 'CVPR / ICCV 单栏 (83 mm)',
    widthMm: 83,
    defaultFont: 'times',
    defaultFontSizePt: 8,
    latexEnv: 'figure',
  },
  {
    id: 'ieee_double',
    nameEn: 'IEEE TPAMI (2-Col · 181.6 mm)',
    nameZh: 'IEEE TPAMI 双栏 (181.6 mm)',
    widthMm: 181.6,
    defaultFont: 'times',
    defaultFontSizePt: 8.5,
    latexEnv: 'figure*',
  },
  {
    id: 'ieee_single',
    nameEn: 'IEEE TPAMI (1-Col · 88.9 mm)',
    nameZh: 'IEEE TPAMI 单栏 (88.9 mm)',
    widthMm: 88.9,
    defaultFont: 'times',
    defaultFontSizePt: 8,
    latexEnv: 'figure',
  },
  {
    id: 'nature_double',
    nameEn: 'Nature / Science (2-Col · 180 mm)',
    nameZh: 'Nature / Science 双栏 (180 mm)',
    widthMm: 180,
    defaultFont: 'helvetica',
    defaultFontSizePt: 8,
    latexEnv: 'figure*',
  },
  {
    id: 'nature_single',
    nameEn: 'Nature / Science (1-Col · 89 mm)',
    nameZh: 'Nature / Science 单栏 (89 mm)',
    widthMm: 89,
    defaultFont: 'helvetica',
    defaultFontSizePt: 7.5,
    latexEnv: 'figure',
  },
  {
    id: 'custom',
    nameEn: 'Custom Width',
    nameZh: '自定义栏宽',
    widthMm: 175,
    defaultFont: 'times',
    defaultFontSizePt: 9,
    latexEnv: 'figure*',
  },
];

export type InsetLayout = 'bottom_split' | 'right_stack' | 'corner_inset';
export type CornerPosition = 'br' | 'bl' | 'tr' | 'tl';
export type FontFamily = 'times' | 'helvetica';
export type LabelPosition = 'top' | 'bottom';
export type LabelPrefixStyle = 'none' | 'abc_paren' | 'abc_dot';
export type ColormapName = 'turbo' | 'viridis' | 'inferno';

export interface RoiBox {
  id: string;
  /** Normalized coordinates [0, 1] relative to the cell image */
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export interface CellMetrics {
  psnr: number;
  ssim: number;
  mae: number;
}

export interface CellImage {
  dataUrl: string;
  width: number;
  height: number;
  fileName: string;
  /** Original decoded bit depth (16 for 16-bit TIFFs; default 8) */
  bitDepth?: 8 | 16;
  /** Samples per pixel in raw16 (1 = grayscale/depth, 3 = RGB, 4 = RGBA) */
  rawChannels?: number;
  /** Unquantized 16-bit pixel values preserved strictly for scientific metrics & residual maps */
  raw16?: Uint16Array;
  metrics?: CellMetrics;
  errorMapDataUrl?: string;
  customMetricsText?: string;
  errorMaxValue?: number;
}

export interface MethodColumn {
  id: string;
  label: string;
  isGroundTruth?: boolean;
}

export interface SampleRow {
  id: string;
  label: string;
  rois: RoiBox[];
  cells: Record<string, CellImage | null>;
}

export interface FigureSettings {
  presetId: JournalPresetId;
  customWidthMm: number;
  insetLayout: InsetLayout;
  cornerPosition: CornerPosition;
  insetRatio: number; // 0.25 - 0.55
  lockRoiAspect: boolean;
  pixelated: boolean; // Nearest-neighbor crisp pixels vs smooth
  boxLineWidthPt: number;
  showConnectors: boolean;
  colGapMm: number;
  rowGapMm: number;
  insetGapMm: number;
  fontFamily: FontFamily;
  fontSizePt: number;
  labelPosition: LabelPosition;
  labelPrefixStyle: LabelPrefixStyle;
  showRowLabels: boolean;
  showMetricsBadge: boolean;
  metricsPosition: CornerPosition;
  psnrChannel: 'rgb' | 'y';
  showErrorHeatmap: boolean;
  colormap: ColormapName;
  errorGain: number;
  exportDpi: 300 | 600;
  backgroundColor: string;
}

export interface ProjectData {
  version: 1;
  savedAt: string;
  columns: MethodColumn[];
  rows: SampleRow[];
  settings: FigureSettings;
}

export const ROI_PALETTE = [
  '#ef4444', // Red
  '#22c55e', // Green
  '#3b82f6', // Blue
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#06b6d4', // Cyan
];

export const DEFAULT_SETTINGS: FigureSettings = {
  presetId: 'cvpr_double',
  customWidthMm: 175,
  insetLayout: 'bottom_split',
  cornerPosition: 'br',
  insetRatio: 0.42,
  lockRoiAspect: true,
  pixelated: true,
  boxLineWidthPt: 1.5,
  showConnectors: true,
  colGapMm: 2.0,
  rowGapMm: 3.5,
  insetGapMm: 1.0,
  fontFamily: 'times',
  fontSizePt: 9,
  labelPosition: 'bottom',
  labelPrefixStyle: 'abc_paren',
  showRowLabels: false,
  showMetricsBadge: true,
  metricsPosition: 'tl',
  psnrChannel: 'rgb',
  showErrorHeatmap: false,
  colormap: 'turbo',
  errorGain: 4.0,
  exportDpi: 600,
  backgroundColor: '#ffffff',
};
