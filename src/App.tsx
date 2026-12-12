import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  ROI_PALETTE,
  type FigureSettings,
  type Lang,
  type MethodColumn,
  type ProjectData,
  type RoiBox,
  type SampleRow,
} from './types';
import { t } from './i18n';
import {
  createBlankTemplate,
  loadCvDemo,
  loadMicroscopyDemo,
} from './utils/demoGenerator';
import { computeMetricsAndErrorMap, readImageFile } from './utils/imageMetrics';
import {
  exportHighDpiPng,
  exportProjectJson,
  exportVectorPdf,
  exportVectorSvg,
  generateLatexSnippet,
} from './utils/exporters';
import { computeFigureLayout, getInsetSlotAspect } from './utils/layoutEngine';
import { loadDraft, saveDraft } from './utils/storage';
import { TopBar } from './components/TopBar';
import { FigureCanvas } from './components/FigureCanvas';
import { RightInspector } from './components/RightInspector';
import { LatexModal } from './components/LatexModal';
import { OnboardingGuide } from './components/OnboardingGuide';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast } from './components/ui/Primitives';

const ONBOARDING_STORAGE_KEY = 'zoomgrid_seen_onboarding_v1';
const THEME_STORAGE_KEY = 'zoomgrid_theme_v1';
const MAX_HISTORY = 40;

