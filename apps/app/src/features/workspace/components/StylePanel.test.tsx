import { inspect, type Inspection, type SceneElement } from '@lazy-breaker/core';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import type { NewItemStyle } from '../lib/new-item-style';
import { StylePanel, StyleSheet } from './StylePanel';

const box = (id: string, extra: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  x: 10,
  y: 20,
  width: 100,
  height: 40,
  angle: 0,
  opacity: 100,
  strokeColor: '#1e1e1e',
  backgroundColor: '#e3f0fa',
  strokeWidth: 2,
  strokeStyle: 'solid',
  fillStyle: 'solid',
  roughness: 0,
  roundness: null,
  groupIds: [],
  frameId: null,
  ...extra,
});
const inspected = (elements: SceneElement[], ids: string[]) => inspect(elements, ids) as Inspection;
const newItem: NewItemStyle = {
  round: false,
  style: {
    ...inspected([box('a')], ['a']).style,
    fill: 'transparent',
    fontFamily: 5,
    fontSize: 20,
    textAlign: 'left',
    curved: true,
    startArrowhead: 'none',
    endArrowhead: 'arrow',
  },
};
const setup = (inspection: Inspection | null, colors = ['#1e1e1e', '#ffffff']) => {
  const edits = {
    move: vi.fn(),
    resize: vi.fn(),
    rotate: vi.fn(),
    align: vi.fn(),
    distribute: vi.fn(),
    arrange: vi.fn(),
    component: vi.fn(),
    combine: vi.fn(),
    editPath: vi.fn(),
    style: vi.fn(),
    colors: vi.fn(),
  };
  const board = { grid: false, guides: true };
  const props = {
    inspection,
    layout: null,
    arranged: false,
    component: undefined,
    shapes: null,
    newItem,
    colors,
    edits,
    board,
    onBoard: vi.fn(),
  };
  return { edits, props, user: userEvent.setup() };
};

beforeAll(async () => {
  await i18n.changeLanguage('id');
});

