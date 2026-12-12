import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { createCvDemo, createDepthDemo } from './utils/demoGenerator';
import { computeMetricsAndErrorMap, readImageFile } from './utils/imageMetrics';
import {
  exportHighDpiPng,
  exportProjectJson,
  exportVectorPdf,
  exportVectorSvg,
  generateLatexSnippet,
} from './utils/exporters';
import { computeFigureLayout } from './utils/layoutEngine';
import { TopBar } from './components/TopBar';
import { FigureCanvas } from './components/FigureCanvas';
import { RightInspector } from './components/RightInspector';
import { LatexModal } from './components/LatexModal';
import { OnboardingGuide } from './components/OnboardingGuide';
import { Toast } from './components/ui/Primitives';

const ONBOARDING_STORAGE_KEY = 'zoomgrid_seen_onboarding_v1';
const THEME_STORAGE_KEY = 'zoomgrid_theme_v1';

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

export const App: React.FC = () => {
  const initialDemo = useMemo(() => createCvDemo(), []);
  const [lang, setLang] = useState<Lang>('zh');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [columns, setColumns] = useState<MethodColumn[]>(initialDemo.columns);
  const [rows, setRows] = useState<SampleRow[]>(initialDemo.rows);
  const [activeRowId, setActiveRowId] = useState<string>(initialDemo.rows[0].id);
  const [activeRoiId, setActiveRoiId] = useState<string | null>(
    initialDemo.rows[0].rois[0]?.id ?? null
  );
  const [settings, setSettings] = useState<FigureSettings>(DEFAULT_SETTINGS);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [exportingFormat, setExportingFormat] = useState<string | null>(null);
  const [showLatexModal, setShowLatexModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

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

  const imageFingerprint = useMemo(
    () =>
      rows
        .map((r) =>
          columns
            .map(
              (c) =>
                `${r.id}:${c.id}:${r.cells[c.id]?.fileName ?? ''}:${r.cells[c.id]?.dataUrl.length ?? 0}`
            )
            .join('|')
        )
        .join(';'),
    [rows, columns]
  );

  useEffect(() => {
    let cancelled = false;
    if (!gtColumnId) return;

    async function runMetrics() {
      const updates: Array<{
        rowId: string;
        colId: string;
        metrics: { psnr: number; ssim: number; mae: number };
        errorMapDataUrl: string;
      }> = [];

      for (const row of rows) {
        const gtCell = row.cells[gtColumnId!];
        if (!gtCell) continue;
        for (const col of columns) {
          if (col.id === gtColumnId) continue;
          const cell = row.cells[col.id];
          if (!cell) continue;
          const res = await computeMetricsAndErrorMap(
            cell,
            gtCell,
            settings.colormap,
            settings.errorGain
          );
          if (cancelled) return;
          updates.push({
            rowId: row.id,
            colId: col.id,
            metrics: res.metrics,
            errorMapDataUrl: res.errorMapDataUrl,
          });
        }
      }

      if (!cancelled && updates.length > 0) {
        setRows((prev) =>
          prev.map((row) => {
            const rowUpdates = updates.filter((u) => u.rowId === row.id);
            if (rowUpdates.length === 0) return row;
            const nextCells = { ...row.cells };
            for (const u of rowUpdates) {
              const cur = nextCells[u.colId];
              if (cur) {
                nextCells[u.colId] = {
                  ...cur,
                  metrics: u.metrics,
                  errorMapDataUrl: u.errorMapDataUrl,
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
  }, [imageFingerprint, gtColumnId, settings.colormap, settings.errorGain]);

  const handleUpdateSettings = useCallback((patch: Partial<FigureSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleLoadDemo = useCallback(
    (which: 'cv' | 'depth') => {
      const demo = which === 'cv' ? createCvDemo() : createDepthDemo();
      setColumns(demo.columns);
      setRows(demo.rows);
      setActiveRowId(demo.rows[0].id);
      setActiveRoiId(demo.rows[0].rois[0]?.id ?? null);
      if (which === 'depth') {
        setSettings((prev) => ({ ...prev, showErrorHeatmap: true, errorGain: 4.5 }));
        showToast(lang === 'zh' ? '已载入 RGB-D 深度补全基准示例' : 'Loaded RGB-D Depth benchmark');
      } else {
        setSettings((prev) => ({ ...prev, showErrorHeatmap: false }));
        showToast(lang === 'zh' ? '已载入 CV 超分对比基准示例' : 'Loaded CV Super-Res benchmark');
      }
    },
    [lang, showToast]
  );

  const handleClearAll = useCallback(() => {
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
    showToast(lang === 'zh' ? '画布已清空，拖入你的实验图即可开始' : 'Canvas cleared');
  }, [lang, showToast]);

  const handleAddColumn = useCallback(() => {
    const newId = uid('col');
    setColumns((prev) => [...prev, { id: newId, label: `Method ${prev.length + 1}` }]);
    setRows((prev) => prev.map((r) => ({ ...r, cells: { ...r.cells, [newId]: null } })));
  }, []);

  const handleRenameColumn = useCallback((colId: string, label: string) => {
    setColumns((prev) => prev.map((c) => (c.id === colId ? { ...c, label } : c)));
  }, []);

  const handleMoveColumn = useCallback((colId: string, dir: -1 | 1) => {
    setColumns((prev) => {
      const idx = prev.findIndex((c) => c.id === colId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }, []);

  const handleToggleGtColumn = useCallback((colId: string) => {
    setColumns((prev) =>
      prev.map((c) => ({
        ...c,
        isGroundTruth: c.id === colId ? !c.isGroundTruth : false,
      }))
    );
  }, []);

  const handleDeleteColumn = useCallback((colId: string) => {
    setColumns((prev) => (prev.length <= 1 ? prev : prev.filter((c) => c.id !== colId)));
    setRows((prev) =>
      prev.map((r) => {
        const nextCells = { ...r.cells };
        delete nextCells[colId];
        return { ...r, cells: nextCells };
      })
    );
  }, []);

  const handleAddRow = useCallback(() => {
    const rowId = uid('row');
    const roiId = uid('roi');
    const emptyCells: Record<string, null> = {};
    columns.forEach((c) => {
      emptyCells[c.id] = null;
    });
    setRows((prev) => [
      ...prev,
      {
        id: rowId,
        label: `Sample-${prev.length + 1}`,
        rois: [{ id: roiId, x: 0.35, y: 0.3, w: 0.25, h: 0.25, color: ROI_PALETTE[0] }],
        cells: emptyCells,
      },
    ]);
    setActiveRowId(rowId);
    setActiveRoiId(roiId);
  }, [columns]);

  const handleDeleteRow = useCallback(
    (rowId: string) => {
      setRows((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((r) => r.id !== rowId);
        if (activeRowId === rowId) {
          setActiveRowId(next[0].id);
          setActiveRoiId(next[0].rois[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeRowId]
  );

  const handleUploadCellImage = useCallback(async (rowId: string, colId: string, file: File) => {
    const cellImg = await readImageFile(file);
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId ? { ...r, cells: { ...r.cells, [colId]: cellImg } } : r
      )
    );
  }, []);

  const handleBatchUploadRow = useCallback(
    async (rowId: string, files: FileList) => {
      const sortedFiles = Array.from(files).sort((a, b) => a.name.localeCompare(b.name));
      const loaded = await Promise.all(sortedFiles.map((f) => readImageFile(f)));
      setRows((prev) =>
        prev.map((r) => {
          if (r.id !== rowId) return r;
          const nextCells = { ...r.cells };
          columns.forEach((col, idx) => {
            if (loaded[idx]) nextCells[col.id] = loaded[idx];
          });
          return { ...r, cells: nextCells };
        })
      );
      showToast(
        lang === 'zh'
          ? `已导入 ${Math.min(loaded.length, columns.length)} 张对比图`
          : `Imported ${Math.min(loaded.length, columns.length)} images`
      );
    },
    [columns, lang, showToast]
  );

  const handleAddRoi = useCallback((rowId: string) => {
    const newRoiId = uid('roi');
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId || r.rois.length >= 2) return r;
        const nextColor = ROI_PALETTE[r.rois.length % ROI_PALETTE.length];
        const offset = r.rois.length === 0 ? 0.22 : 0.56;
        return {
          ...r,
          rois: [
            ...r.rois,
            { id: newRoiId, x: offset, y: 0.25, w: 0.24, h: 0.26, color: nextColor },
          ],
        };
      })
    );
    setActiveRoiId(newRoiId);
  }, []);

  const handleUpdateRoi = useCallback(
    (rowId: string, roiId: string, patch: Partial<RoiBox>) => {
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
    []
  );

  const handleDeleteRoi = useCallback((rowId: string, roiId: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId ? { ...r, rois: r.rois.filter((roi) => roi.id !== roiId) } : r
      )
    );
  }, []);

  const handleLoadJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as ProjectData;
        if (parsed.columns && parsed.rows && parsed.settings) {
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
        alert('Invalid .zoomgrid.json project file.');
      }
    },
    [lang, showToast]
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
        onClearAll={handleClearAll}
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
          onDeleteRow={handleDeleteRow}
          onAddRoi={handleAddRoi}
          onUpdateRoi={handleUpdateRoi}
          onUploadCellImage={handleUploadCellImage}
          onBatchUploadRow={handleBatchUploadRow}
          onUpdateSettings={handleUpdateSettings}
        />

        {inspectorOpen && (
          <RightInspector
            lang={lang}
            columns={columns}
            activeRow={activeRow}
            activeRoiId={activeRoiId}
            settings={settings}
            hasGtColumn={Boolean(gtColumnId)}
            onSelectRoi={setActiveRoiId}
            onAddRoi={handleAddRoi}
            onUpdateRoi={handleUpdateRoi}
            onDeleteRoi={handleDeleteRoi}
            onMoveColumn={handleMoveColumn}
            onDeleteColumn={handleDeleteColumn}
            onUpdateSettings={handleUpdateSettings}
          />
        )}
      </div>

      {showOnboarding && <OnboardingGuide lang={lang} onClose={handleCloseOnboarding} />}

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
