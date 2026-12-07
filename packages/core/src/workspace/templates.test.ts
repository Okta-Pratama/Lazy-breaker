import { describe, expect, it } from 'vitest';
import type { ArrowSkeleton, ElementSkeleton } from './skeleton';
import {
  buildTemplate,
  isTemplateId,
  TEMPLATE_IDS,
  TEMPLATE_LABEL_KEYS,
  type TemplateId,
  type TemplateLabels,
} from './templates';

function counter() {
  let n = 0;
  return () => `el-${String(++n)}`;
}

/** Label palsu: nilai = "<template>.<kunci>", supaya mudah dicari di hasil. */
function labelsFor<T extends TemplateId>(id: T): TemplateLabels<T> {
  return Object.fromEntries(
    TEMPLATE_LABEL_KEYS[id].map((key) => [key, `${id}.${key}`]),
  ) as TemplateLabels<T>;
}

function texts(elements: ElementSkeleton[]): string[] {
  return elements.flatMap((e) => {
    if (e.type === 'text') return [e.text];
    if ('label' in e && e.label) return [e.label.text];
    return [];
  });
}

describe('template whiteboard', () => {
  it('ada 6 template sesuai spesifikasi 06 §3', () => {
    expect(TEMPLATE_IDS).toEqual(['blank', 'cornell', 'mindmap', 'weekly', 'brainstorm', 'kanban']);
  });

  it('isTemplateId mengenali nilai kolom whiteboards.template', () => {
    expect(isTemplateId('cornell')).toBe(true);
    expect(isTemplateId('lain')).toBe(false);
    expect(isTemplateId(null)).toBe(false);
  });

  it('Kosong tidak punya elemen', () => {
    expect(buildTemplate('blank', labelsFor('blank'), counter())).toEqual([]);
  });

  it.each(TEMPLATE_IDS.filter((id) => id !== 'blank'))('%s: valid & memakai semua label', (id) => {
    const elements = buildTemplate(id, labelsFor(id), counter());
    expect(elements.length).toBeGreaterThan(0);

    const ids = elements.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);

    // Setiap label dari i18n muncul tepat di elemen (tidak ada teks hardcode yang terlewat).
    const shown = texts(elements);
    for (const key of TEMPLATE_LABEL_KEYS[id]) expect(shown).toContain(`${id}.${key}`);
    for (const text of shown) expect(text.startsWith(`${id}.`)).toBe(true);

    for (const e of elements) {
      if (e.type === 'arrow' || e.type === 'line') {
        if (e.start) expect(ids).toContain(e.start.id);
        if (e.end) expect(ids).toContain(e.end.id);
      }
      if (e.type === 'rectangle' || e.type === 'ellipse' || e.type === 'diamond') {
        expect(e.width).toBeGreaterThan(0);
        expect(e.height).toBeGreaterThan(0);
      }
    }
  });

  it('mind map: setiap cabang terhubung panah ke topik tengah', () => {
    const elements = buildTemplate('mindmap', labelsFor('mindmap'), counter());
    const center = elements.find((e) => e.type === 'ellipse');
    const arrows = elements.filter((e): e is ArrowSkeleton => e.type === 'arrow');
    expect(arrows).toHaveLength(4);
    for (const arrow of arrows) expect(arrow.start?.id).toBe(center?.id);
  });

  it('rencana mingguan: 7 kolom hari berurutan dari kiri ke kanan', () => {
    const elements = buildTemplate('weekly', labelsFor('weekly'), counter());
    const days = elements.filter((e) => e.type === 'rectangle');
    expect(days.map((d) => ('label' in d ? d.label?.text : ''))).toEqual(
      ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => `weekly.${d}`),
    );
    const xs = days.map((d) => d.x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
  });
});
