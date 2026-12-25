import {
  simplifyStroke,
  type DesignComponentKind,
  type DesignIcons,
  type Stroke,
} from '@lazy-breaker/core';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  Heart,
  House,
  Image,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Pencil,
  Phone,
  Play,
  Plus,
  Search,
  Settings,
  Share2,
  ShoppingCart,
  Star,
  Trash2,
  User,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

/** Ikon untuk rancangan (06 §4.3); urutannya urutan tampil di panel. */
export const ICONS = {
  home: House,
  search: Search,
  user: User,
  users: Users,
  settings: Settings,
  bell: Bell,
  heart: Heart,
  star: Star,
  mail: Mail,
  chat: MessageCircle,
  phone: Phone,
  calendar: Calendar,
  clock: Clock,
  location: MapPin,
  camera: Camera,
  image: Image,
  play: Play,
  cart: ShoppingCart,
  payment: CreditCard,
  book: BookOpen,
  plus: Plus,
  check: Check,
  close: X,
  menu: Menu,
  back: ArrowLeft,
  next: ChevronRight,
  down: ChevronDown,
  share: Share2,
  edit: Pencil,
  trash: Trash2,
} as const satisfies Record<string, LucideIcon>;
export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

const SAMPLE_STEP = 0.1;
/** Meleset paling jauh 0,04 dari 24: tidak terlihat sampai diperbesar berkali-kali. */
const TOLERANCE = 0.04;

function sample(shape: SVGGeometryElement, from: number, to: number): Stroke {
  // Tepat di `from` masih terbaca sebagai ujung garis sebelumnya.
  const start = from === 0 ? 0 : from + 0.001;
  const steps = Math.max(1, Math.ceil((to - start) / SAMPLE_STEP));
  const points = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const { x, y } = shape.getPointAtLength(start + ((to - start) * i) / steps);
    return [x, y];
  });
  return simplifyStroke(points, TOLERANCE);
}

/** Satu `path` bisa berisi beberapa garis terpisah; tiap `M` memulai yang baru. */
function strokesOf(shape: SVGGeometryElement): Stroke[] {
  const parts = shape.getAttribute('d')?.match(/[Mm][^Mm]*/g);
  if (!parts) return [sample(shape, 0, shape.getTotalLength())];
  const probe = shape.cloneNode() as SVGGeometryElement;
  let from = 0;
  let path = '';
  return parts.map((part) => {
    path += part;
    probe.setAttribute('d', path);
    const to = probe.getTotalLength();
    const stroke = sample(probe, from, to);
    from = to;
    return stroke;
  });
}

/** Garis-garis ikon, dibaca dari gambar yang sama dengan yang tampil di panel. */
export function iconStrokes(name: IconName): Stroke[] {
  const host = document.createElement('div');
  // Panjang lingkaran dan garis hanya bisa diukur bila gambarnya terpasang di halaman.
  host.style.cssText = 'position:absolute;opacity:0;pointer-events:none';
  host.ariaHidden = 'true';
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(createElement(ICONS[name])));
  const strokes = [...host.querySelectorAll<SVGGeometryElement>('svg > *')].flatMap(strokesOf);
  root.unmount();
  host.remove();
  return strokes;
}

/** Ikon di dalam komponen; hanya yang dipakai `kind`, karena membacanya butuh menggambar dulu. */
export const designIcons = (kind: DesignComponentKind): DesignIcons => {
  const read = (owner: DesignComponentKind, name: IconName) =>
    kind === owner ? iconStrokes(name) : [];
  return {
    navbar: [
      read('navbar', 'home'),
      read('navbar', 'search'),
      read('navbar', 'bell'),
      read('navbar', 'user'),
    ],
    avatar: read('avatar', 'user'),
  };
};
