import { useUndoStore } from '@/shared/undo-store';
import { encodeBlb, encodeDraftNote, newId, type SceneElement } from '@lazy-breaker/core';
import { createRepository, type LazyBreakerDb } from '@lazy-breaker/db';
import { act, configure, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp, TEST_SPACE, TEST_USER } from '@/test/render-app';
import { createWhiteboard } from './lib/actions';

// Rute dimuat lazy; transform pertama di vitest bisa lebih dari 1 detik.
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 30_000 });

/**
 * Excalidraw butuh canvas (tidak ada di jsdom); perilakunya di peramban dicek lewat E2E.
 * Di sini diganti komponen kecil yang meniru kontrak yang dipakai editor: initialData,
 * onChange, excalidrawAPI (updateScene, getSceneElements…), dan convertToExcalidrawElements.
 */
vi.mock('@excalidraw/excalidraw/index.css', () => ({}));
vi.mock('@excalidraw/excalidraw', () => {
  interface Props {
    initialData?: { elements?: SceneElement[] };
    onChange: (elements: SceneElement[], appState: object, files: object) => void;
    excalidrawAPI?: (api: object) => void;
    children?: ReactNode;
  }
  let appState = {
    selectedElementIds: {} as Record<string, boolean>,
    zoom: { value: 1 },
    scrollX: 0,
    scrollY: 0,
    width: 800,
    height: 600,
  };
  let nonce = 100;
  function Excalidraw(props: Props) {
    const [elements, setElements] = useState<SceneElement[]>(props.initialData?.elements ?? []);
    const ref = useRef(elements);
    const { excalidrawAPI } = props;
    // Seperti Excalidraw: selalu memanggil onChange dari render terakhir.
    const latest = useRef(props.onChange);
    useEffect(() => {
      latest.current = props.onChange;
    });
    const onChange: Props['onChange'] = (...args) => latest.current(...args);
    useEffect(() => {
      excalidrawAPI?.({
        updateScene: ({
          elements: next,
          appState: patch,
        }: {
          elements?: SceneElement[];
          appState?: Partial<typeof appState>;
        }) => {
          if (patch) appState = { ...appState, ...patch };
          if (!next) return;
          ref.current = next;
          setElements(next);
          onChange(next, appState, {});
        },
        getSceneElements: () => ref.current.filter((e) => !e.isDeleted),
        getSceneElementsIncludingDeleted: () => ref.current,
        getAppState: () => appState,
        addFiles: () => undefined,
        history: { clear: () => undefined },
        scrollToContent: () => undefined,
      });
      // Seperti Excalidraw: onChange pertama setelah dipasang.
      onChange(ref.current, appState, {});
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const draw = () => {
      nonce += 1;
      const next = [
        ...ref.current,
        {
          id: `drawn-${String(nonce)}`,
          type: 'rectangle',
          version: 1,
          versionNonce: nonce,
          isDeleted: false,
        },
      ];
      ref.current = next;
      setElements(next);
      onChange(next, appState, {});
    };
    return (
      <div data-testid="canvas" data-ids={elements.map((e) => e.id).join(',')}>
        <button type="button" onClick={draw}>
          gambar kotak
        </button>
        {props.children}
      </div>
    );
  }
  // Bagian UI Excalidraw yang bisa disusun ulang: dirender sebagai penanda supaya tes bisa
  // memastikan menu bawaan berisi tautan merek pihak lain (Socials, Help…) tidak dipakai.
  const item = (name: string) => () => <span data-testid="menu-item">{name}</span>;
  const DefaultItems = Object.fromEntries(
    [
      'LoadScene',
      'SaveToActiveFile',
      'SaveAsImage',
      'CommandPalette',
      'SearchMenu',
      'Help',
      'ClearCanvas',
      'ToggleTheme',
      'ChangeCanvasBackground',
      'Export',
      'Socials',
      'LiveCollaborationTrigger',
    ].map((name) => [name, item(name)]),
  );
  const MainMenu = Object.assign(
    ({ children }: { children?: ReactNode }) => <div data-testid="main-menu">{children}</div>,
    { DefaultItems },
  );
  const passthrough = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  const WelcomeScreen = Object.assign(passthrough, {
    Hints: { MenuHint: () => null, ToolbarHint: () => null, HelpHint: () => null },
    Center: Object.assign(passthrough, {
      Heading: ({ children }: { children?: ReactNode }) => <p>{children}</p>,
      Logo: () => <span>Excalidraw</span>,
    }),
  });
  return {
    Excalidraw,
    MainMenu,
    WelcomeScreen,
    CaptureUpdateAction: { IMMEDIATELY: 'IMMEDIATELY', NEVER: 'NEVER' },
    convertToExcalidrawElements: (skeletons: { id: string; groupIds?: string[] }[]) =>
      skeletons.map((s) => ({
        ...s,
        groupIds: s.groupIds ?? [],
        version: 1,
        versionNonce: 1,
        isDeleted: false,
      })),
    restoreElements: (elements: unknown[]) => elements,
  };
});

/** MathLive dan MathJax butuh peramban asli (dicek lewat E2E); di sini kolom teks biasa. */
vi.mock('./lib/formula-engine', () => ({
  loadMathJax: () => Promise.resolve(),
  formulaMarkup: (latex: string) => latex,
  createFormulaField: (options: {
    latex: string;
    label: string;
    onInput: (latex: string) => void;
  }) => {
    const element = document.createElement('input');
    element.setAttribute('aria-label', options.label);
    element.value = options.latex;
    element.addEventListener('input', () => options.onInput(element.value));
    return {
      element,
      value: () => element.value,
      insert: (latex: string) => {
        element.value += latex.replaceAll('#?', '\\placeholder{}');
        options.onInput(element.value);
      },
      run: () => undefined,
      focus: () => element.focus(),
    };
  },
  renderFormula: (latex: string) =>
    latex.includes('rusak')
      ? Promise.reject(new Error('merror'))
      : Promise.resolve({
          latex,
          dataURL: 'data:image/svg+xml;base64,',
          width: 60,
          height: 40,
        }),
}));

const repo = (db: LazyBreakerDb) =>
  createRepository(db, 'whiteboards', { now: Date.now, newId, userId: () => TEST_USER });

const deps = { now: Date.now, newId, userId: () => TEST_USER };

const noteKey = (boardId: string) => `lb:board-draft:${TEST_USER}:${boardId}`;

const canvasIds = () => (screen.getByTestId('canvas').dataset.ids ?? '').split(',').filter(Boolean);

describe('daftar whiteboard', () => {
  it('buat dari template → editor terbuka berisi template, tersimpan di Ruang Pribadi', async () => {
    const user = userEvent.setup();
    const { db, router } = await renderApp('/workspace');
    await user.click(await screen.findByRole('button', { name: 'Tambah' }));
    await user.click(await screen.findByRole('menuitem', { name: /^Papan tulis/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Papan tulis baru' });
    await user.click(within(sheet).getByText('Alur tugas'));
    await user.click(within(sheet).getByRole('button', { name: 'Buat' }));

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/workspace\/.+/));
    const [row] = await db.rows('whiteboards').toArray();
    expect(row).toMatchObject({
      title: 'Alur tugas',
      template: 'kanban',
      space_id: TEST_SPACE,
      version: 1,
    });
    // 3 kolom, masing-masing dengan 1 kartu contoh.
    await waitFor(() => expect(canvasIds()).toHaveLength(6));
    expect(await screen.findByRole('textbox', { name: 'Judul papan tulis' })).toHaveValue(
      'Alur tugas',
    );
  });

  it('rak kosong menawarkan benda pertama; cari dan urutkan muncul saat isinya banyak', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/focus?view=whiteboards');
    expect(await screen.findByRole('button', { name: /^Buku pertama/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /^Papan tulis pertama/ })).toBeVisible();
    const add = (title: string) =>
      createWhiteboard(repo(db), { title, template: 'blank', spaceId: TEST_SPACE });
    for (const title of ['Aljabar', 'Biologi', 'Fisika', 'Kimia', 'Logika', 'Musik']) {
      await add(title);
    }
    const list = await screen.findByRole('list', { name: 'Buku dan papan tulis' });
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(6));
    expect(screen.queryByRole('searchbox')).toBeNull();

    for (const title of ['Puisi', 'Rumus', 'Seni', 'Zoologi']) await add(title);
    // Delapan yang terbaru dulu.
    await user.click(await screen.findByRole('button', { name: 'Tampilkan 2 lagi' }));
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(10));

    const search = await screen.findByRole('searchbox', { name: 'Cari buku atau papan tulis' });
    await user.type(search, 'fis');
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    await user.clear(search);

    await user.selectOptions(screen.getByLabelText('Urutkan'), 'title');
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('Aljabar');
  });

  it('sematkan, ganti nama, dan hapus', async () => {
    const user = userEvent.setup();
    const { db } = await renderApp('/workspace');
    await createWhiteboard(repo(db), { title: 'Fisika', template: 'blank', spaceId: TEST_SPACE });
    const kimiaRow = await createWhiteboard(repo(db), {
      title: 'Kimia',
      template: 'mindmap',
      spaceId: TEST_SPACE,
    });
    await db.whiteboard_file_cache.put({
      key: `${kimiaRow.id}:img1`,
      whiteboardId: kimiaRow.id,
      fileId: 'img1',
      mimeType: 'image/png',
      dataURL: 'data:image/png;base64,AA==',
      cachedAt: new Date().toISOString(),
    });

    const list = await screen.findByRole('list', { name: 'Buku dan papan tulis' });
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(2));

    // Sematkan Kimia → pindah ke atas.
    await user.click(screen.getByRole('button', { name: 'Opsi untuk Kimia' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sematkan' }));
    await waitFor(() =>
      expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('Kimia'),
    );

    // Ganti nama Fisika.
    await user.click(screen.getByRole('button', { name: 'Opsi untuk Fisika' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Ganti nama' }));
    const rename = await screen.findByRole('dialog', { name: 'Ganti nama papan tulis' });
    await user.clear(within(rename).getByLabelText('Judul'));
    await user.type(within(rename).getByLabelText('Judul'), 'Fisika Dasar');
    await user.click(within(rename).getByRole('button', { name: 'Simpan' }));
    expect(await within(list).findByText('Fisika Dasar')).toBeInTheDocument();

    // Hapus Kimia (dengan konfirmasi).
    await user.click(screen.getByRole('button', { name: 'Opsi untuk Kimia' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Hapus' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Hapus' }),
    );
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(1));
    const rows = await db.rows('whiteboards').toArray();
    expect(rows.find((r) => r.title === 'Kimia')?.deleted_at).not.toBeNull();

    // Urungkan: papan kembali, gambarnya belum dibuang.
    await user.click(await screen.findByRole('button', { name: 'Urungkan' }));
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(2));
    expect(await db.whiteboard_file_cache.count()).toBe(1);

    // Hapus lagi tanpa diurungkan: cache gambar papan ikut dibuang.
    await user.click(screen.getByRole('button', { name: 'Opsi untuk Kimia' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Hapus' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Hapus' }),
    );
    await screen.findByRole('button', { name: 'Urungkan' });
    const pending = useUndoStore.getState();
    pending.expire(pending.current?.id ?? -1);
    await waitFor(async () => expect(await db.whiteboard_file_cache.count()).toBe(0));
  });

  it('thumbnail dari Storage; papan tanpa thumbnail memakai ikon template', async () => {
    const { db } = await renderApp('/workspace');
    const row = await createWhiteboard(repo(db), {
      title: 'Fisika',
      template: 'blank',
      spaceId: TEST_SPACE,
    });
    await createWhiteboard(repo(db), { title: 'Kimia', template: 'mindmap', spaceId: TEST_SPACE });
    // Seperti setelah simpan ke server: path ditulis langsung ke Dexie (bukan lewat outbox).
    const path = `${TEST_USER}/${row.id}/thumb-v2-x.png`;
    await db.rows('whiteboards').update(row.id, { thumbnail_path: path });

    const list = await screen.findByRole('list', { name: 'Buku dan papan tulis' });
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(2));
    const fisika = within(list)
      .getAllByRole('listitem')
      .find((li) => li.textContent.includes('Fisika'));
    await waitFor(() =>
      expect(fisika?.querySelector('img')).toHaveAttribute(
        'src',
        `https://storage.test/${path}?token=t`,
      ),
    );
    const kimia = within(list)
      .getAllByRole('listitem')
      .find((li) => li.textContent.includes('Kimia'));
    expect(kimia?.querySelector('img')).toBeNull();
  });
});

async function hideApp() {
  // Aplikasi ke latar belakang (pindah aplikasi di HP / tab disembunyikan) memicu simpan ke server.
  Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
  fireEvent(document, new Event('visibilitychange'));
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

type App = Awaited<ReturnType<typeof renderApp>>;
type Row = Awaited<ReturnType<typeof createWhiteboard>>;

async function openEditor(title = 'Kosong', seed?: (app: App, row: Row) => Promise<void>) {
  const app = await renderApp('/workspace');
  const row = await createWhiteboard(repo(app.db), {
    title,
    template: 'blank',
    spaceId: TEST_SPACE,
  });
  // Baris sudah terkirim sync ke server.
  app.whiteboards.rows.set(row.id, { version: 1, scenePath: null });
  // Keadaan awal disiapkan sebelum editor pertama kali dibuka.
  await seed?.(app, row);
  await act(async () => {
    await app.router.navigate(`/workspace/${row.id}`);
  });
  await screen.findByTestId('canvas');
  return { ...app, row };
}

const el = (id: string, version: number, text?: string): SceneElement => ({
  id,
  type: 'rectangle',
  version,
  versionNonce: version * 10,
  isDeleted: false,
  ...(text ? { text } : {}),
});

describe('editor whiteboard', () => {
  it('coretan → draf lokal → tersimpan ke server saat aplikasi ke latar belakang', async () => {
    const user = userEvent.setup();
    const { db, whiteboards, row } = await openEditor();
    expect(screen.getByRole('status')).toHaveTextContent('Tersimpan');

    await user.click(screen.getByRole('button', { name: 'gambar kotak' }));
    await waitFor(async () => expect(await db.whiteboard_drafts.get(row.id)).toBeDefined());
    expect(screen.getByRole('status')).toHaveTextContent('Tersimpan di perangkat');

    await hideApp();
    await waitFor(() => expect(whiteboards.rows.get(row.id)?.version).toBe(2));
    const path = whiteboards.rows.get(row.id)?.scenePath ?? '';
    expect(path).toMatch(new RegExp(`^${TEST_USER}/${row.id}/scene-v2-.+\\.blb$`));
    const saved = JSON.parse(whiteboards.files.get(path) ?? '{}') as {
      elements: SceneElement[];
      lazyBreaker: { title: string };
    };
    expect(saved.elements.map((e) => e.id)).toEqual(canvasIds());
    expect(saved.lazyBreaker.title).toBe('Kosong');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^Tersimpan$/));
    expect(await db.whiteboard_drafts.get(row.id)).toBeUndefined();
  });

  it('menu & layar sambutan editor tanpa merek, tautan sosial, atau bantuan pihak lain', async () => {
    await openEditor();
    const items = within(screen.getByTestId('main-menu'))
      .getAllByTestId('menu-item')
      .map((e) => e.textContent);
    expect(items).toEqual(['SearchMenu', 'ClearCanvas', 'ChangeCanvasBackground']);
    expect(
      screen.getByText(
        'Mulai menggambar: pilih alat di atas, atau sisipkan Tabel, Rumus, dan Rancang.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/excalidraw/i)).toBeNull();
  });

  it('menampilkan kartu yang menautkan papan, dengan tautan ke kartunya', async () => {
    const boardId = newId(Date.now());
    let cardId = '';
    const { router } = await openEditor('Peta Konsep', async ({ db }, row) => {
      const card = await createRepository(db, 'cards', deps).create({
        space_id: TEST_SPACE,
        board_id: boardId,
        column_id: newId(Date.now()),
        title: 'Rangkum Bab 2',
        description: null,
        activity_type_id: null,
        priority: 2,
        labels: [],
        checklist: [],
        due_at: null,
        estimate_minutes: null,
        position: 1,
        completed_at: null,
        linked_whiteboard_id: row.id,
        linked_whiteboard_frame_id: null,
        linked_book_id: null,
        assignee_id: null,
      });
      cardId = card.id;
    });
    expect(await screen.findByText('Ditautkan ke tugas')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Rangkum Bab 2' });
    expect(link).toHaveAttribute('href', `/focus/boards/${boardId}?card=${cardId}`);
    expect(router.state.location.pathname).toMatch(/^\/workspace\//);
  });

  it('waktu aktif menyunting dicatat sebagai sesi workspace bila diaktifkan', async () => {
    const user = userEvent.setup();
    const start = Date.parse('2026-12-09T03:00:00.000Z');
    const { db, row } = await openEditor('Kosong', async ({ db }) => {
      await createRepository(db, 'activity_types', deps).create({
        slug: 'belajar',
        name: 'Belajar',
        icon: 'book-open',
        color: '#16a34a',
        is_productive: true,
        weight: 1,
        position: 0,
      });
      const settings = await db.rows('user_settings').get(TEST_USER);
      if (settings) {
        await db.rows('user_settings').put({
          ...settings,
          productivity: { workspaceCountsAs: 'belajar' },
        });
      }
    });
    vi.useFakeTimers({ toFake: ['Date'], now: start });
    try {
      // Coretan pada menit 0, 1, dan 1,5 → aktif 90 detik.
      await user.click(screen.getByRole('button', { name: 'gambar kotak' }));
      vi.setSystemTime(start + 60_000);
      await user.click(screen.getByRole('button', { name: 'gambar kotak' }));
      vi.setSystemTime(start + 90_000);
      await user.click(screen.getByRole('button', { name: 'gambar kotak' }));
      await hideApp();
      await waitFor(async () =>
        expect(
          (await db.rows('activity_sessions').toArray()).filter((s) => s.source === 'workspace'),
        ).toHaveLength(1),
      );
    } finally {
      vi.useRealTimers();
    }
    const [session] = await db.rows('activity_sessions').toArray();
    expect(session).toMatchObject({
      whiteboard_id: row.id,
      space_id: TEST_SPACE,
      started_at: '2026-12-09T03:00:00.000Z',
      ended_at: '2026-12-09T03:01:30.000Z',
      active_seconds: 90,
      paused_seconds: 0,
    });
  });

  it('tanpa pengaturan, menyunting tidak membuat sesi', async () => {
    const user = userEvent.setup();
    const { db } = await openEditor();
    await user.click(screen.getByRole('button', { name: 'gambar kotak' }));
    await hideApp();
    expect(await db.rows('activity_sessions').count()).toBe(0);
  });

  it('bentrok di elemen yang sama → salinan konflik, editor memuat versi server', async () => {
    const user = userEvent.setup();
    const { db, row, router } = await openEditor('Diskusi', async ({ db, whiteboards }, row) => {
      // Perangkat ini dan perangkat lain sama-sama mengubah elemen "a" dari versi 1.
      await db.whiteboard_scene_cache.put({
        id: row.id,
        version: 1,
        scenePath: null,
        scene: { elements: [el('a', 1)], appState: {}, files: {} },
      });
      await db.whiteboard_drafts.put({
        id: row.id,
        scene: { elements: [el('a', 2, 'lokal')], appState: {}, files: {} },
        baseVersion: 1,
        revision: 1,
        updatedAt: new Date().toISOString(),
      });
      const serverPath = `${TEST_USER}/${row.id}/scene-v2-other.blb`;
      whiteboards.files.set(
        serverPath,
        encodeBlb(
          { elements: [el('a', 3, 'server')], appState: {}, files: {} },
          { title: 'Diskusi', template: null },
        ),
      );
      whiteboards.rows.set(row.id, { version: 2, scenePath: serverPath });
    });
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Tersimpan di perangkat'),
    );

    await hideApp();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Diskusi (salinan konflik,');
    const copies = (await db.rows('whiteboards').toArray()).filter((r) => r.id !== row.id);
    expect(copies).toHaveLength(1);
    expect(await db.whiteboard_drafts.get(copies[0]?.id ?? '')).toMatchObject({
      scene: { elements: [expect.objectContaining({ id: 'a', text: 'lokal' })] },
    });
    // Versi server tampil di papan asli.
    expect(await db.whiteboard_drafts.get(row.id)).toBeUndefined();
    await user.click(within(alert).getByRole('link', { name: 'Buka salinan' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/workspace/${copies[0]?.id}`));
  });

  it('tool Tabel: sisipkan 3×3 lalu ubah ukuran menjadi 3×4', async () => {
    const user = userEvent.setup();
    await openEditor();
    await user.click(screen.getByRole('button', { name: 'Tabel' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sisipkan tabel' });
    await user.click(within(dialog).getByRole('button', { name: 'Sisipkan' }));
    await waitFor(() => expect(canvasIds()).toHaveLength(9));

    await user.click(await screen.findByRole('button', { name: 'Ubah ukuran tabel' }));
    const resize = await screen.findByRole('dialog', { name: 'Ubah ukuran tabel' });
    await user.clear(within(resize).getByLabelText('Kolom'));
    await user.type(within(resize).getByLabelText('Kolom'), '4');
    await user.click(within(resize).getByRole('button', { name: 'Terapkan' }));
    await waitFor(() => expect(canvasIds()).toHaveLength(12));
  });

  it('nilai tabel di luar batas ditolak', async () => {
    const user = userEvent.setup();
    await openEditor();
    await user.click(screen.getByRole('button', { name: 'Tabel' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sisipkan tabel' });
    await user.clear(within(dialog).getByLabelText('Baris'));
    await user.type(within(dialog).getByLabelText('Baris'), '99');
    expect(within(dialog).getByRole('button', { name: 'Sisipkan' })).toBeDisabled();
  });

  it('Rumus: sisipkan, lalu ubah di tempatnya', async () => {
    const user = userEvent.setup();
    await openEditor();
    await user.click(screen.getByRole('button', { name: 'Rumus' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sisipkan rumus' });
    const field = await within(dialog).findByLabelText('Rumus');
    const insert = within(dialog).getByRole('button', { name: 'Sisipkan' });
    expect(insert).toBeDisabled();
    await user.click(within(dialog).getByRole('button', { name: '7' }));
    expect(field).toHaveValue('7');
    await user.click(insert);
    await waitFor(() => expect(canvasIds()).toHaveLength(1));
    const [id] = canvasIds();

    await user.click(await screen.findByRole('button', { name: 'Ubah rumus' }));
    const edit = await screen.findByRole('dialog', { name: 'Ubah rumus' });
    const again = await within(edit).findByLabelText('Rumus');
    expect(again).toHaveValue('7');
    await user.type(again, '8');
    await user.click(within(edit).getByRole('button', { name: 'Terapkan' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(canvasIds()).toEqual([id]);

    await user.click(await screen.findByRole('button', { name: 'Ubah rumus' }));
    expect(await screen.findByLabelText('Rumus', { selector: 'input' })).toHaveValue('78');
  });

  it('Rumus: kotak kosong dan rumus yang gagal digambar diberi pesan, tidak disisipkan', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const user = userEvent.setup();
    await openEditor();
    await user.click(screen.getByRole('button', { name: 'Rumus' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sisipkan rumus' });
    const field = await within(dialog).findByLabelText('Rumus');
    await user.click(within(dialog).getByRole('radio', { name: 'Kalkulus' }));
    await user.click(within(dialog).getByRole('button', { name: 'Logaritma' }));
    await user.click(within(dialog).getByRole('button', { name: 'Sisipkan' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('kotak yang masih kosong');
    await user.clear(field);
    await user.type(field, 'rusak');
    expect(within(dialog).queryByRole('alert')).toBeNull();
    await user.click(within(dialog).getByRole('button', { name: 'Sisipkan' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('belum bisa digambar');
    expect(canvasIds()).toHaveLength(0);
  });

  it('Rancang: bingkai HP lalu komponen masuk ke bingkai itu', async () => {
    const user = userEvent.setup();
    await openEditor();
    await user.click(screen.getByRole('button', { name: 'Rancang' }));
    await user.click(
      within(await screen.findByRole('dialog', { name: 'Rancang' })).getByRole('button', {
        name: 'HP',
      }),
    );
    await waitFor(() => expect(canvasIds()).toHaveLength(1));
    const [frame] = canvasIds();
    // Di layar kecil lembarnya tertutup sendiri supaya hasilnya terlihat.
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    // Di HP ketiga alat berada di balik satu tombol.
    await user.click(screen.getByRole('button', { name: 'Sisipkan' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Rancang' }));
    await user.click(
      within(await screen.findByRole('dialog', { name: 'Rancang' })).getByRole('button', {
        name: 'Isian',
      }),
    );
    // Isi bingkai berada sebelum bingkainya.
    await waitFor(() => expect(canvasIds()).toHaveLength(4));
    expect(canvasIds().at(-1)).toBe(frame);
  });

  it('menggambar tanpa jeda tetap disimpan, dan tidak tertulis Tersimpan sebelum disimpan', async () => {
    const { db, row } = await openEditor();
    const draw = screen.getByRole('button', { name: 'gambar kotak' });
    fireEvent.click(draw);
    expect(await screen.findByText('Menyimpan…')).toBeInTheDocument();
    // Selalu lebih cepat dari jeda simpan 1,5 detik.
    for (let i = 0; i < 6; i += 1) {
      await act(() => new Promise((resolve) => setTimeout(resolve, 1_000)));
      fireEvent.click(draw);
    }
    expect(await db.whiteboard_drafts.get(row.id)).toBeDefined();
  });

  it('halaman ditutup tepat setelah menggambar: dicatat seketika, dihapus sesudah tersimpan', async () => {
    const { db, row } = await openEditor();
    fireEvent.click(screen.getByRole('button', { name: 'gambar kotak' }));
    fireEvent(window, new Event('pagehide'));
    // Tanpa menunggu apa pun: halaman yang mati tidak memberi waktu.
    const note = localStorage.getItem(noteKey(row.id));
    expect(note).toContain(canvasIds()[0]);

    await waitFor(() => expect(localStorage.getItem(noteKey(row.id))).toBeNull());
    await waitFor(async () =>
      expect((await db.whiteboard_scene_cache.get(row.id))?.scene).toMatchObject({
        elements: [{ id: canvasIds()[0] }],
      }),
    );
  });

  it('papan dibuka lagi: perubahan yang sempat dicatat tampil dan tersimpan', async () => {
    const { db, row } = await openEditor('Kosong', (_app, row) => {
      localStorage.setItem(
        noteKey(row.id),
        encodeDraftNote({
          scene: { elements: [el('a', 1)], appState: {}, files: {} },
          baseVersion: 1,
          drafts: [],
        }),
      );
      return Promise.resolve();
    });
    expect(canvasIds()).toEqual(['a']);
    expect(await db.whiteboard_drafts.get(row.id)).toBeDefined();
    expect(localStorage.getItem(noteKey(row.id))).toBeNull();
  });

  it('gagal menulis ke perangkat: perubahannya ditahan dan dicoba lagi, bukan hilang', async () => {
    const { db, row } = await openEditor();
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const put = vi.spyOn(db.whiteboard_drafts, 'put').mockRejectedValue(new Error('penuh'));
    fireEvent.click(screen.getByRole('button', { name: 'gambar kotak' }));
    await hideApp();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Belum tersimpan'));
    expect(log).toHaveBeenCalled();
    put.mockRestore();
    log.mockRestore();

    await hideApp();
    await waitFor(async () =>
      expect((await db.whiteboard_scene_cache.get(row.id))?.scene).toMatchObject({
        elements: [{ id: canvasIds()[0] }],
      }),
    );
  });

  it('digabung dengan perubahan perangkat lain: hasil gabungannya tampil di kanvas', async () => {
    const { whiteboards, row } = await openEditor('Diskusi', async ({ db, whiteboards }, row) => {
      await db.whiteboard_scene_cache.put({
        id: row.id,
        version: 1,
        scenePath: null,
        scene: { elements: [el('a', 1)], appState: {}, files: {} },
      });
      const serverPath = `${TEST_USER}/${row.id}/scene-v2-other.blb`;
      whiteboards.files.set(
        serverPath,
        encodeBlb(
          { elements: [el('a', 1), el('z', 1)], appState: {}, files: {} },
          { title: 'Diskusi', template: null },
        ),
      );
      whiteboards.rows.set(row.id, { version: 2, scenePath: serverPath });
    });
    fireEvent.click(screen.getByRole('button', { name: 'gambar kotak' }));
    await hideApp();
    await waitFor(() => expect(whiteboards.rows.get(row.id)?.version).toBe(3));
    // Tanpa ini, simpanan berikutnya dari kanvas ini menghapus benda perangkat lain.
    await waitFor(() => expect(canvasIds()).toContain('z'));
    expect(canvasIds()).toHaveLength(3);

    fireEvent.click(screen.getByRole('button', { name: 'gambar kotak' }));
    await hideApp();
    await waitFor(() => expect(whiteboards.rows.get(row.id)?.version).toBe(4));
    const saved = whiteboards.files.get(whiteboards.rows.get(row.id)?.scenePath ?? '') ?? '{}';
    expect((JSON.parse(saved) as { elements: SceneElement[] }).elements).toHaveLength(4);
  });

  it('versi perangkat lain tiba saat sedang menggambar: digabung, tidak ditimpa', async () => {
    const { db, whiteboards, row } = await openEditor();
    // Belum sempat jadi draf ketika sync membawa versi baru.
    fireEvent.click(screen.getByRole('button', { name: 'gambar kotak' }));
    const serverPath = `${TEST_USER}/${row.id}/scene-v2-other.blb`;
    whiteboards.files.set(
      serverPath,
      encodeBlb(
        { elements: [el('z', 1)], appState: {}, files: {} },
        { title: 'Kosong', template: null },
      ),
    );
    whiteboards.rows.set(row.id, { version: 2, scenePath: serverPath });
    await act(() => db.rows('whiteboards').update(row.id, { version: 2, scene_path: serverPath }));

    await hideApp();
    await waitFor(() => expect(whiteboards.rows.get(row.id)?.version).toBe(3));
    const saved = whiteboards.files.get(whiteboards.rows.get(row.id)?.scenePath ?? '') ?? '{}';
    expect((JSON.parse(saved) as { elements: SceneElement[] }).elements).toHaveLength(2);
    await waitFor(() => expect(canvasIds()).toContain('z'));
    expect(canvasIds()).toHaveLength(2);
  });

  it('Lapisan di HP: pindah bingkai, sembunyikan, ganti nama, cari, dan hapus', async () => {
    const user = userEvent.setup();
    await openEditor();
    const insert = async (tool: string, item?: string) => {
      await user.click(screen.getByRole('button', { name: 'Sisipkan' }));
      await user.click(await screen.findByRole('menuitem', { name: tool }));
      if (!item) return;
      const count = canvasIds().length;
      await user.click(
        within(await screen.findByRole('dialog', { name: tool })).getByRole('button', {
          name: item,
        }),
      );
      await waitFor(() => expect(canvasIds().length).toBeGreaterThan(count));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    };
    await insert('Rancang', 'HP');
    await insert('Rancang', 'Isian');
    await insert('Rancang', 'Laptop');
    await insert('Lapisan');
    const panel = await screen.findByRole('complementary', { name: 'Lapisan' });
    const names = () =>
      within(panel)
        .getAllByRole('listitem')
        .map((li) => li.textContent);
    expect(names()).toEqual(['Laptop', 'HP']);

    await user.click(within(panel).getByRole('button', { name: 'Isi HP' }));
    expect(names()).toEqual(['Laptop', 'HP', 'Nama isian']);
    const act = async (layer: string, ...actions: string[]) => {
      await user.click(within(panel).getByRole('button', { name: `Pilihan ${layer}` }));
      for (const name of actions) {
        await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name }));
      }
    };
    await act('Nama isian', 'Pindah ke bingkai lain', 'Laptop');
    await waitFor(() => expect(names()).toEqual(['Laptop', 'Nama isian', 'HP']));

    await act('Laptop', 'Sembunyikan');
    expect(await within(panel).findByLabelText('Tersembunyi')).toBeInTheDocument();
    await act('Laptop', 'Tampilkan');
    await waitFor(() => expect(within(panel).queryByLabelText('Tersembunyi')).toBeNull());

    await act('HP', 'Ganti nama');
    const field = await screen.findByRole('textbox', { name: 'Nama lapisan' });
    await user.clear(field);
    await user.type(field, 'Halaman Masuk{Enter}');
    await waitFor(() => expect(names()).toContain('Halaman Masuk'));

    await user.click(within(panel).getByRole('button', { name: 'Cari lapisan' }));
    await user.type(within(panel).getByRole('searchbox'), 'isian');
    // Kelompoknya, dan tulisan di dalamnya.
    expect(names()).toEqual(['Laptop', 'Nama isian', 'Nama isian']);
    await user.clear(within(panel).getByRole('searchbox'));

    await act('Laptop', 'Hapus beserta isinya');
    await waitFor(() => expect(names()).toEqual(['Halaman Masuk']));
  });

  it('papan yang tidak ada', async () => {
    await renderApp('/workspace/tidak-ada');
    expect(await screen.findByText('Papan tulis tidak ditemukan')).toBeInTheDocument();
  });
});

/** Input file tersembunyi di balik tombol Impor. */
async function importInput(): Promise<HTMLInputElement> {
  await screen.findByRole('button', { name: 'Tambah' });
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error('input impor tidak ada');
  return input;
}

describe('ekspor & impor', () => {
  it('ekspor .blb lewat port platform, lalu impor kembali sebagai papan baru', async () => {
    const user = userEvent.setup();
    const { db, router } = await openEditor('Rencana / Mingguan');
    await user.click(screen.getByRole('button', { name: 'gambar kotak' }));

    let exported: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      exported = b as Blob;
      return 'blob:wb';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    let downloadName = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloadName = this.download;
    });

    await user.click(screen.getByRole('button', { name: 'Ekspor' }));
    const sheet = await screen.findByRole('dialog', { name: 'Ekspor papan tulis' });
    await user.click(within(sheet).getByRole('button', { name: /File Lazybreaker \(\.blb\)/ }));
    expect(await screen.findByText('Tersimpan: Rencana - Mingguan.blb')).toBeInTheDocument();
    expect(downloadName).toBe('Rencana - Mingguan.blb');
    const body = await (exported as Blob).text();
    expect(JSON.parse(body)).toMatchObject({
      type: 'excalidraw',
      lazyBreaker: { title: 'Rencana / Mingguan' },
    });

    // Impor file yang sama dari daftar → papan baru berisi coretan yang sama.
    const ids = canvasIds();
    await act(async () => {
      await router.navigate('/workspace');
    });
    await user.upload(
      await importInput(),
      new File([body], 'cadangan.blb', { type: 'application/octet-stream' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/workspace\/.+/));
    const id = router.state.location.pathname.split('/').pop() ?? '';
    expect(await db.rows('whiteboards').get(id)).toMatchObject({ title: 'Rencana / Mingguan' });
    await waitFor(() => expect(canvasIds()).toEqual(ids));
  });

  it('file bukan whiteboard ditolak dengan pesan jelas', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { db } = await renderApp('/workspace');
    await user.upload(
      await importInput(),
      new File(['bukan json'], 'catatan.txt', { type: 'text/plain' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'File ini bukan file papan tulis (.blb atau .excalidraw).',
    );
    expect(await db.rows('whiteboards').count()).toBe(0);
  });
});
