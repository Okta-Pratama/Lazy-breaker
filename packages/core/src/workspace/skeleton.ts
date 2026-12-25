/**
 * Kerangka elemen (data biasa) yang bentuknya cocok dengan `ExcalidrawElementSkeleton`. Core
 * tidak bergantung pada Excalidraw; aplikasi mengubahnya dengan `convertToExcalidrawElements`
 * (yang membuat teks terikat dari `label` dan mengikat panah lewat `start`/`end`).
 */
export interface SkeletonBase {
  id: string;
  x: number;
  y: number;
  groupIds?: string[];
  customData?: Record<string, unknown>;
  strokeColor?: string;
  backgroundColor?: string;
  fillStyle?: 'solid' | 'hachure' | 'cross-hatch';
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  strokeWidth?: number;
  /** 0 = garis lurus rapi, tanpa kesan coretan tangan. */
  roughness?: 0 | 1 | 2;
}

export interface LabelSkeleton {
  text: string;
  fontSize?: number;
  /** Id huruf Excalidraw; bawaannya tulisan tangan. */
  fontFamily?: number;
  textAlign?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  strokeColor?: string;
  groupIds?: string[];
}

export interface ShapeSkeleton extends SkeletonBase {
  type: 'rectangle' | 'ellipse' | 'diamond';
  width: number;
  height: number;
  /** `{ type: 3 }` = sudut membulat adaptif Excalidraw; `value` = radius terbesarnya (bawaan 32). */
  roundness?: { type: 3; value?: number } | null;
  label?: LabelSkeleton;
}

export interface TextSkeleton extends SkeletonBase {
  type: 'text';
  text: string;
  fontSize?: number;
  /** Id huruf Excalidraw; bawaannya tulisan tangan. */
  fontFamily?: number;
  textAlign?: 'left' | 'center' | 'right';
}

export interface ArrowSkeleton extends SkeletonBase {
  type: 'arrow' | 'line';
  width: number;
  height: number;
  points?: [number, number][];
  start?: { id: string };
  end?: { id: string };
  /** `null` = garis penghubung tanpa mata panah. */
  endArrowhead?: null;
}

export type ElementSkeleton = ShapeSkeleton | TextSkeleton | ArrowSkeleton;

/** Warna dari palet bawaan Excalidraw supaya tetap serasi dengan pilihan warna di editor. */
export const PALETTE = {
  stroke: '#1e1e1e',
  muted: '#868e96',
  gray: '#e9ecef',
  blue: '#a5d8ff',
  green: '#b2f2bb',
  yellow: '#ffec99',
  red: '#ffc9c9',
  violet: '#d0bfff',
} as const;