describe('StylePanel', () => {
  it('Susun otomatis: sakelarnya menyalakan, setelannya muncul, dan X serta Y disembunyikan di dalamnya', async () => {
    const { edits, props, user } = setup(inspected([box('a')], ['a']));
    const { rerender } = render(<StylePanel {...props} />);
    expect(screen.queryByRole('switch', { name: 'Susun otomatis' })).toBeNull();
    rerender(<StylePanel {...props} layout={{ layout: null, padded: true }} />);
    expect(screen.queryByRole('textbox', { name: 'Jarak tepi' })).toBeNull();
    await user.click(screen.getByRole('switch', { name: 'Susun otomatis' }));
    expect(edits.arrange).toHaveBeenLastCalledWith({});

    const layout = { dir: 'row', gap: 8, pad: 16, align: 'center' } as const;
    rerender(<StylePanel {...props} layout={{ layout, padded: true }} />);
    await user.click(screen.getByRole('button', { name: 'Ke bawah' }));
    expect(edits.arrange).toHaveBeenLastCalledWith({ dir: 'column' });
    const gap = screen.getByRole('textbox', { name: 'Jarak antarbenda' });
    await user.clear(gap);
    await user.type(gap, '5000{Enter}');
    expect(edits.arrange).toHaveBeenLastCalledWith({ gap: 1000 });
    await user.click(screen.getByRole('switch', { name: 'Susun otomatis' }));
    expect(edits.arrange).toHaveBeenLastCalledWith(null);

    rerender(<StylePanel {...props} arranged />);
    expect(screen.queryByRole('textbox', { name: 'Posisi X' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Lebar' })).toBeInTheDocument();
  });

  it('angka diterapkan saat Enter; yang bukan angka diabaikan; panah menambah satu', async () => {
    const { edits, props, user } = setup(inspected([box('a')], ['a']));
    render(<StylePanel {...props} />);
    const width = screen.getByRole('textbox', { name: 'Lebar' });
    await user.clear(width);
    await user.type(width, '220,5{Enter}');
    expect(edits.resize).toHaveBeenLastCalledWith({ width: 220.5 });
    await user.clear(width);
    await user.type(width, 'lebar{Enter}');
    expect(edits.resize).toHaveBeenCalledTimes(1);
    await user.type(screen.getByRole('textbox', { name: 'Posisi X' }), '{ArrowUp}');
    expect(edits.move).toHaveBeenLastCalledWith({ x: 11 });
    await user.type(screen.getByRole('textbox', { name: 'Posisi Y' }), '5{Escape}');
    expect(edits.move).toHaveBeenCalledTimes(1);
  });

  it('warna: kode, tanpa warna, dan geseran yang baru dicatat saat dilepas', async () => {
    const { edits, props, user } = setup(inspected([box('a')], ['a']));
    render(<StylePanel {...props} />);
    const code = screen.getByRole('textbox', { name: 'Kode warna Garis' });
    await user.clear(code);
    await user.type(code, '#2A6AA3{Enter}');
    expect(edits.style).toHaveBeenLastCalledWith({ stroke: '#2a6aa3' }, false);
    await user.click(screen.getByRole('button', { name: 'Tanpa Isi' }));
    expect(edits.style).toHaveBeenLastCalledWith({ fill: 'transparent' }, false);
    const picker = screen.getByLabelText('Pilih warna Isi');
    fireEvent.input(picker, { target: { value: '#ff0000' } });
    expect(edits.style).toHaveBeenLastCalledWith({ fill: '#ff0000' }, true);
  });

  it('warna proyek dipakai untuk baris yang terakhir disentuh, dan bisa disimpan atau dilepas', async () => {
    const { edits, props, user } = setup(inspected([box('a')], ['a']));
    const view = render(<StylePanel {...props} />);
    await user.click(screen.getByRole('button', { name: 'Simpan warna ini ke proyek' }));
    expect(edits.colors).toHaveBeenLastCalledWith(['#1e1e1e', '#ffffff', '#e3f0fa']);
    await user.click(screen.getByRole('textbox', { name: 'Kode warna Garis' }));
    await user.click(screen.getByRole('button', { name: 'Pakai warna FFFFFF' }));
    expect(edits.style).toHaveBeenLastCalledWith({ stroke: '#ffffff' }, false);
    view.rerender(<StylePanel {...props} />);
    await user.click(screen.getByRole('button', { name: 'Hapus warna ini dari proyek' }));
    expect(edits.colors).toHaveBeenLastCalledWith(['#ffffff']);
  });

  it('beberapa benda: nilai campuran, ratakan, dan jarak mulai dari tiga benda', async () => {
    const scene = [box('a'), box('b', { y: 90, strokeColor: '#c92a2a' }), box('c', { y: 200 })];
    const { edits, props, user } = setup(inspected(scene, ['a', 'b']));
    const view = render(<StylePanel {...props} />);
    expect(screen.getByRole('textbox', { name: 'Kode warna Garis' })).toHaveAttribute(
      'placeholder',
      'Campuran',
    );
    await user.click(screen.getByRole('button', { name: 'Rata kiri' }));
    expect(edits.align).toHaveBeenCalledWith('left');
    expect(screen.queryByRole('button', { name: 'Jarak tegak' })).toBeNull();
    view.rerender(<StylePanel {...props} inspection={inspected(scene, ['a', 'b', 'c'])} />);
    await user.click(screen.getByRole('button', { name: 'Jarak tegak' }));
    expect(edits.distribute).toHaveBeenCalledWith('vertical');
  });

  it('tanpa pilihan: mengatur benda berikutnya; pengaturan yang jarang dipakai terlipat', async () => {
    const { edits, props, user } = setup(null);
    render(<StylePanel {...props} />);
    expect(screen.getByText(/Belum ada yang dipilih/)).toBeVisible();
    expect(screen.queryByRole('textbox', { name: 'Lebar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tangan' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Pengaturan lain' }));
    await user.click(screen.getByRole('button', { name: 'Bulat' }));
    expect(edits.style).toHaveBeenLastCalledWith({ radius: 1 }, false);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Ujung akhir' }), 'Tidak ada');
    expect(edits.style).toHaveBeenLastCalledWith({ endArrowhead: 'none' }, false);
  });

  it('gradasi dan bayangan: dipasang, diatur, lalu dilepas', async () => {
    const { edits, props, user } = setup(inspected([box('a')], ['a']));
    const view = render(<StylePanel {...props} />);
    await user.click(screen.getByRole('button', { name: 'Jadikan gradasi' }));
    const gradient = { to: '#8ec5e8', angle: 135 };
    expect(edits.style).toHaveBeenLastCalledWith({ gradient }, false);
    await user.click(screen.getByRole('button', { name: 'Tambah bayangan' }));
    const shadow = { x: 0, y: 4, blur: 12, color: '#000000', opacity: 20 };
    expect(edits.style).toHaveBeenLastCalledWith({ shadow }, false);

    const lbFx = { gradient, shadow };
    const fancy = box('a', { backgroundColor: '#e3f0fa01', customData: { lbFx } });
    view.rerender(<StylePanel {...props} inspection={inspected([fancy], ['a'])} />);
    // Warna aslinya yang tampil, bukan yang hampir tembus pandang.
    expect(screen.getByRole('textbox', { name: 'Kode warna Isi' })).toHaveValue('E3F0FA');
    const angle = screen.getByRole('textbox', { name: 'Arah gradasi' });
    await user.clear(angle);
    await user.type(angle, '-90{Enter}');
    expect(edits.style).toHaveBeenLastCalledWith({ gradient: { ...gradient, angle: 270 } }, false);
    await user.click(screen.getByRole('button', { name: 'Lepas gradasi' }));
    expect(edits.style).toHaveBeenLastCalledWith({ gradient: null }, false);
    await user.click(screen.getByRole('button', { name: 'Hapus bayangan' }));
    expect(edits.style).toHaveBeenLastCalledWith({ shadow: null }, false);
  });

  it('warna yang dipilih terakhir tetap terpakai walau papan belum menyusul', () => {
    const { edits, props } = setup(inspected([box('a', { backgroundColor: '#ffffff' })], ['a']));
    render(<StylePanel {...props} />);
    const picker = screen.getByLabelText('Pilih warna Isi');
    fireEvent.input(picker, { target: { value: '#112233' } });
    fireEvent.input(picker, { target: { value: '#2c40a0' } });
    expect(edits.style).toHaveBeenLastCalledWith({ fill: '#2c40a0' }, true);
    expect(picker).toHaveValue('#2c40a0');
    picker.dispatchEvent(new Event('change', { bubbles: true }));
    expect(edits.style).toHaveBeenLastCalledWith({ fill: '#2c40a0' }, false);
  });

  it('sudut per pojok dibuka dari isian Sudut, dan langsung tampil bila sudah berbeda', async () => {
    const { edits, props, user } = setup(inspected([box('a')], ['a']));
    const view = render(<StylePanel {...props} />);
    expect(screen.queryByRole('textbox', { name: 'Sudut kiri atas' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Atur sudut per pojok' }));
    const corner = screen.getByRole('textbox', { name: 'Sudut kiri bawah' });
    await user.clear(corner);
    await user.type(corner, '16{Enter}');
    expect(edits.style).toHaveBeenLastCalledWith({ corners: [0, 0, 0, 16] }, false);
    await user.click(screen.getByRole('button', { name: 'Atur sudut per pojok' }));
    const uneven = box('a', { customData: { lbFx: { corners: [8, 0, 0, 0] } } });
    view.rerender(<StylePanel {...props} inspection={inspected([uneven], ['a'])} />);
    expect(screen.getByRole('textbox', { name: 'Sudut kiri atas' })).toHaveValue('8');
  });

  it('tanpa pilihan: kisi dan garis bantu bisa dinyalakan', async () => {
    const { props, user } = setup(null);
    render(<StylePanel {...props} />);
    expect(screen.getByRole('switch', { name: 'Garis bantu' })).toBeChecked();
    await user.click(screen.getByRole('switch', { name: 'Kisi' }));
    expect(props.onBoard).toHaveBeenCalledWith({ grid: true });
  });

  it('lembar di HP: tab yang tidak berlaku tidak ditampilkan', async () => {
    const frame = box('F', { type: 'frame', name: 'HP' });
    const { props, user } = setup(inspected([frame], ['F']));
    const view = render(<StyleSheet {...props} name="HP" onClose={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Garis dan teks' })).toBeNull();
    view.rerender(
      <StyleSheet
        {...props}
        inspection={inspected([box('a')], ['a'])}
        name="Kotak"
        onClose={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Warna' }));
    expect(screen.getByRole('textbox', { name: 'Kode warna Isi' })).toHaveValue('E3F0FA');
  });

  it('komponen induk dinyalakan dengan sakelar, lalu menawarkan salinan', async () => {
    const { props, edits, user } = setup(inspected([box('a')], ['a']));
    const { rerender } = render(<StylePanel {...props} component={null} />);
    await user.click(screen.getByRole('switch', { name: 'Komponen induk' }));
    expect(edits.component).toHaveBeenLastCalledWith('make');
    const main = { id: 'k', kind: 'main', copies: 0, main: 'a', changed: false } as const;
    rerender(<StylePanel {...props} component={main} />);
    await user.click(screen.getByRole('button', { name: 'Tambah salinan' }));
    expect(edits.component).toHaveBeenLastCalledWith('add');
    rerender(<StylePanel {...props} component={{ ...main, copies: 3 }} />);
    expect(screen.getByText(/3 salinan ikut berubah/)).toBeInTheDocument();
  });

  it('salinan: bisa ke induknya, dilepas, dan disamakan hanya bila berbeda', async () => {
    const { props, edits, user } = setup(inspected([box('a')], ['a']));
    const copy = { id: 'k', kind: 'copy', copies: 1, main: 'b', changed: false } as const;
    const { rerender } = render(<StylePanel {...props} component={copy} />);
    expect(screen.queryByRole('button', { name: 'Samakan dengan induk' })).toBeNull();
    rerender(<StylePanel {...props} component={{ ...copy, changed: true }} />);
    for (const [name, action] of [
      ['Lihat induk', 'show'],
      ['Lepas', null],
      ['Samakan dengan induk', 'match'],
    ] as const) {
      await user.click(screen.getByRole('button', { name }));
      expect(edits.component).toHaveBeenLastCalledWith(action);
    }
  });

  it('beberapa bentuk bisa digabung; satu bentuk bisa diubah titiknya', async () => {
    const { props, edits, user } = setup(inspected([box('a')], ['a']));
    const { rerender } = render(
      <StylePanel {...props} shapes={{ path: null, combine: true, vector: false }} />,
    );
    for (const [name, op] of [
      ['Satukan', 'union'],
      ['Potong', 'subtract'],
      ['Irisan', 'intersect'],
      ['Kecualikan', 'exclude'],
    ] as const) {
      await user.click(screen.getByRole('button', { name }));
      expect(edits.combine).toHaveBeenLastCalledWith(op);
    }
    // Bentuk biasa: jarang diubah titiknya, jadi tombolnya di dalam Pengaturan lain.
    rerender(<StylePanel {...props} shapes={{ path: 'a', combine: false, vector: false }} />);
    expect(screen.queryByRole('button', { name: 'Ubah titik' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Pengaturan lain' }));
    await user.click(screen.getByRole('button', { name: 'Ubah titik' }));
    expect(edits.editPath).toHaveBeenLastCalledWith('a');
    rerender(<StylePanel {...props} shapes={{ path: 'a', combine: false, vector: true }} />);
    expect(screen.getAllByRole('button', { name: 'Ubah titik' })).toHaveLength(1);
  });
});