interface ProjectSnapshot {
  columns: MethodColumn[];
  rows: SampleRow[];
  settings: FigureSettings;
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function getRowMainAspect(row: SampleRow, columns: MethodColumn[]): number {
  for (const col of columns) {
    const cell = row.cells[col.id];
    if (cell && cell.width > 0 && cell.height > 0) {
      return cell.width / cell.height;
    }
  }
  return 4 / 3;
}

export const App: React.FC = () => {
  const initialTemplate = useMemo(() => createBlankTemplate(), []);
  const [lang, setLang] = useState<Lang>('zh');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [columns, setColumns] = useState<MethodColumn[]>(initialTemplate.columns);
  const [rows, setRows] = useState<SampleRow[]>(initialTemplate.rows);
  const [activeRowId, setActiveRowId] = useState<string>(initialTemplate.rows[0].id);
  const [activeRoiId, setActiveRoiId] = useState<string | null>(
    initialTemplate.rows[0].rois[0]?.id ?? null
  );
  const [settings, setSettings] = useState<FigureSettings>(DEFAULT_SETTINGS);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [exportingFormat, setExportingFormat] = useState<string | null>(null);
  const [showLatexModal, setShowLatexModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isDraftLoaded, setIsDraftLoaded] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  // Undo / Redo stacks (kept alongside refs for StrictMode-safe synchronous reads)
  const [past, setPast] = useState<ProjectSnapshot[]>([]);
  const [future, setFuture] = useState<ProjectSnapshot[]>([]);
  const stateRef = useRef<ProjectSnapshot>({ columns, rows, settings });
  stateRef.current = { columns, rows, settings };
  const pastRef = useRef<ProjectSnapshot[]>(past);
  pastRef.current = past;
  const futureRef = useRef<ProjectSnapshot[]>(future);
  futureRef.current = future;

  const lastGroupRef = useRef<{ key: string | null; ts: number }>({ key: null, ts: 0 });
  const hasUserEditedRef = useRef<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const commitHistory = useCallback((groupKey?: string) => {
    hasUserEditedRef.current = true;
    const now = Date.now();
    if (
      groupKey &&
      lastGroupRef.current.key === groupKey &&
      now - lastGroupRef.current.ts < 600
    ) {
      lastGroupRef.current.ts = now;
      return;
    }
    const snap: ProjectSnapshot = {
      columns: stateRef.current.columns,
      rows: stateRef.current.rows,
      settings: stateRef.current.settings,
    };
    const nextPast = [...pastRef.current.slice(-(MAX_HISTORY - 1)), snap];
    pastRef.current = nextPast;
    futureRef.current = [];
    setPast(nextPast);
    setFuture([]);
    lastGroupRef.current = { key: groupKey ?? null, ts: now };
  }, []);

  const applyRestoredSnapshot = useCallback((snap: ProjectSnapshot) => {
    setColumns(snap.columns);
    setRows(snap.rows);
    setSettings({ ...DEFAULT_SETTINGS, ...snap.settings });
    setActiveRowId((curRowId) => {
      const exists = snap.rows.some((r) => r.id === curRowId);
      const nextRow = exists
        ? snap.rows.find((r) => r.id === curRowId)!
        : snap.rows[0];
      if (!nextRow) return curRowId;
      setActiveRoiId((curRoiId) => {
        if (curRoiId && nextRow.rois.some((roi) => roi.id === curRoiId)) {
          return curRoiId;
        }
        return nextRow.rois[0]?.id ?? null;
      });
      return nextRow.id;
    });
  }, []);

  const handleUndo = useCallback(() => {
    const curPast = pastRef.current;
    if (curPast.length === 0) return;
    const target = curPast[curPast.length - 1];
    const nextPast = curPast.slice(0, -1);
    const currentSnap: ProjectSnapshot = {
      columns: stateRef.current.columns,
      rows: stateRef.current.rows,
      settings: stateRef.current.settings,
    };
    const nextFuture = [...futureRef.current.slice(-(MAX_HISTORY - 1)), currentSnap];
    pastRef.current = nextPast;
    futureRef.current = nextFuture;
    lastGroupRef.current = { key: null, ts: 0 };
    hasUserEditedRef.current = true;
    setPast(nextPast);
    setFuture(nextFuture);
    applyRestoredSnapshot(target);
  }, [applyRestoredSnapshot]);

  const handleRedo = useCallback(() => {
    const curFuture = futureRef.current;
    if (curFuture.length === 0) return;
    const target = curFuture[curFuture.length - 1];
    const nextFuture = curFuture.slice(0, -1);
    const currentSnap: ProjectSnapshot = {
      columns: stateRef.current.columns,
      rows: stateRef.current.rows,
      settings: stateRef.current.settings,
    };
    const nextPast = [...pastRef.current.slice(-(MAX_HISTORY - 1)), currentSnap];
    pastRef.current = nextPast;
    futureRef.current = nextFuture;
    lastGroupRef.current = { key: null, ts: 0 };
    hasUserEditedRef.current = true;
    setPast(nextPast);
    setFuture(nextFuture);
    applyRestoredSnapshot(target);
  }, [applyRestoredSnapshot]);

  // Global Undo / Redo keyboard shortcuts (safe against text inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target) || isEditableTarget(document.activeElement)) {
        return;
      }
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if (key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Restore draft from IndexedDB on initial mount; otherwise load real Kodak CV benchmark
  useEffect(() => {
    let active = true;
    loadDraft()
      .then(async (draft) => {
        if (!active) return;
        if (draft) {
          setColumns(draft.columns);
          setRows(draft.rows);
          setSettings({ ...DEFAULT_SETTINGS, ...draft.settings });
          const targetRow =
            draft.rows.find((r) => r.id === draft.activeRowId) ?? draft.rows[0];
          if (targetRow) {
            setActiveRowId(targetRow.id);
            const targetRoi =
              targetRow.rois.find((roi) => roi.id === draft.activeRoiId) ??
              targetRow.rois[0];
            setActiveRoiId(targetRoi?.id ?? null);
          }
          hasUserEditedRef.current = true;
          showToast(t('zh', 'draftRestored'));
        } else {
          try {
            const demo = await loadCvDemo();
            if (!active || hasUserEditedRef.current) return;
            setColumns(demo.columns);
            setRows(demo.rows);
            setActiveRowId(demo.rows[0].id);
            setActiveRoiId(demo.rows[0].rois[0]?.id ?? null);
          } catch (err) {
            console.warn('Failed to load initial Kodak demo, staying on blank template:', err);
          }
        }
      })
      .finally(() => {
        if (active) setIsDraftLoaded(true);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-save to IndexedDB (~600ms) after any user edit
  useEffect(() => {
    if (!isDraftLoaded || !hasUserEditedRef.current) return;
    const timer = window.setTimeout(() => {
      saveDraft({
        version: 1,
        savedAt: new Date().toISOString(),
        columns,
        rows,
        settings,
        activeRowId,
        activeRoiId,
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [isDraftLoaded, columns, rows, settings, activeRowId, activeRoiId]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const handleCloseOnboarding = useCallback(() => {
    setShowOnboarding(false);
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const gtColumnId = useMemo(
    () => columns.find((c) => c.isGroundTruth)?.id ?? null,
    [columns]
  );

  const activeRow = useMemo(
    () => rows.find((r) => r.id === activeRowId) ?? rows[0],
    [rows, activeRowId]
  );

  // Content-aware fingerprint so swapped/pasted/same-length images always re-trigger metrics
  const imageFingerprint = useMemo(
    () =>
      rows
        .map((r) =>
          columns
            .map((c) => {
              const img = r.cells[c.id];
              if (!img) return `${r.id}:${c.id}:empty`;
              const head = img.dataUrl.slice(0, 48);
              const tail = img.dataUrl.slice(-48);
              return `${r.id}:${c.id}:${img.fileName}:${img.width}x${img.height}:${img.dataUrl.length}:${head}:${tail}`;
            })
            .join('|')
        )
        .join(';'),
    [rows, columns]
  );

  // Async metrics & error heatmap computation (NEVER pushes onto Undo stack)
  useEffect(() => {
    let cancelled = false;

    if (!gtColumnId) {
      // Clear stale metrics & error maps if GT is turned off
      setRows((prev) => {
        let changed = false;
        const next = prev.map((row) => {
          let rowChanged = false;
          const nextCells = { ...row.cells };
          for (const key of Object.keys(nextCells)) {
            const cur = nextCells[key];
            if (cur && (cur.metrics || cur.errorMapDataUrl || cur.errorMaxValue !== undefined)) {
              rowChanged = true;
              changed = true;
              const { metrics: _m, errorMapDataUrl: _e, errorMaxValue: _em, ...rest } = cur;
              nextCells[key] = rest;
            }
          }
          return rowChanged ? { ...row, cells: nextCells } : row;
        });
        return changed ? next : prev;
      });
      return;
    }

    async function runMetrics() {
      const currentRows = stateRef.current.rows;
      const currentCols = stateRef.current.columns;
      const updates: Array<{
        rowId: string;
        colId: string;
        metrics: { psnr: number; ssim: number; mae: number };
        errorMapDataUrl: string;
        errorMaxValue: number;
      }> = [];

      for (const row of currentRows) {
        const gtCell = row.cells[gtColumnId!];
        if (!gtCell) continue;
        for (const col of currentCols) {
          if (col.id === gtColumnId) continue;
          const cell = row.cells[col.id];
          if (!cell) continue;
          const res = await computeMetricsAndErrorMap(
            cell,
            gtCell,
            settings.colormap,
            settings.errorGain,
            settings.psnrChannel
          );
          if (cancelled) return;
          updates.push({
            rowId: row.id,
            colId: col.id,
            metrics: res.metrics,
            errorMapDataUrl: res.errorMapDataUrl,
            errorMaxValue: res.errorMaxValue,
          });
        }
      }

      if (!cancelled) {
        setRows((prev) =>
          prev.map((row) => {
            const rowUpdates = updates.filter((u) => u.rowId === row.id);
            const gtCell = row.cells[gtColumnId!];
            const gtNeedsClear = Boolean(
              gtCell && (gtCell.metrics || gtCell.errorMapDataUrl || gtCell.errorMaxValue !== undefined)
            );
            if (rowUpdates.length === 0 && !gtNeedsClear) return row;

            const nextCells = { ...row.cells };
            if (gtNeedsClear && gtCell) {
              const { metrics: _m, errorMapDataUrl: _e, errorMaxValue: _em, ...rest } = gtCell;
              nextCells[gtColumnId!] = rest;
            }
            for (const u of rowUpdates) {
              const cur = nextCells[u.colId];
              if (cur) {
                nextCells[u.colId] = {
                  ...cur,
                  metrics: u.metrics,
                  errorMapDataUrl: u.errorMapDataUrl,
                  errorMaxValue: u.errorMaxValue,
                };
              }
            }
            return { ...row, cells: nextCells };
          })
        );
      }
    }

    runMetrics();
    return () => {
      cancelled = true;
    };
  }, [
    imageFingerprint,
    gtColumnId,
    settings.colormap,
    settings.errorGain,
    settings.psnrChannel,
  ]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<FigureSettings>) => {
      const keys = Object.keys(patch).sort().join(',');
      commitHistory(`settings:${keys}`);
      setSettings((prev) => ({ ...prev, ...patch }));
    },
    [commitHistory]
  );

  const handleLoadDemo = useCallback(
    async (which: 'cv' | 'microscopy') => {
      try {
        const demo = which === 'cv' ? await loadCvDemo() : await loadMicroscopyDemo();
        commitHistory();
        setColumns(demo.columns);
        setRows(demo.rows);
        setActiveRowId(demo.rows[0].id);
        setActiveRoiId(demo.rows[0].rois[0]?.id ?? null);
        if (which === 'microscopy') {
          setSettings((prev) => ({
            ...prev,
            showErrorHeatmap: true,
            errorGain: 4.5,
            psnrChannel: 'rgb',
          }));
          showToast(
            lang === 'zh'
              ? '已载入 NIH 真实荧光显微降噪示例（含误差热力图）'
              : 'Loaded real NIH Fluorescence Microscopy benchmark'
          );
        } else {
          setSettings((prev) => ({
            ...prev,
            showErrorHeatmap: false,
            psnrChannel: 'y',
          }));
          showToast(
            lang === 'zh'
              ? '已载入 Kodak-08 真实 CV 超分对比示例'
              : 'Loaded real Kodak-08 CV Super-Res benchmark'
          );
        }
      } catch (err) {
        console.error('Failed to load demo:', err);
        showToast(lang === 'zh' ? '示例图加载失败，请重试' : 'Failed to load demo image');
      }
    },
    [commitHistory, lang, showToast]
  );

  const handleLoadBlankTemplate = useCallback(() => {
    commitHistory();
    const blank = createBlankTemplate();
    setColumns(blank.columns);
    setRows(blank.rows);
    setActiveRowId(blank.rows[0].id);
    setActiveRoiId(blank.rows[0].rois[0]?.id ?? null);
    setSettings((prev) => ({ ...prev, showErrorHeatmap: false }));
    showToast(t(lang, 'blankTemplateLoaded'));
  }, [commitHistory, lang, showToast]);

  const handleClearAllConfirmed = useCallback(() => {
    commitHistory();
    const colIds = [uid('col'), uid('col'), uid('col')];
    const rowId = uid('row');
    const roiId = uid('roi');
    setColumns([
      { id: colIds[0], label: 'Input' },
      { id: colIds[1], label: 'Ours' },
      { id: colIds[2], label: 'Ground Truth', isGroundTruth: true },
    ]);
    setRows([
      {
        id: rowId,
        label: 'Sample-1',
        rois: [{ id: roiId, x: 0.35, y: 0.3, w: 0.25, h: 0.25, color: ROI_PALETTE[0] }],
        cells: { [colIds[0]]: null, [colIds[1]]: null, [colIds[2]]: null },
      },
    ]);
    setActiveRowId(rowId);
    setActiveRoiId(roiId);
    setShowClearConfirm(false);
    showToast(lang === 'zh' ? '画布已清空，拖入你的实验图即可开始' : 'Canvas cleared');
  }, [commitHistory, lang, showToast]);

  const handleAddColumn = useCallback(() => {
    commitHistory();
    const newId = uid('col');
    setColumns((prev) => [...prev, { id: newId, label: `Method ${prev.length + 1}` }]);
    setRows((prev) => prev.map((r) => ({ ...r, cells: { ...r.cells, [newId]: null } })));
  }, [commitHistory]);

  const handleRenameColumn = useCallback(
    (colId: string, label: string) => {
      commitHistory(`rename-col:${colId}`);
      setColumns((prev) => prev.map((c) => (c.id === colId ? { ...c, label } : c)));
    },
    [commitHistory]
  );

  const handleMoveColumn = useCallback(
    (colId: string, dir: -1 | 1) => {
      const curCols = stateRef.current.columns;
      const idx = curCols.findIndex((c) => c.id === colId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= curCols.length) return;
      commitHistory();
      setColumns((prev) => {
        const i = prev.findIndex((c) => c.id === colId);
        const tIdx = i + dir;
        if (i < 0 || tIdx < 0 || tIdx >= prev.length) return prev;
        const next = [...prev];
        [next[i], next[tIdx]] = [next[tIdx], next[i]];
        return next;
      });
    },
    [commitHistory]
  );

  const handleToggleGtColumn = useCallback(
    (colId: string) => {
      commitHistory();
      setColumns((prev) =>
        prev.map((c) => ({
          ...c,
          isGroundTruth: c.id === colId ? !c.isGroundTruth : false,
        }))
      );
    },
    [commitHistory]
  );

  const handleDeleteColumn = useCallback(
    (colId: string) => {
      if (stateRef.current.columns.length <= 1) return;
      commitHistory();
      setColumns((prev) => prev.filter((c) => c.id !== colId));
      setRows((prev) =>
        prev.map((r) => {
          const nextCells = { ...r.cells };
          delete nextCells[colId];
          return { ...r, cells: nextCells };
        })
      );
    },
    [commitHistory]
  );

  const handleAddRow = useCallback(() => {
    commitHistory();
    const rowId = uid('row');
    const roiId = uid('roi');
    const emptyCells: Record<string, null> = {};
    stateRef.current.columns.forEach((c) => {
      emptyCells[c.id] = null;
    });
    const curSettings = stateRef.current.settings;
    let w = 0.25;
    let h = 0.25;
    if (curSettings.lockRoiAspect) {
      const mainAspect = 4 / 3;
      const slotAspect = getInsetSlotAspect(curSettings, 1, mainAspect);
      const normRatio = Math.max(0.25, Math.min(4, slotAspect / mainAspect));
      if (normRatio >= 1) {
        w = Math.min(0.45, 0.24 * Math.sqrt(normRatio));
        h = w / normRatio;
      } else {
        h = Math.min(0.45, 0.24 / Math.sqrt(normRatio));
        w = h * normRatio;
      }
    }
    setRows((prev) => [
      ...prev,
      {
        id: rowId,
        label: `Sample-${prev.length + 1}`,
        rois: [
          {
            id: roiId,
            x: Math.max(0.05, 0.5 - w / 2),
            y: Math.max(0.05, 0.5 - h / 2),
            w,
            h,
            color: ROI_PALETTE[0],
          },
        ],
        cells: emptyCells,
      },
    ]);
    setActiveRowId(rowId);
    setActiveRoiId(roiId);
  }, [commitHistory]);

  const handleRenameRow = useCallback(
    (rowId: string, label: string) => {
      commitHistory(`rename-row:${rowId}`);
      setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, label } : r)));
    },
    [commitHistory]
  );

  const handleDeleteRow = useCallback(
    (rowId: string) => {
      const curRows = stateRef.current.rows;
      if (curRows.length <= 1) return;
      commitHistory();
      const next = curRows.filter((r) => r.id !== rowId);
      setRows(next);
      if (activeRowId === rowId && next[0]) {
        setActiveRowId(next[0].id);
        setActiveRoiId(next[0].rois[0]?.id ?? null);
      }
    },
    [activeRowId, commitHistory]
  );

  const handleUploadCellImage = useCallback(
    async (rowId: string, colId: string, file: File, fromPaste = false) => {
      try {
        const cellImg = await readImageFile(file);
        commitHistory();
        setRows((prev) =>
          prev.map((r) =>
            r.id === rowId ? { ...r, cells: { ...r.cells, [colId]: cellImg } } : r
          )
        );
        if (fromPaste) {
          showToast(t(lang, 'pastedToast'));
        }
      } catch (err) {
        console.error('Failed to read image file:', err);
        showToast(lang === 'zh' ? '图片读取失败，请确认文件格式有效' : 'Failed to load image file');
      }
    },
    [commitHistory, lang, showToast]
  );

  const handleBatchUploadRow = useCallback(
    async (rowId: string, files: FileList) => {
      try {
        const sortedFiles = Array.from(files).sort((a, b) => a.name.localeCompare(b.name));
        const loaded = await Promise.all(sortedFiles.map((f) => readImageFile(f)));
        const curCols = stateRef.current.columns;
        commitHistory();
        setRows((prev) =>
          prev.map((r) => {
            if (r.id !== rowId) return r;
            const nextCells = { ...r.cells };
            curCols.forEach((col, idx) => {
              if (loaded[idx]) nextCells[col.id] = loaded[idx];
            });
            return { ...r, cells: nextCells };
          })
        );
        showToast(
          lang === 'zh'
            ? `已导入 ${Math.min(loaded.length, curCols.length)} 张对比图`
            : `Imported ${Math.min(loaded.length, curCols.length)} images`
        );
      } catch (err) {
        console.error('Batch upload failed:', err);
        showToast(lang === 'zh' ? '部分图片读取失败' : 'Failed to read some images');
      }
    },
    [commitHistory, lang, showToast]
  );

  const handleSwapCells = useCallback(
    (rowId: string, colIdA: string, colIdB: string) => {
      if (colIdA === colIdB) return;
      commitHistory();
      setRows((prev) =>
        prev.map((r) => {
          if (r.id !== rowId) return r;
          const imgA = r.cells[colIdA] ?? null;
          const imgB = r.cells[colIdB] ?? null;
          return {
            ...r,
            cells: {
              ...r.cells,
              [colIdA]: imgB,
              [colIdB]: imgA,
            },
          };
        })
      );
      showToast(t(lang, 'swappedToast'));
    },
    [commitHistory, lang, showToast]
  );

  const handleUpdateCellCustomMetrics = useCallback(
    (rowId: string, colId: string, customMetricsText: string | undefined) => {
      commitHistory();
      setRows((prev) =>
        prev.map((r) => {
          if (r.id !== rowId) return r;
          const cur = r.cells[colId];
          if (!cur) return r;
          const trimmed = customMetricsText?.trim();
          return {
            ...r,
            cells: {
              ...r.cells,
              [colId]: {
                ...cur,
                customMetricsText: trimmed ? trimmed : undefined,
              },
            },
          };
        })
      );
    },
    [commitHistory]
  );

  const handleAddRoi = useCallback(
    (rowId: string) => {
      const targetRow = stateRef.current.rows.find((r) => r.id === rowId);
      if (!targetRow || targetRow.rois.length >= 2) return;
      commitHistory();
      const newRoiId = uid('roi');
      const curSettings = stateRef.current.settings;
      const nextCount = targetRow.rois.length + 1;
      const mainAspect = getRowMainAspect(targetRow, stateRef.current.columns);

      let w = 0.24;
      let h = 0.24;
      if (curSettings.lockRoiAspect) {
        const slotAspect = getInsetSlotAspect(curSettings, nextCount, mainAspect);
        const normRatio = Math.max(0.25, Math.min(4, slotAspect / mainAspect));
        if (normRatio >= 1) {
          w = Math.min(0.42, 0.22 * Math.sqrt(normRatio));
          h = w / normRatio;
        } else {
          h = Math.min(0.42, 0.22 / Math.sqrt(normRatio));
          w = h * normRatio;
        }
      }

      const nextColor = ROI_PALETTE[targetRow.rois.length % ROI_PALETTE.length];
      const offsetX = targetRow.rois.length === 0 ? 0.2 : Math.min(1 - w - 0.04, 0.54);
      const offsetY = Math.min(1 - h - 0.04, 0.26);

      setRows((prev) =>
        prev.map((r) => {
          if (r.id !== rowId || r.rois.length >= 2) return r;
          return {
            ...r,
            rois: [
              ...r.rois,
              {
                id: newRoiId,
                x: Math.max(0.04, offsetX),
                y: Math.max(0.04, offsetY),
                w,
                h,
                color: nextColor,
              },
            ],
          };
        })
      );
      setActiveRoiId(newRoiId);
    },
    [commitHistory]
  );

  const handleBeforeRoiDrag = useCallback(() => {
    commitHistory();
  }, [commitHistory]);

  const handleUpdateRoi = useCallback(
    (rowId: string, roiId: string, patch: Partial<RoiBox>, historyGroupKey?: string) => {
      if (historyGroupKey !== undefined) {
        commitHistory(historyGroupKey || undefined);
      } else {
        hasUserEditedRef.current = true;
      }
      setRows((prev) =>
        prev.map((r) => {
          if (r.id !== rowId) return r;
          return {
            ...r,
            rois: r.rois.map((roi) => (roi.id === roiId ? { ...roi, ...patch } : roi)),
          };
        })
      );
    },
    [commitHistory]
  );

  const handleDeleteRoi = useCallback(
    (rowId: string, roiId: string) => {
      commitHistory();
      const targetRow = stateRef.current.rows.find((r) => r.id === rowId);
      const remaining = targetRow ? targetRow.rois.filter((roi) => roi.id !== roiId) : [];
      setRows((prev) =>
        prev.map((r) =>
          r.id === rowId ? { ...r, rois: r.rois.filter((roi) => roi.id !== roiId) } : r
        )
      );
      setActiveRoiId((cur) => (cur === roiId ? (remaining[0]?.id ?? null) : cur));
    },
    [commitHistory]
  );

  const handleLoadJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as ProjectData;
        if (parsed.columns && parsed.rows && parsed.settings) {
          commitHistory();
          setColumns(parsed.columns);
          setRows(parsed.rows);
          setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
          if (parsed.rows[0]) {
            setActiveRowId(parsed.rows[0].id);
            setActiveRoiId(parsed.rows[0].rois[0]?.id ?? null);
          }
          showToast(lang === 'zh' ? '工程文件已恢复' : 'Project JSON loaded');
        }
      } catch (err) {
        console.error('Failed to load project JSON:', err);
        showToast(lang === 'zh' ? '无效的 .zoomgrid.json 工程文件' : 'Invalid .zoomgrid.json project file');
      }
    },
    [commitHistory, lang, showToast]
  );

  const runExport = async (fmt: 'pdf' | 'svg' | 'png') => {
    setExportingFormat(fmt);
    try {
      if (fmt === 'pdf') await exportVectorPdf(columns, rows, settings);
      else if (fmt === 'svg') await exportVectorSvg(columns, rows, settings);
      else await exportHighDpiPng(columns, rows, settings);
      showToast(
        lang === 'zh'
          ? `已本地导出 ${fmt.toUpperCase()} 文件`
          : `Exported ${fmt.toUpperCase()} locally`
      );
    } catch (err) {
      console.error(`Export ${fmt} failed:`, err);
      alert(`Export failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setExportingFormat(null);
    }
  };

  const currentLayout = useMemo(
    () => computeFigureLayout(columns, rows, settings),
    [columns, rows, settings]
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#f4f5f7] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <TopBar
        lang={lang}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onToggleLang={() => setLang((l) => (l === 'zh' ? 'en' : 'zh'))}
        onOpenGuide={() => setShowOnboarding(true)}
        onLoadDemo={handleLoadDemo}
        onLoadBlankTemplate={handleLoadBlankTemplate}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClearAll={() => setShowClearConfirm(true)}
        onSaveJson={() => {
          exportProjectJson(columns, rows, settings);
          showToast(lang === 'zh' ? '已保存 Rebuttal 工程 JSON' : 'Saved .zoomgrid.json');
        }}
        onLoadJson={handleLoadJson}
        onExportPdf={() => runExport('pdf')}
        onExportSvg={() => runExport('svg')}
        onExportPng={() => runExport('png')}
        onOpenLatex={() => setShowLatexModal(true)}
        exportingFormat={exportingFormat}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <FigureCanvas
          lang={lang}
          columns={columns}
          rows={rows}
          settings={settings}
          activeRowId={activeRowId}
          activeRoiId={activeRoiId}
          inspectorOpen={inspectorOpen}
          onToggleInspector={() => setInspectorOpen((o) => !o)}
          onSelectRow={setActiveRowId}
          onSelectRoi={setActiveRoiId}
          onAddColumn={handleAddColumn}
          onRenameColumn={handleRenameColumn}
          onToggleGtColumn={handleToggleGtColumn}
          onAddRow={handleAddRow}
          onRenameRow={handleRenameRow}
          onDeleteRow={handleDeleteRow}
          onAddRoi={handleAddRoi}
          onBeforeRoiDrag={handleBeforeRoiDrag}
          onUpdateRoi={handleUpdateRoi}
          onDeleteRoi={handleDeleteRoi}
          onUploadCellImage={(rowId, colId, file) => handleUploadCellImage(rowId, colId, file, false)}
          onPasteCellImage={(rowId, colId, file) => handleUploadCellImage(rowId, colId, file, true)}
          onSwapCells={handleSwapCells}
          onUpdateCellCustomMetrics={handleUpdateCellCustomMetrics}
          onBatchUploadRow={handleBatchUploadRow}
          onUpdateSettings={handleUpdateSettings}
        />

        {inspectorOpen && (
          <RightInspector
            lang={lang}
            columns={columns}
            rows={rows}
            activeRow={activeRow}
            activeRoiId={activeRoiId}
            settings={settings}
            hasGtColumn={Boolean(gtColumnId)}
            onSelectRow={setActiveRowId}
            onRenameRow={handleRenameRow}
            onDeleteRow={handleDeleteRow}
            onSelectRoi={setActiveRoiId}
            onAddRoi={handleAddRoi}
            onUpdateRoi={(rowId, roiId, patch) =>
              handleUpdateRoi(rowId, roiId, patch, `roi-insp:${roiId}`)
            }
            onDeleteRoi={handleDeleteRoi}
            onMoveColumn={handleMoveColumn}
            onDeleteColumn={handleDeleteColumn}
            onUpdateSettings={handleUpdateSettings}
          />
        )}
      </div>

      {showOnboarding && (
        <OnboardingGuide
          lang={lang}
          onClose={handleCloseOnboarding}
          onStartBlank={() => {
            handleCloseOnboarding();
            handleLoadBlankTemplate();
          }}
        />
      )}

      {showClearConfirm && (
        <ConfirmModal
          title={t(lang, 'clearConfirmTitle')}
          description={t(lang, 'clearConfirmDesc')}
          confirmLabel={t(lang, 'clearConfirmBtn')}
          cancelLabel={t(lang, 'cancel')}
          destructive
          onConfirm={handleClearAllConfirmed}
          onCancel={() => setShowClearConfirm(false)}
        />
      )}

      {showLatexModal && (
        <LatexModal
          lang={lang}
          snippet={generateLatexSnippet(columns, settings)}
          widthMm={currentLayout.totalWidthMm}
          heightMm={currentLayout.totalHeightMm}
          onClose={() => setShowLatexModal(false)}
        />
      )}

      <Toast message={toastMsg} />
    </div>
  );
};

export default App;
