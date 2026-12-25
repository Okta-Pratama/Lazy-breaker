import type { AppState } from '@excalidraw/excalidraw/types';
import type { Inspection, StylePatch } from '@lazy-breaker/core';

/** Gaya untuk benda yang digambar berikutnya; Excalidraw menyimpannya di `currentItem*`. */
export interface NewItemStyle {
  style: Inspection['style'];
  round: boolean;
}

export const readNewItemStyle = (state: AppState): NewItemStyle => ({
  round: state.currentItemRoundness === 'round',
  style: {
    fill: state.currentItemBackgroundColor,
    stroke: state.currentItemStrokeColor,
    textColor: null,
    strokeWidth: state.currentItemStrokeWidth,
    strokeStyle: state.currentItemStrokeStyle,
    fillStyle: state.currentItemFillStyle,
    roughness: state.currentItemRoughness,
    opacity: state.currentItemOpacity,
    fontFamily: state.currentItemFontFamily,
    fontSize: state.currentItemFontSize,
    textAlign: state.currentItemTextAlign,
    curved: state.currentItemArrowType === 'elbow' ? null : state.currentItemArrowType === 'round',
    startArrowhead: state.currentItemStartArrowhead ?? 'none',
    endArrowhead: state.currentItemEndArrowhead ?? 'none',
  },
});

const arrowhead = (value: string) =>
  (value === 'none' ? null : value) as AppState['currentItemStartArrowhead'];

export function newItemPatch(patch: StylePatch): Partial<AppState> {
  const next: Partial<AppState> = {};
  if (patch.fill !== undefined) next.currentItemBackgroundColor = patch.fill;
  if (patch.stroke !== undefined) next.currentItemStrokeColor = patch.stroke;
  if (patch.strokeWidth !== undefined) next.currentItemStrokeWidth = patch.strokeWidth;
  if (patch.strokeStyle !== undefined)
    next.currentItemStrokeStyle = patch.strokeStyle as AppState['currentItemStrokeStyle'];
  if (patch.fillStyle !== undefined)
    next.currentItemFillStyle = patch.fillStyle as AppState['currentItemFillStyle'];
  if (patch.roughness !== undefined) next.currentItemRoughness = patch.roughness;
  if (patch.opacity !== undefined) next.currentItemOpacity = patch.opacity;
  if (patch.fontFamily !== undefined) next.currentItemFontFamily = patch.fontFamily;
  if (patch.fontSize !== undefined) next.currentItemFontSize = patch.fontSize;
  if (patch.textAlign !== undefined) next.currentItemTextAlign = patch.textAlign;
  if (patch.radius !== undefined) next.currentItemRoundness = patch.radius > 0 ? 'round' : 'sharp';
  if (patch.curved !== undefined) next.currentItemArrowType = patch.curved ? 'round' : 'sharp';
  if (patch.startArrowhead !== undefined)
    next.currentItemStartArrowhead = arrowhead(patch.startArrowhead);
  if (patch.endArrowhead !== undefined)
    next.currentItemEndArrowhead = arrowhead(patch.endArrowhead);
  return next;
}
