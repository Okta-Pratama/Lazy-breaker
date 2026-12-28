import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  Excalidraw,
  MainMenu,
  restoreElements,
  WelcomeScreen,
} from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import './editor-chrome.css';
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
} from '@excalidraw/excalidraw/types';
import {
  alignSelection,
  buildTemplate,
  combineShapes,
  createPath,
  isVector,
  pathData,
  readShapes,
  setPath,
  shapePath,
  cleanScene,
  createDesignComponent,
  createDesignFrame,
  createDesignIcon,
  createFormula,
  createTable,
  DEFAULT_PROJECT_COLORS,
  deleteLayer,
  distributeSelection,
  findLayer,
  formulaOfSelection,
  frameAt,
  frameForDesign,
  hideLayer,
  inspect,
  componentRoots,
  copyOf,
  inspectPrototype,
  isArranged,
  isPreload,
  isTemplateId,
  lockLayer,
  moveLayer,
  moveSelection,
  newId,
  readLayers,
  readLayout,
  makeMain,
  matchMain,
  readComponent,
  releaseCopies,
  readPrototype,
  readTable,
  renameLayer,
  replaceFormula,
  resizeSelection,
  resizeTable,
  rotateSelection,
  selectedLayerIds,
  setLayout,
  setLink,
  setStart,
  settleLayouts,
  styleSelection,
  syncEffects,
  usesLayouts,
  syncCopies,
  usesCopies,
  tableIdOfSelection,
  undoBase,
  packDesign,
  placeDesign,
  SAVED_MAX_BYTES,
  savedDesignSchema,
  type DesignLabels,
  type EditStamp,
  type ElementSkeleton,
  type Inspection,
  type Layer,
  type LayoutReading,
  type ComponentReading,
  type PathLoop,
  type PrototypeReading,
  type Scene,
  type SceneFile,
  type SceneElement,
  type SceneInput,
  type ShapeReading,
  type TableOptions,
} from '@lazy-breaker/core';
import { Button, cn, Menu, MenuContent, MenuItem, MenuTrigger } from '@lazy-breaker/ui';
import {
  ArrowLeft,
  Component,
  Download,
  Layers,
  Link2,
  Pencil,
  PenTool,
  Play,
  Plus,
  Sigma,
  SlidersHorizontal,
  Table2,
  TableProperties,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { useUiStore } from '@/app/stores/ui-store';
import { usePlatform } from '@/app/use-platform';
import { booksHome, useTeamContext } from '@/features/spaces';
import { useMediaQuery } from '@/shared/use-media-query';
import { TITLE_MAX } from '../lib/actions';
import '../lib/excalidraw-assets';
import { DESIGN_MIME, readDesignItem, type DesignItem } from '../lib/design-items';
import { buildExport, type ExportFormat } from '../lib/export';
import { renderPng, renderSvg } from '../lib/render';
import { fitTextToFont, loadTextFont } from '../lib/fit-text-to-font';
import type { FormulaImage } from '../lib/formula-engine';
import { useLinkedCards, type WhiteboardRow } from '../lib/hooks';
import { boardElements, isBusy, loadEffects } from '../lib/effect-loader';
import { designIcons, iconStrokes } from '../lib/icons';
import { layerName } from '../lib/layer-view';
import { refitTexts } from '../lib/measure-text';
import { newItemPatch, readNewItemStyle, type NewItemStyle } from '../lib/new-item-style';
import { sceneSignature } from '../lib/scene-signature';
import { useIsDark } from '@/shared/use-is-dark';
import { useEditingSession } from '../lib/use-editing-session';
import { useWhiteboardSession, type SceneHandle } from '../lib/use-whiteboard-session';
import { DesignPanel, type DesignTab } from './DesignPanel';
import { ExportSheet } from './ExportSheet';
import { FormulaSheet, type FormulaSheetMode } from './FormulaSheet';
import { LayersPanel, type LayerEdits } from './LayersPanel';
import { PathEdit, PenDraw } from './PenOverlay';
import { PrototypeLinks } from './PrototypeLinks';
import { PrototypePlayer } from './PrototypePlayer';
import { SaveIndicator } from './SaveIndicator';
import type { BoardAids, StyleEdits } from './StylePanel';
import { TableSheet, type TableSheetMode } from './TableSheet';
import { useTemplateLabels } from '../lib/use-template-labels';

/** Kerangka core sudah berbentuk `ExcalidrawElementSkeleton` (id dibuat core, tidak diganti). */
const toElements = (skeletons: ElementSkeleton[]) =>
  convertToExcalidrawElements(skeletons, { regenerateIds: false });

/** Id elemen baru (uuid v7 dari core; Excalidraw menerima string apa pun). */
const elementId = () => newId(Date.now());

/** Elemen Excalidraw adalah objek JSON biasa; core hanya membaca kolom umumnya. */
const asSceneElements = (elements: readonly ExcalidrawElement[]) =>
  elements as unknown as SceneElement[];

const editStamp = (): EditStamp => ({
  nonce: Math.floor(Math.random() * 2 ** 31),
  now: Date.now(),
});

/** Bagian kanvas yang terlihat, dalam koordinat kanvas. */
const viewOf = (state: AppState) => ({
  x: -state.scrollX,
  y: -state.scrollY,
  width: state.width / state.zoom.value,
  height: state.height / state.zoom.value,
});

/** Bingkai tujuan benda baru: tempat dilepasnya, yang dipilih, atau yang paling terlihat. */
const designTarget = (excalidraw: ExcalidrawImperativeAPI, at?: { x: number; y: number }) => {
  const state = excalidraw.getAppState();
  const scene = asSceneElements(excalidraw.getSceneElementsIncludingDeleted());
  const view = viewOf(state);
  const selected = Object.keys(state.selectedElementIds).filter(
    (id) => state.selectedElementIds[id],
  );
  const frame = at ? frameAt(scene, at) : frameForDesign(scene, selected, view);
  return { frame, view, ...(at ? { at } : {}) };
};

const putDesign = (
  excalidraw: ExcalidrawImperativeAPI,
  added: readonly ExcalidrawElement[],
  frame: SceneElement | null,
) => {
  const all = excalidraw.getSceneElementsIncludingDeleted();
  // Isi bingkai diletakkan sebelum bingkainya, seperti yang dilakukan Excalidraw sendiri.
  const index = frame ? all.findIndex((e) => e.id === frame.id) : all.length;
  // Memilih bingkai sudah berarti memilih isinya.
  const frames = added.filter((e) => e.type === 'frame');
  const chosen = frames.length > 0 ? frames : added;
  const group = chosen[0]?.groupIds.at(-1);
  excalidraw.updateScene({
    elements: [...all.slice(0, index), ...added, ...all.slice(index)],
    appState: {
      selectedElementIds: Object.fromEntries(chosen.map((e) => [e.id, true])),
      selectedGroupIds: group ? { [group]: true } : {},
    },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};

/** Bagian kanvas yang tertutup lembar Lapisan atau Gaya di HP. */
const SHEET_SHARE = 0.54;
const NOTHING_SELECTED = { selectedElementIds: {}, selectedGroupIds: {}, editingGroupId: null };

/** Yang ditampilkan panel Lapisan dan Gaya. */
interface PanelView {
  layers: Layer[];
  selected: string[];
  inspection: Inspection | null;
  layout: LayoutReading | null;
  arranged: boolean;
  component: ComponentReading | null | undefined;
  components: ReturnType<typeof componentRoots>;
  shapes: (ShapeReading & { vector: boolean }) | null;
  newItem: NewItemStyle;
  board: BoardAids;
  prototype: PrototypeReading;
}

const hasLink = (e: SceneElement) =>
  Boolean((e.customData as { lbLinks?: unknown } | null)?.lbLinks);
/** Naik setiap kali ada elemen yang berubah, ditambah, atau dihapus. */
const boardVersion = (elements: SceneElement[]) =>
  elements.reduce((sum, e) => sum + e.version, elements.length);

const readPanelView = (excalidraw: ExcalidrawImperativeAPI): PanelView => {
  const elements = asSceneElements(excalidraw.getSceneElements());
  const state = excalidraw.getAppState();
  const layers = readLayers(elements);
  const ids = Object.keys(state.selectedElementIds).filter((id) => state.selectedElementIds[id]);
  const selected = selectedLayerIds(layers, new Set(ids));
  const shapes = readShapes(elements, selected);
  return {
    layers,
    selected,
    inspection: inspect(elements, selected),
    layout: readLayout(elements, selected),
    arranged: isArranged(elements, selected),
    component: readComponent(elements, selected),
    components: componentRoots(elements),
    shapes: shapes && {
      ...shapes,
      vector: elements.some((e) => e.id === shapes.path && isVector(e)),
    },
    newItem: readNewItemStyle(state),
    board: { grid: state.gridModeEnabled, guides: state.objectsSnapModeEnabled },
    prototype: inspectPrototype(elements, selected),
  };
};

export function WhiteboardEditor({ row }: { row: WhiteboardRow }) {
  const { t, i18n } = useTranslation();
  const dark = useIsDark();
  const narrow = useMediaQuery('(max-width: 359px)');
  const [params] = useSearchParams();
  /** Dibuka dari kartu: langsung ke bingkai itu, bukan ke seluruh papan. */
  const focusFrame = params.get('frame');
  const repo = useRepository('whiteboards');
  const templateLabels = useTemplateLabels();
  const api = useRef<ExcalidrawImperativeAPI | null>(null);
  const [title, setTitle] = useState(row.title);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [tableMode, setTableMode] = useState<TableSheetMode | null>(null);
  const [selectedFormula, setSelectedFormula] = useState<{ id: string; latex: string } | null>(
    null,
  );
  const [formulaMode, setFormulaMode] = useState<FormulaSheetMode | null>(null);
  const [layering, setLayering] = useState(false);
  const [view, setView] = useState<PanelView | null>(null);
  const viewTimer = useRef<number | undefined>(undefined);
  /** Warna proyek yang tersimpan; disalin ke state hanya untuk ditampilkan. */
  const savedColors = useRef<string[] | undefined>(undefined);
  const [colors, setColors] = useState<string[] | undefined>(undefined);
  /** Isi papan sebelum geseran yang belum dicatat untuk urungkan; `null` = tidak ada. */
  const beforeDrag = useRef<SceneElement[] | null>(null);
  /** Susunan terakhir yang rapi, disalin: Excalidraw mengubah elemennya langsung saat ditarik. */
  const settled = useRef<{ version: number; elements: SceneElement[] } | null>(null);
  /** Gambar efek yang sudah dimuat Excalidraw, dan perubahan yang menunggu pemuatannya. */
  const readyEffects = useRef(new Set<string>());
  const loadingEffects = useRef(false);
  const waitingEdits = useRef<{ live: boolean; run: () => void }[]>([]);
  /** Nama bingkai digambar Excalidraw sebagai teks HTML, jadi tidak ikut tembus pandang. */
  const [hiddenFrames, setHiddenFrames] = useState('');
  /** Cukup lebar untuk panel di samping kanvas; selain itu panelnya jadi lembar. */
  const docked = useMediaQuery('(min-width: 1024px)');
  /** Dua panel sekaligus masih menyisakan kanvas yang cukup untuk tata letak laptop Excalidraw. */
  const roomy = useMediaQuery('(min-width: 1280px)');
  const [tab, setTab] = useState<DesignTab | null>(docked ? 'style' : null);
  const platform = usePlatform();
  const guides = useUiStore((s) => s.boardGuides);
  const rememberGuides = useUiStore((s) => s.setBoardGuides);
  const [exporting, setExporting] = useState(false);
  /** Papan punya sambungan, jadi tombol cobanya tampil juga untuk yang hanya bisa melihat. */
  const [linked, setLinked] = useState(false);
  const [playing, setPlaying] = useState<Scene | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  /** Alat Pena sedang dipakai: menggambar, atau mengubah titik satu bentuk. */
  const [pen, setPen] = useState<'draw' | { id: string; loops: PathLoop[] } | null>(null);
  const latest = useRef<SceneInput | null>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const lastTap = useRef<{ at: number; x: number; y: number } | null>(null);

  // Objek stabil; fungsi di dalamnya membaca API Excalidraw saat dipanggil, bukan saat render.
  const handle = useMemo<SceneHandle>(
    () => ({
      scene: () => latest.current,
      replace(scene, options) {
        const excalidraw = api.current;
        if (!excalidraw) return;
        // Gambar dulu, supaya elemen gambar langsung tampil (bukan kotak kosong).
        const images = Object.values(scene.files).filter((f) => f.dataURL);
        if (images.length > 0) {
          excalidraw.addFiles(images as unknown as Parameters<typeof excalidraw.addFiles>[0]);
        }
        beforeDrag.current = null;
        savedColors.current = scene.appState.lbColors;
        setColors(scene.appState.lbColors ?? DEFAULT_PROJECT_COLORS);
        excalidraw.updateScene({
          elements: scene.elements as unknown as ExcalidrawElement[],
          captureUpdate: CaptureUpdateAction.NEVER,
        });
        if (options?.keepUndo) return;
        // Riwayat undo lama tidak berlaku untuk isi yang diganti dari server.
        // Tipe `history.clear` dari Excalidraw terbaca sebagai any oleh ESLint (tsc membacanya
        // benar); asersi ini memberi tipe eksplisit.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
        (excalidraw.history as { clear: () => void }).clear();
      },
      signature() {
        const elements = api.current?.getSceneElements();
        return elements
          ? sceneSignature({
              elements: asSceneElements(elements),
              appState: { lbColors: savedColors.current },
            })
          : null;
      },
    }),
    [],
  );
  // Pembaca di ruang tim: kanvas mode lihat, tidak ada yang disimpan (penjaga sebenarnya RLS).
  const team = useTeamContext(row.space_id);
  const readOnly = Boolean(team?.readOnly);
  const editing = useEditingSession(row);
  const session = useWhiteboardSession(row, handle, editing.edit);
  const linkedCards = useLinkedCards(row);
  const canInsert = session.load.kind === 'ready' && !readOnly;

  const initialData = useMemo<ExcalidrawInitialDataState | null>(() => {
    if (session.load.kind !== 'ready') return null;
    const { initial, fresh } = session.load;
    const template = row.template;
    const elements =
      fresh && isTemplateId(template) && template !== 'blank'
        ? toElements(buildTemplate(template, templateLabels(template), elementId))
        : (initial.elements as unknown as ExcalidrawElement[]);
    return {
      elements,
      appState: {
        ...initial.appState,
        objectsSnapModeEnabled: guides && !initial.appState.gridModeEnabled,
      } as ExcalidrawInitialDataState['appState'],
      files: initial.files as unknown as BinaryFiles,
      scrollToContent: true,
    };
    // Data awal hanya dipakai saat Excalidraw dipasang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.load.kind]);

  const initialColors =
    session.load.kind === 'ready' ? session.load.initial.appState.lbColors : undefined;

  /** Dipanggil setiap kanvas berubah (juga selama menggeser), jadi dibaca paling sering tiap 80 ms. */
  const refreshView = () => {
    if (viewTimer.current !== undefined) return;
    viewTimer.current = window.setTimeout(() => {
      viewTimer.current = undefined;
      if (!api.current) return;
      const next = readPanelView(api.current);
      setView((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    }, 80);
  };
  useEffect(
    () => () => {
      window.clearTimeout(viewTimer.current);
      viewTimer.current = undefined;
    },
    [],
  );

  const toggleLayers = () => {
    if (!layering && api.current) setView(readPanelView(api.current));
    if (!layering && !roomy) setTab(null);
    setLayering(!layering);
  };
  const openTab = (next: DesignTab | null) => {
    if (next && api.current) setView(readPanelView(api.current));
    if (next && !roomy) setLayering(false);
    setTab(next);
    if (!next || next === 'components' || docked || !api.current) return;
    // Lembarnya menutup separuh bawah kanvas; yang diatur harus tetap terlihat.
    const ids = api.current.getAppState().selectedElementIds;
    reveal(api.current.getSceneElements().filter((e) => ids[e.id]));
  };

  /** Kisi dan garis bantu sama-sama menarik benda ke tempatnya, jadi hanya satu yang menyala. */
  const setAids = (patch: Partial<BoardAids>) => {
    const excalidraw = api.current;
    if (!excalidraw) return;
    if (patch.guides !== undefined) rememberGuides(patch.guides);
    const wanted = patch.guides ?? guides;
    const grid = patch.grid ?? (patch.guides ? false : excalidraw.getAppState().gridModeEnabled);
    excalidraw.updateScene({
      appState: { gridModeEnabled: grid, objectsSnapModeEnabled: wanted && !grid },
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  };

  const onChange = (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => {
    const frames = asSceneElements(elements)
      .filter((e) => e.type === 'frame' && e.opacity === 0 && !e.isDeleted)
      .map((e) => e.id)
      .join(' ');
    if (frames !== hiddenFrames) setHiddenFrames(frames);
    setLinked(asSceneElements(elements).some((e) => !e.isDeleted && hasLink(e)));
    if (readOnly) return;
    settleEffects(appState);
    if (pen && pen !== 'draw') {
      // Diurungkan atau diubah dari perangkat lain: titik yang tampil ikut.
      const shape = asSceneElements(elements).find((e) => e.id === pen.id && !e.isDeleted);
      const loops = shape && shapePath(shape);
      if (!loops) setPen(null);
      else if (pathData(loops) !== pathData(pen.loops)) setPen({ id: pen.id, loops });
    }
    if (layering || tab) refreshView();
    // Tombol palet di HP: panel bawaannya diganti lembar Gaya.
    if (appState.openMenu === 'shape')
      window.setTimeout(() => {
        api.current?.updateScene({
          appState: { openMenu: null },
          captureUpdate: CaptureUpdateAction.NEVER,
        });
        openTab('style');
      });
    const scene = {
      elements: asSceneElements(elements).filter((e) => !isPreload(e)),
      appState: { ...appState, lbColors: savedColors.current } as Record<string, unknown>,
      files: files as unknown as Scene['files'],
    };
    latest.current = scene;
    session.onSceneChange(scene);
    const selected = scene.elements.filter((e) => appState.selectedElementIds[e.id]);
    const table = tableIdOfSelection(selected, scene.elements);
    if (table !== selectedTable) setSelectedTable(table);
    const formula = formulaOfSelection(selected);
    if (formula?.id !== selectedFormula?.id || formula?.latex !== selectedFormula?.latex)
      setSelectedFormula(formula);
  };

  const saveTitle = () => {
    const next = title.trim();
    if (!next) setTitle(row.title);
    else if (next !== row.title) void repo?.update(row.id, { title: next });
  };

  const insertTable = (options: TableOptions) => {
    const excalidraw = api.current;
    if (!excalidraw) return;
    const state = excalidraw.getAppState();
    const zoom = state.zoom.value;
    // Tengah layar dalam koordinat kanvas.
    const origin = {
      x: Math.round(
        state.width / 2 / zoom - state.scrollX - (options.cols * options.cellWidth) / 2,
      ),
      y: Math.round(
        state.height / 2 / zoom - state.scrollY - (options.rows * options.cellHeight) / 2,
      ),
    };
    const added = toElements(createTable(options, origin, elementId));
    excalidraw.updateScene({
      elements: [...excalidraw.getSceneElementsIncludingDeleted(), ...added],
      appState: { selectedElementIds: Object.fromEntries(added.map((e) => [e.id, true])) },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const applyResize = (options: TableOptions) => {
    const excalidraw = api.current;
    if (!excalidraw || !selectedTable) return;
    const all = excalidraw.getSceneElementsIncludingDeleted();
    const result = resizeTable(asSceneElements(all), selectedTable, options, elementId);
    if (!result) return;
    const removed = new Set(result.remove);
    const added = toElements(result.add);
    excalidraw.updateScene({
      elements: [...all.filter((e) => !removed.has(e.id)), ...added],
      appState: { selectedElementIds: Object.fromEntries(added.map((e) => [e.id, true])) },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const applyFormula = (image: FormulaImage) => {
    const excalidraw = api.current;
    if (!excalidraw || !formulaMode) return;
    const { dataURL, ...formula } = image;
    // Berkas baru tiap perubahan: isi berkas dengan id yang sama dianggap tidak berubah.
    const rendered = { ...formula, fileId: elementId() };
    const file = {
      id: rendered.fileId,
      mimeType: 'image/svg+xml',
      dataURL,
      created: Date.now(),
    };
    excalidraw.addFiles([file] as unknown as Parameters<typeof excalidraw.addFiles>[0]);
    const all = excalidraw.getSceneElementsIncludingDeleted();
    if (formulaMode.kind === 'edit') {
      const stamp = { nonce: Math.floor(Math.random() * 2 ** 31), now: Date.now() };
      excalidraw.updateScene({
        elements: asSceneElements(all).map((e) =>
          e.id === formulaMode.id ? (replaceFormula(e, rendered, stamp) ?? e) : e,
        ) as unknown as ExcalidrawElement[],
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      return;
    }
    const skeleton = createFormula(
      rendered,
      asSceneElements(all),
      viewOf(excalidraw.getAppState()),
      elementId,
    );
    const added = convertToExcalidrawElements(
      [skeleton] as unknown as Parameters<typeof convertToExcalidrawElements>[0],
      { regenerateIds: false },
    );
    excalidraw.updateScene({
      elements: [...all, ...added],
      appState: { selectedElementIds: { [skeleton.id]: true } },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  /** Salin, hapus, dan urungkan hanya didengar saat kanvas fokus. */
  const focusCanvas = () =>
    canvas.current?.querySelector<HTMLElement>('.excalidraw-container')?.focus();

  const waitForEffects = (
    excalidraw: ExcalidrawImperativeAPI,
    files: SceneFile[],
    then: () => void,
  ) => {
    loadingEffects.current = true;
    void loadEffects(excalidraw, files, readyEffects.current).then(() => {
      loadingEffects.current = false;
      if (api.current !== excalidraw) return;
      then();
      const queue = waitingEdits.current;
      waitingEdits.current = [];
      for (const edit of queue) edit.run();
    });
  };

  /** Sesudah perubahan yang masih menunggu gambarnya; kalau tidak, urungkan mendahuluinya. */
  const whenSettled = (run: () => void) => {
    if (loadingEffects.current)
      waitingEdits.current.push({ live: false, run: () => whenSettled(run) });
    else requestAnimationFrame(run);
  };

  const rememberSettled = (elements: SceneElement[]) => {
    settled.current = {
      version: boardVersion(elements),
      elements:
        usesLayouts(elements) || usesCopies(elements) ? elements.map((e) => ({ ...e })) : [],
    };
  };
  /** Salinan mengikuti induknya lebih dulu, baru semuanya disusun; `null` = sudah rapi. */
  const tidyBoard = (now: SceneElement[], stamp: EditStamp, before: SceneElement[] | null) => {
    const followed = syncCopies(now, stamp, before);
    const sized = followed && refitTexts(now, followed, stamp);
    return settleLayouts(sized ?? now, stamp, before) ?? sized;
  };
  /** Dirapikan setelah apa pun yang dilakukan Excalidraw sendiri; `null` = sudah rapi. */
  const settleBoard = (excalidraw: ExcalidrawImperativeAPI) => {
    const all = boardElements(excalidraw);
    if (settled.current?.version === boardVersion(all)) return null;
    const next = tidyBoard(all, editStamp(), settled.current?.elements ?? null);
    rememberSettled(next ?? all);
    return next;
  };

  /** Gambar gradasi dan bayangan mengikuti bendanya, apa pun yang mengubahnya (juga urungkan). */
  const settleEffects = (state: AppState) => {
    const excalidraw = api.current;
    if (!excalidraw || loadingEffects.current) return;
    const arranged = isBusy(state) ? null : settleBoard(excalidraw);
    const { elements, missing } = syncEffects(arranged ?? boardElements(excalidraw), editStamp(), {
      ready: (id) => readyEffects.current.has(id),
      moving: isBusy(state),
    });
    const preloading = asSceneElements(excalidraw.getSceneElements()).some(isPreload);
    if (elements || arranged || preloading) {
      excalidraw.updateScene({
        elements: (elements ??
          arranged ??
          boardElements(excalidraw)) as unknown as ExcalidrawElement[],
        captureUpdate: CaptureUpdateAction.NEVER,
      });
    }
    if (missing.length > 0)
      waitForEffects(excalidraw, missing, () => settleEffects(excalidraw.getAppState()));
  };

  const editScene = (
    change: (elements: SceneElement[], stamp: EditStamp) => SceneElement[] | null,
    { deselect = false, live = false } = {},
  ) => {
    const excalidraw = api.current;
    if (!excalidraw) return;
    const again = () => editScene(change, { deselect, live });
    if (loadingEffects.current) {
      const queue = waitingEdits.current;
      // Geseran yang belum sempat tampil diganti yang terbaru.
      if (live && queue.at(-1)?.live) queue.pop();
      queue.push({ live, run: again });
      return;
    }
    const all = boardElements(excalidraw);
    const stamp = editStamp();
    const next = change(all, stamp);
    // Dilepas tanpa perubahan lagi: hasil geserannya tetap harus dicatat untuk urungkan.
    const before = beforeDrag.current;
    if (!next && (live || !before)) return;
    const resized = next ? refitTexts(all, next, stamp) : all;
    const fitted = tidyBoard(resized, stamp, all) ?? resized;
    const synced = syncEffects(fitted, stamp, {
      ready: (id) => readyEffects.current.has(id),
      moving: false,
    });
    if (synced.missing.length > 0) {
      waitForEffects(excalidraw, synced.missing, again);
      return;
    }
    if (live) beforeDrag.current ??= all;
    else if (before) {
      // Excalidraw tidak mencatat benda yang sudah berubah tanpa dicatat. Papan dikembalikan
      // sesaat, supaya seluruh geseran tercatat sebagai satu langkah dari keadaan awalnya.
      excalidraw.updateScene({
        elements: before as unknown as ExcalidrawElement[],
        captureUpdate: CaptureUpdateAction.EVENTUALLY,
      });
      beforeDrag.current = null;
    }
    const done = synced.elements ?? fitted;
    const base = live ? null : undoBase(before ?? all, done, stamp);
    if (base) {
      excalidraw.updateScene({
        elements: base as unknown as ExcalidrawElement[],
        captureUpdate: CaptureUpdateAction.NEVER,
      });
    }
    excalidraw.updateScene({
      elements: done as unknown as ExcalidrawElement[],
      ...(deselect ? { appState: NOTHING_SELECTED } : {}),
      captureUpdate: live ? CaptureUpdateAction.EVENTUALLY : CaptureUpdateAction.IMMEDIATELY,
    });
    rememberSettled(done);
  };

  /** Geser kanvas hanya bila ada yang tidak terlihat. */
  const reveal = (target: readonly ExcalidrawElement[]) => {
    const excalidraw = api.current;
    if (!excalidraw || target.length === 0) return;
    const state = excalidraw.getAppState();
    const seen = viewOf(state);
    const covered = docked ? 0 : seen.height * SHEET_SHARE;
    const visible = target.every(
      (e) =>
        e.x >= seen.x &&
        e.y >= seen.y &&
        e.x + e.width <= seen.x + seen.width &&
        e.y + e.height <= seen.y + seen.height - covered,
    );
    if (visible) return;
    excalidraw.scrollToContent(target, {
      fitToContent: true,
      viewportZoomFactor: 0.9,
      animate: true,
      canvasOffsets: { top: 72, bottom: docked ? 0 : state.height * SHEET_SHARE },
    });
  };

  const release = (excalidraw: ExcalidrawImperativeAPI) => {
    excalidraw.setActiveTool({ type: 'selection' });
    excalidraw.updateScene({
      appState: NOTHING_SELECTED,
      captureUpdate: CaptureUpdateAction.NEVER,
    });
    // Lembarnya menutup separuh kanvas, padahal di situlah bentuknya digambar.
    if (!docked) {
      setTab(null);
      setLayering(false);
    }
    focusCanvas();
  };
  const startPen = () => {
    if (!api.current) return;
    release(api.current);
    setPen('draw');
  };
  const drawPath = (loop: PathLoop | null) => {
    const excalidraw = api.current;
    setPen(null);
    const [first] = loop?.nodes ?? [];
    if (!excalidraw || !loop || !first) return;
    const state = excalidraw.getAppState();
    const frame = frameAt(asSceneElements(excalidraw.getSceneElements()), first);
    const style = {
      stroke: state.currentItemStrokeColor,
      fill: state.currentItemBackgroundColor,
      strokeWidth: state.currentItemStrokeWidth,
      strokeStyle: state.currentItemStrokeStyle,
      opacity: state.currentItemOpacity,
    };
    const drawn = createPath([loop], style, frame?.id ?? null, elementId);
    putDesign(
      excalidraw,
      restoreElements([drawn] as unknown as ExcalidrawElement[], null),
      frame ?? null,
    );
    focusCanvas();
  };
  const editPath = (id: string) => {
    const excalidraw = api.current;
    const shape = excalidraw && boardElements(excalidraw).find((e) => e.id === id);
    const loops = shape && shapePath(shape);
    if (!excalidraw || !loops) return;
    release(excalidraw);
    reveal(excalidraw.getSceneElements().filter((e) => e.id === id));
    setPen({ id, loops });
  };
  const closePath = () => {
    if (pen && pen !== 'draw')
      api.current?.updateScene({
        appState: { selectedElementIds: { [pen.id]: true } },
        captureUpdate: CaptureUpdateAction.NEVER,
      });
    setPen(null);
    focusCanvas();
  };
  /** Ketuk dua kali pada bentuk pena = ubah titiknya. */
  const pathOfSelection = (): string | null => {
    if (!api.current || readOnly || pen) return null;
    const { shapes } = readPanelView(api.current);
    return shapes?.vector ? shapes.path : null;
  };

  const layerEdits: LayerEdits = {
    select: (layer, parent, byPointer) => {
      const excalidraw = api.current;
      if (!excalidraw) return;
      // Yang terkunci tidak dipilih: tombol panah atau Hapus akan tetap mengubahnya.
      const usable = !layer.locked && !layer.hidden;
      excalidraw.updateScene({
        appState: usable
          ? {
              selectedElementIds: Object.fromEntries(layer.selectIds.map((id) => [id, true])),
              selectedGroupIds: layer.groupId ? { [layer.groupId]: true } : {},
              editingGroupId: parent?.groupId ?? null,
            }
          : NOTHING_SELECTED,
        captureUpdate: CaptureUpdateAction.NEVER,
      });
      const ids = new Set(layer.elementIds);
      reveal(excalidraw.getSceneElements().filter((e) => ids.has(e.id)));
      if (docked && byPointer) focusCanvas();
    },
    rename: (id, name) => editScene((els, stamp) => renameLayer(els, id, name, stamp)),
    hide: (id, hidden) =>
      editScene((els, stamp) => hideLayer(els, id, hidden, stamp), { deselect: hidden }),
    lock: (id, locked) =>
      editScene((els, stamp) => lockLayer(els, id, locked, stamp), { deselect: locked }),
    move: (id, target) => editScene((els, stamp) => moveLayer(els, id, target, stamp)),
    remove: (id) => editScene((els, stamp) => deleteLayer(els, id, stamp), { deselect: true }),
  };

  /** Ubah benda yang sedang dipilih; pilihannya dibaca saat dipakai, bukan dari render terakhir. */
  const editSelection = (
    change: (elements: SceneElement[], ids: string[], stamp: EditStamp) => SceneElement[] | null,
    live = false,
  ) => {
    if (!api.current) return;
    const { selected } = readPanelView(api.current);
    editScene((els, stamp) => change(els, selected, stamp), { live });
  };
  const styleEdits: StyleEdits = {
    move: (to) => editSelection((els, ids, stamp) => moveSelection(els, ids, to, stamp)),
    resize: (size) => editSelection((els, ids, stamp) => resizeSelection(els, ids, size, stamp)),
    rotate: (deg) => editSelection((els, ids, stamp) => rotateSelection(els, ids, deg, stamp)),
    align: (edge) => editSelection((els, ids, stamp) => alignSelection(els, ids, edge, stamp)),
    arrange: (patch) =>
      editSelection((els, ids, stamp) => setLayout(els, ids, patch, stamp, elementId)),
    component: (action) => {
      const excalidraw = api.current;
      const [id] = excalidraw ? readPanelView(excalidraw).selected : [];
      if (!excalidraw || !id) return;
      if (action === 'make') editScene((els, stamp) => makeMain(els, id, stamp, elementId));
      else if (action === 'match') editScene((els, stamp) => matchMain(els, id, stamp));
      else if (action === null) editScene((els, stamp) => releaseCopies(els, id, stamp));
      else if (action === 'add') {
        const target = designTarget(excalidraw);
        const added = copyOf(boardElements(excalidraw), id, target, elementId);
        putDesign(
          excalidraw,
          restoreElements(added as unknown as ExcalidrawElement[], null),
          target.frame,
        );
      } else {
        const { layers, component } = readPanelView(excalidraw);
        const place = component && findLayer(layers, component.main);
        if (place) layerEdits.select(place.layer, place.parent, false);
      }
    },
    combine: (op) => {
      const excalidraw = api.current;
      if (!excalidraw) return;
      const { selected } = readPanelView(excalidraw);
      const result = combineShapes(boardElements(excalidraw), selected, op, editStamp());
      if (!result) {
        setExportNotice(t('workspace.style.shape.nothing'));
        return;
      }
      setExportNotice(null);
      editScene((els, stamp) => combineShapes(els, selected, op, stamp));
    },
    editPath: (id) => editPath(id),
    distribute: (axis) =>
      editSelection((els, ids, stamp) => distributeSelection(els, ids, axis, stamp)),
    style: (patch, live) => {
      if (!api.current) return;
      if (readPanelView(api.current).selected.length === 0) {
        api.current.updateScene({
          appState: newItemPatch(patch) as AppState,
          captureUpdate: CaptureUpdateAction.NEVER,
        });
        return;
      }
      const apply = () =>
        editSelection((els, ids, stamp) => styleSelection(els, ids, patch, stamp), live);
      if (patch.fontFamily === undefined) apply();
      else void loadTextFont(patch.fontFamily).then(apply);
    },
    colors: (next) => {
      savedColors.current = next;
      setColors(next);
      if (!latest.current) return;
      const scene = {
        ...latest.current,
        appState: { ...latest.current.appState, lbColors: next },
      };
      latest.current = scene;
      session.onSceneChange(scene);
    },
  };
  const selectedLayers = (view?.selected ?? []).flatMap((id) =>
    view ? (findLayer(view.layers, id)?.layer ?? []) : [],
  );
  const [onlyLayer] = selectedLayers;
  const selectionName = !onlyLayer
    ? null
    : selectedLayers.length > 1
      ? t('workspace.style.selected', { count: selectedLayers.length })
      : layerName(onlyLayer, (type) => t(`workspace.layers.types.${type}`));

  const savedDesigns = useRepository('design_components');
  const saveDesign = async (name: string): Promise<string | null> => {
    const excalidraw = api.current;
    if (!excalidraw || !savedDesigns) return t('workspace.design.saved.nothing');
    const content = packDesign(
      boardElements(excalidraw),
      readPanelView(excalidraw).selected,
      excalidraw.getFiles(),
    );
    if (!content) return t('workspace.design.saved.nothing');
    if (new Blob([JSON.stringify(content)]).size > SAVED_MAX_BYTES)
      return t('workspace.design.saved.tooLarge');
    await savedDesigns.create({ name, content: { ...content } });
    return null;
  };

  const insertSaved = async (id: string, at?: { x: number; y: number }) => {
    const row = await savedDesigns?.get(id);
    const saved = savedDesignSchema.safeParse(row?.content);
    const excalidraw = api.current;
    if (!excalidraw || !row || !saved.success) return;
    const target = designTarget(excalidraw, at);
    const placed = placeDesign(
      saved.data,
      row.name,
      asSceneElements(excalidraw.getSceneElementsIncludingDeleted()),
      target,
      elementId,
      editStamp(),
    );
    const added = restoreElements(placed as unknown as ExcalidrawElement[], null);
    const hasFrame = added.some((e) => e.type === 'frame');
    putDesign(excalidraw, added, hasFrame ? null : target.frame);
    // Sesudah bendanya ada di papan: Excalidraw hanya menggambar ulang benda yang sudah ada.
    excalidraw.addFiles(
      Object.values(saved.data.files) as unknown as Parameters<typeof excalidraw.addFiles>[0],
    );
    if (hasFrame && !at) showFrame(excalidraw, added);
  };

  const showFrame = (excalidraw: ExcalidrawImperativeAPI, added: readonly ExcalidrawElement[]) => {
    excalidraw.scrollToContent(added, {
      fitToContent: true,
      viewportZoomFactor: 0.95,
      animate: true,
      // Bagian kanvas yang tertutup alat Excalidraw.
      canvasOffsets: { top: 72, bottom: docked ? 0 : 72 },
    });
  };

  /** `drop` = dilepas di titik layar itu; tanpa itu, letaknya dicarikan. */
  const insertDesign = async (item: DesignItem, drop?: { clientX: number; clientY: number }) => {
    // Komponen berisi teks: tanpa hurufnya, lebar teks salah ukur.
    if (item.type === 'component') await loadTextFont();
    const excalidraw = api.current;
    if (!excalidraw) return;
    const state = excalidraw.getAppState();
    const view = viewOf(state);
    const all = excalidraw.getSceneElementsIncludingDeleted();
    const scene = asSceneElements(all);
    const at = drop && {
      x: (drop.clientX - state.offsetLeft) / state.zoom.value - state.scrollX,
      y: (drop.clientY - state.offsetTop) / state.zoom.value - state.scrollY,
    };

    if (item.type === 'saved') {
      await insertSaved(item.kind, at);
      return;
    }

    if (item.type === 'frame') {
      const name = t(`workspace.design.items.${item.kind}`);
      const { children, ...skeleton } = createDesignFrame(
        item.kind,
        name,
        scene,
        view,
        elementId,
        at,
      );
      const added = convertToExcalidrawElements([{ ...skeleton, children }], {
        regenerateIds: false,
        // Excalidraw menghitung ulang letak bingkai kosong yang kebetulan berada di titik 0.
      }).map((e) => ({ ...e, ...skeleton }));
      putDesign(excalidraw, added, null);
      showFrame(excalidraw, added);
      // Ukurannya belum tentu cocok: isian lebar dan tingginya langsung ditampilkan.
      if (item.kind === 'custom') openTab('style');
      return;
    }

    const labels: DesignLabels = {
      button: t('workspace.design.labels.button'),
      input: t('workspace.design.labels.input'),
      placeholder: t('workspace.design.labels.placeholder'),
      card: t('workspace.design.labels.card'),
      topbar: t('workspace.design.labels.topbar'),
      menu: t('workspace.design.labels.menu'),
      navbar: [
        t('workspace.design.labels.navHome'),
        t('workspace.design.labels.navSearch'),
        t('workspace.design.labels.navNews'),
        t('workspace.design.labels.navAccount'),
      ],
      tabs: [
        t('workspace.design.labels.tabAll'),
        t('workspace.design.labels.tabActive'),
        t('workspace.design.labels.tabDone'),
      ],
      dialog: t('workspace.design.labels.dialog'),
      dialogText: t('workspace.design.labels.dialogText'),
      cancel: t('workspace.design.labels.cancel'),
      confirm: t('workspace.design.labels.confirm'),
      setting: t('workspace.design.labels.setting'),
      option: t('workspace.design.labels.option'),
      avatar: t('workspace.design.items.avatar'),
    };
    const target = designTarget(excalidraw, at);
    const skeletons =
      item.type === 'icon'
        ? createDesignIcon(
            iconStrokes(item.kind),
            t(`workspace.design.iconNames.${item.kind}`),
            scene,
            target,
            elementId,
          )
        : createDesignComponent(
            item.kind,
            labels,
            scene,
            target,
            designIcons(item.kind),
            elementId,
          );
    const added = toElements(skeletons).map((e) => ({ ...e, frameId: target.frame?.id ?? null }));
    putDesign(excalidraw, added, target.frame);
  };

  // Enter pada rumus terpilih = ubah rumus. Excalidraw memakainya untuk memotong gambar, dan
  // mendengarkannya di document, jadi harus dicegat lebih dulu.
  useEffect(() => {
    if (!selectedFormula || formulaMode || readOnly) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (e.key !== 'Enter' || target?.closest('input, textarea, button, a, [role=dialog]')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setFormulaMode({ kind: 'edit', ...selectedFormula });
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [selectedFormula, formulaMode, readOnly]);

  const openResize = () => {
    const excalidraw = api.current;
    if (!excalidraw || !selectedTable) return;
    const elements = asSceneElements(excalidraw.getSceneElements());
    const table = readTable(elements, selectedTable);
    if (!table) return;
    setTableMode({
      kind: 'resize',
      options: table.options,
      dropped: (next) => resizeTable(elements, selectedTable, next, () => '')?.droppedCells ?? 0,
    });
  };

  const play = () => {
    const scene = cleanScene(latest.current ?? { elements: [] });
    if (readPrototype(scene.elements)) setPlaying(scene);
    else setExportNotice(t('workspace.prototype.empty'));
  };

  const exportAs = async (format: ExportFormat) => {
    setExporting(false);
    // Isi terakhir dari onChange (elemen, pengaturan kanvas, gambar beserta dataURL).
    const scene = cleanScene(latest.current ?? { elements: [] });
    if (scene.elements.length === 0) {
      setExportNotice(t('workspace.exportSheet.empty'));
      return;
    }
    setExportNotice(t('workspace.exportSheet.working'));
    try {
      const file = await buildExport(
        format,
        scene,
        { title: title.trim() || row.title, template: row.template },
        { png: () => renderPng(scene), svg: () => renderSvg(scene) },
        t('workspace.untitled'),
      );
      const result = await platform.fileExport.save(file);
      setExportNotice(
        result === 'cancelled' ? null : t(`workspace.exportSheet.${result}`, { name: file.name }),
      );
    } catch (error) {
      console.error('Ekspor whiteboard gagal', error);
      setExportNotice(t('workspace.exportSheet.error'));
    }
  };

  return (
    <div className="lb-whiteboard flex h-dvh flex-col">
      <header className="flex items-center gap-1 border-b px-2 py-1 pt-[max(0.25rem,env(safe-area-inset-top))]">
        <Button asChild variant="ghost" size="icon">
          <Link to={booksHome(team?.spaceId)} aria-label={t('workspace.editor.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
        <input
          aria-label={t('workspace.editor.titleLabel')}
          readOnly={readOnly}
          value={title}
          maxLength={TITLE_MAX}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
          }}
          className="h-10 min-w-0 flex-1 rounded-md bg-transparent px-2 font-medium outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
        />
        <SaveIndicator status={session.status} />
        {selectedTable ? (
          <Button
            variant="outline"
            size="sm"
            aria-label={t('workspace.table.resize')}
            onClick={openResize}
          >
            <TableProperties aria-hidden="true" strokeWidth={1.75} />
            <span aria-hidden="true" className="hidden lg:inline">
              {t('workspace.table.resize')}
            </span>
          </Button>
        ) : null}
        {selectedFormula ? (
          <Button
            variant="outline"
            size="sm"
            aria-label={t('workspace.formula.edit')}
            onClick={() => setFormulaMode({ kind: 'edit', ...selectedFormula })}
          >
            <Pencil aria-hidden="true" strokeWidth={1.75} />
            <span aria-hidden="true" className="hidden lg:inline">
              {t('workspace.formula.edit')}
            </span>
          </Button>
        ) : null}
        <Button
          variant="outline"
          size="sm"
          aria-label={t('workspace.layers.button')}
          aria-expanded={layering}
          className="aria-expanded:bg-secondary max-sm:hidden"
          disabled={!canInsert}
          onClick={toggleLayers}
        >
          <Layers aria-hidden="true" strokeWidth={1.75} />
          <span aria-hidden="true" className="hidden lg:inline">
            {t('workspace.layers.button')}
          </span>
        </Button>
        {linked ? (
          <Button
            variant="outline"
            size="sm"
            aria-label={t('workspace.prototype.play')}
            // Di HP tombolnya ada di panel Prototipe, supaya judul papan tetap terbaca.
            className={cn(!readOnly && 'max-sm:hidden')}
            onClick={play}
          >
            <Play aria-hidden="true" strokeWidth={1.75} />
            <span aria-hidden="true" className="hidden xl:inline">
              {t('workspace.prototype.try')}
            </span>
          </Button>
        ) : null}
        <Button
          variant="outline"
          size="sm"
          aria-label={t('workspace.exportSheet.button')}
          disabled={session.load.kind !== 'ready'}
          onClick={() => setExporting(true)}
        >
          <Download aria-hidden="true" strokeWidth={1.75} />
          <span aria-hidden="true" className="hidden lg:inline">
            {t('workspace.exportSheet.button')}
          </span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-label={t('workspace.table.button')}
          className="max-sm:hidden"
          disabled={!canInsert}
          onClick={() => setTableMode({ kind: 'insert' })}
        >
          <Table2 aria-hidden="true" strokeWidth={1.75} />
          <span aria-hidden="true" className="hidden lg:inline">
            {t('workspace.table.button')}
          </span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-label={t('workspace.formula.button')}
          className="max-sm:hidden"
          disabled={!canInsert}
          onClick={() => setFormulaMode({ kind: 'insert' })}
        >
          <Sigma aria-hidden="true" strokeWidth={1.75} />
          <span aria-hidden="true" className="hidden lg:inline">
            {t('workspace.formula.button')}
          </span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-label={t('workspace.pen.button')}
          aria-pressed={pen !== null}
          className="aria-pressed:bg-secondary max-sm:hidden"
          disabled={!canInsert}
          onClick={() => (pen ? closePath() : startPen())}
        >
          <PenTool aria-hidden="true" strokeWidth={1.75} />
          <span aria-hidden="true" className="hidden lg:inline">
            {t('workspace.pen.button')}
          </span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-label={t('workspace.design.button')}
          aria-expanded={tab !== null}
          className="aria-expanded:bg-secondary max-sm:hidden"
          disabled={!canInsert}
          onClick={() => openTab(tab ? null : docked ? 'style' : 'components')}
        >
          <Component aria-hidden="true" strokeWidth={1.75} />
          <span aria-hidden="true" className="hidden lg:inline">
            {t('workspace.design.button')}
          </span>
        </Button>
        {/* Di HP semuanya digabung, supaya judul papan tetap terbaca. */}
        <Menu>
          <MenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              aria-label={t('workspace.insert')}
              className="sm:hidden"
              disabled={!canInsert}
            >
              <Plus aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </MenuTrigger>
          <MenuContent>
            <MenuItem onSelect={toggleLayers}>
              <Layers aria-hidden="true" strokeWidth={1.75} />
              {t('workspace.layers.button')}
            </MenuItem>
            <MenuItem onSelect={() => openTab('style')}>
              <SlidersHorizontal aria-hidden="true" strokeWidth={1.75} />
              {t('workspace.style.title')}
            </MenuItem>
            <MenuItem onSelect={() => openTab('components')}>
              <Component aria-hidden="true" strokeWidth={1.75} />
              {t('workspace.design.button')}
            </MenuItem>
            <MenuItem onSelect={() => openTab('prototype')}>
              <Play aria-hidden="true" strokeWidth={1.75} />
              {t('workspace.prototype.title')}
            </MenuItem>
            <MenuItem onSelect={startPen}>
              <PenTool aria-hidden="true" strokeWidth={1.75} />
              {t('workspace.pen.button')}
            </MenuItem>
            <MenuItem onSelect={() => setTableMode({ kind: 'insert' })}>
              <Table2 aria-hidden="true" strokeWidth={1.75} />
              {t('workspace.table.button')}
            </MenuItem>
            <MenuItem onSelect={() => setFormulaMode({ kind: 'insert' })}>
              <Sigma aria-hidden="true" strokeWidth={1.75} />
              {t('workspace.formula.button')}
            </MenuItem>
          </MenuContent>
        </Menu>
      </header>

      {linkedCards && linkedCards.length > 0 ? (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b px-3 py-1.5 text-xs">
          <Link2 aria-hidden="true" strokeWidth={1.75} className="size-3.5 shrink-0" />
          <span>{t('workspace.editor.linkedTo')}</span>
          {linkedCards.map((card) => (
            <Link
              key={card.id}
              to={`/focus/boards/${card.board_id}?card=${card.id}`}
              className="rounded font-medium underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {card.frame ? `${card.title} (${card.frame})` : card.title}
            </Link>
          ))}
        </p>
      ) : null}
      {narrow ? (
        <p role="note" className="bg-secondary px-3 py-1.5 text-xs">
          {t('workspace.editor.narrow')}
        </p>
      ) : null}
      {session.conflict ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 bg-warning/15 px-3 py-2 text-sm"
        >
          <span className="flex-1">
            {t('workspace.editor.conflict', { title: session.conflict.title })}
          </span>
          <Button asChild size="sm" variant="outline">
            <Link to={`/workspace/${session.conflict.copyId}`}>
              {t('workspace.editor.openCopy')}
            </Link>
          </Button>
          <Button size="sm" variant="ghost" onClick={session.dismissConflict}>
            {t('workspace.editor.dismiss')}
          </Button>
        </div>
      ) : null}
      {exportNotice ? (
        <p role="status" className="flex items-center gap-2 bg-secondary px-3 py-1.5 text-xs">
          <span className="flex-1">{exportNotice}</span>
          <button
            type="button"
            className="rounded px-1 underline-offset-2 hover:underline"
            onClick={() => setExportNotice(null)}
          >
            {t('workspace.editor.dismiss')}
          </button>
        </p>
      ) : null}
      {session.reloaded ? (
        <p role="status" className="bg-secondary px-3 py-1.5 text-xs">
          {t('workspace.editor.reloaded')}
        </p>
      ) : null}

      {hiddenFrames ? (
        <style>
          {hiddenFrames
            .split(' ')
            .map(
              (id) => `.lb-whiteboard [id$=${JSON.stringify(`-frame-name-${id}`)}]{display:none}`,
            )
            .join('')}
        </style>
      ) : null}
      <div className="relative flex min-h-0 flex-1">
        {layering && canInsert && view ? (
          <LayersPanel
            key={docked ? 'docked' : 'sheet'}
            layers={view.layers}
            selected={view.selected}
            components={view.components}
            docked={docked}
            edits={layerEdits}
            onClose={() => setLayering(false)}
          />
        ) : null}
        <div
          ref={canvas}
          onDragOverCapture={(e) => {
            if (!canInsert || !e.dataTransfer.types.includes(DESIGN_MIME)) return;
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDropCapture={(e) => {
            const item = readDesignItem(e.dataTransfer);
            if (!canInsert || !item) return;
            e.preventDefault();
            e.stopPropagation();
            void insertDesign(item, { clientX: e.clientX, clientY: e.clientY }).then(focusCanvas);
          }}
          className={cn(
            'relative min-w-0 flex-1',
            selectedFormula && 'lb-formula-selected',
            pen && 'lb-pen',
          )}
          // Ketukan kedua di bentuk pena: Excalidraw akan membuat teks begitu jarinya menyentuh.
          onTouchStartCapture={(e) => {
            const touch = e.touches.item(0);
            const previous = lastTap.current;
            if (!touch || !previous || !(e.target instanceof HTMLCanvasElement)) return;
            const again =
              e.timeStamp - previous.at < 350 &&
              Math.hypot(touch.clientX - previous.x, touch.clientY - previous.y) < 24;
            if (again && !selectedFormula && pathOfSelection()) e.stopPropagation();
          }}
          // Excalidraw menahan `dblclick` dari sentuhan, jadi ketukan ganda di HP dihitung sendiri.
          onPointerUpCapture={(e) => {
            if (e.pointerType !== 'touch') return;
            const previous = lastTap.current;
            lastTap.current = { at: e.timeStamp, x: e.clientX, y: e.clientY };
            const twice =
              previous !== null &&
              e.timeStamp - previous.at < 350 &&
              Math.hypot(e.clientX - previous.x, e.clientY - previous.y) < 24;
            if (!twice || !(e.target instanceof HTMLCanvasElement)) return;
            const path = selectedFormula ? null : pathOfSelection();
            if (!selectedFormula && !path) return;
            lastTap.current = null;
            if (selectedFormula) setFormulaMode({ kind: 'edit', ...selectedFormula });
            else if (path) editPath(path);
          }}
          // Ketuk dua kali pada rumus = ubah rumusnya, bukan memotong gambarnya.
          onDoubleClickCapture={(e) => {
            if (!(e.target instanceof HTMLCanvasElement)) return;
            const path = selectedFormula ? null : pathOfSelection();
            if (!selectedFormula && !path) return;
            e.stopPropagation();
            if (selectedFormula) setFormulaMode({ kind: 'edit', ...selectedFormula });
            else if (path) editPath(path);
          }}
        >
          {session.load.kind === 'loading' ? (
            <p className="p-4 text-sm text-muted-foreground" aria-busy="true">
              {t('workspace.editor.loading')}
            </p>
          ) : null}
          {session.load.kind === 'error' ? (
            <div className="flex flex-col items-start gap-2 p-4 text-sm">
              <p role="alert">{t('workspace.editor.loadError')}</p>
              <Button size="sm" onClick={session.retry}>
                {t('workspace.editor.retry')}
              </Button>
            </div>
          ) : null}
          {initialData ? (
            <Excalidraw
              initialData={initialData}
              excalidrawAPI={(instance) => {
                api.current = instance;
                savedColors.current = initialColors;
                // Papan berisi langsung terlihat utuh (diperkecil bila perlu, tidak diperbesar), juga di HP.
                if (initialData.elements?.length) {
                  const fit = () => {
                    // StrictMode membuat dua instans; yang pertama tidak pernah dipasang.
                    if (api.current !== instance) return;
                    instance.scrollToContent(
                      instance.getSceneElements().find((e) => e.id === focusFrame),
                      {
                        fitToContent: true,
                        viewportZoomFactor: 0.95,
                        animate: false,
                        // Bilah alat dan petunjuknya menutupi bagian atas kanvas.
                        canvasOffsets: { top: docked ? 112 : 72, bottom: 72 },
                      },
                    );
                  };
                  window.setTimeout(fit);
                  // Teks diukur ulang setelah Excalifont termuat agar tidak terpotong.
                  void fitTextToFont(
                    () => instance.getSceneElementsIncludingDeleted(),
                    (els) =>
                      restoreElements(els, null, { refreshDimensions: true, repairBindings: true }),
                    (els, changedIds) => {
                      if (api.current !== instance) return;
                      instance.updateScene({
                        // Versi dinaikkan agar ukuran baru ikut tersimpan & tersinkron (papan lama ikut pulih).
                        elements: els.map((e) =>
                          changedIds.has(e.id)
                            ? {
                                ...e,
                                version: e.version + 1,
                                versionNonce: Math.floor(Math.random() * 2 ** 31),
                                updated: Date.now(),
                              }
                            : e,
                        ),
                        captureUpdate: CaptureUpdateAction.NEVER,
                      });
                      fit();
                    },
                  );
                }
              }}
              onChange={onChange}
              viewModeEnabled={readOnly}
              theme={dark ? 'dark' : 'light'}
              langCode={i18n.language.startsWith('id') ? 'id-ID' : 'en'}
              // Fitur AI Excalidraw mengirim isi papan ke server pihak lain; tidak dipakai.
              aiEnabled={false}
              UIOptions={{
                // Buka/simpan file lewat Lazy Breaker (ekspor & impor .blb di Fase 5D),
                // bukan lewat menu file Excalidraw yang melewati penyimpanan kita.
                canvasActions: {
                  loadScene: false,
                  saveToActiveFile: false,
                  export: false,
                  // Ekspor gambar lewat tombol Ekspor Lazy Breaker; tema mengikuti aplikasi.
                  saveAsImage: false,
                  toggleTheme: null,
                },
              }}
            >
              {/* Menu & layar sambutan sendiri: tanpa logo, tautan sosial, atau layanan Excalidraw. */}
              <MainMenu>
                <MainMenu.DefaultItems.SearchMenu />
                <MainMenu.DefaultItems.ClearCanvas />
                <MainMenu.DefaultItems.ChangeCanvasBackground />
              </MainMenu>
              <WelcomeScreen>
                <WelcomeScreen.Hints.ToolbarHint />
                <WelcomeScreen.Center>
                  <WelcomeScreen.Center.Heading>
                    {t('workspace.editor.welcome')}
                  </WelcomeScreen.Center.Heading>
                </WelcomeScreen.Center>
              </WelcomeScreen>
            </Excalidraw>
          ) : null}
          {pen === 'draw' ? <PenDraw api={api} onDone={drawPath} /> : null}
          {pen && pen !== 'draw' ? (
            <PathEdit
              key={pen.id}
              api={api}
              loops={pen.loops}
              onChange={(loops) =>
                editScene((els, stamp) => setPath(els, pen.id, loops, stamp, elementId))
              }
              onUndo={(e) =>
                whenSettled(() =>
                  document
                    .querySelector('.lb-pen .excalidraw-container')
                    ?.dispatchEvent(new KeyboardEvent('keydown', e)),
                )
              }
              onClose={closePath}
            />
          ) : null}
          {tab === 'prototype' && view && !pen ? (
            <PrototypeLinks
              api={api}
              reading={view.prototype}
              onConnect={(id, to) => editScene((els, stamp) => setLink(els, id, { to }, stamp))}
            />
          ) : null}
        </div>
        {canInsert ? (
          <DesignPanel
            tab={tab}
            docked={docked}
            name={selectionName}
            style={
              view && {
                inspection: view.inspection,
                layout: view.layout,
                arranged: view.arranged,
                component: view.component,
                shapes: view.shapes,
                newItem: view.newItem,
                board: view.board,
                onBoard: setAids,
                colors: colors ?? initialColors ?? DEFAULT_PROJECT_COLORS,
                edits: styleEdits,
              }
            }
            prototype={
              view && {
                reading: view.prototype,
                onLink: (patch) => {
                  const id = view.prototype.source?.id;
                  if (id) editScene((els, stamp) => setLink(els, id, patch, stamp));
                },
                onStart: (id) => editScene((els, stamp) => setStart(els, id, stamp)),
                onPlay: play,
              }
            }
            onTab={openTab}
            onSave={saveDesign}
            onPick={(item, byPointer) => {
              // Lembarnya menutupi kanvas: ditutup supaya hasilnya langsung terlihat.
              if (!docked) setTab(null);
              const inserted = insertDesign(item);
              // Pengguna keyboard tetap di panel, supaya bisa menambah komponen berikutnya.
              if (docked && byPointer) void inserted.then(focusCanvas);
            }}
          />
        ) : null}
      </div>

      {playing ? <PrototypePlayer scene={playing} onClose={() => setPlaying(null)} /> : null}
      <ExportSheet
        open={exporting}
        onClose={() => setExporting(false)}
        onExport={(format) => void exportAs(format)}
      />
      <FormulaSheet
        mode={formulaMode}
        onClose={() => setFormulaMode(null)}
        // Ke kanvas, bukan ke tombol: salin, hapus, dan urungkan hanya didengar saat kanvas fokus.
        onClosed={focusCanvas}
        onSubmit={(image) => {
          applyFormula(image);
          setFormulaMode(null);
        }}
      />
      <TableSheet
        mode={tableMode}
        onClose={() => setTableMode(null)}
        onSubmit={(options) => {
          if (tableMode?.kind === 'resize') applyResize(options);
          else insertTable(options);
          setTableMode(null);
        }}
      />
    </div>
  );
}
