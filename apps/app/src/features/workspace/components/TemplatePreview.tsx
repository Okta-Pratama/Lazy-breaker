import { buildTemplate, type ElementSkeleton, type TemplateId } from '@lazy-breaker/core';
import { useMemo } from 'react';
import { useTemplateLabels } from '../lib/use-template-labels';

const PAD = 28;

function sizeOf(e: ElementSkeleton) {
  if (e.type !== 'text') return { width: e.width, height: e.height };
  const size = e.fontSize ?? 20;
  return { width: e.text.length * size * 0.5, height: size * 1.25 };
}

/** Garis abu pengganti tulisan: pada ukuran sekecil ini hurufnya tidak terbaca. */
function TextBar({
  x,
  y,
  width,
  strong,
}: {
  x: number;
  y: number;
  width: number;
  strong: boolean;
}) {
  return (
    <rect x={x} y={y - 6} width={width} height={12} rx={6} fill={strong ? '#6b7280' : '#c3c8cf'} />
  );
}

function Part({ e }: { e: ElementSkeleton }) {
  const { width, height } = sizeOf(e);
  if (e.type === 'text') return <TextBar x={e.x} y={e.y + height / 2} width={width} strong />;
  if (e.type === 'arrow' || e.type === 'line') {
    const [dx, dy] = e.points?.[1] ?? [width, height];
    return (
      <line x1={e.x} y1={e.y} x2={e.x + dx} y2={e.y + dy} stroke={e.strokeColor} strokeWidth={4} />
    );
  }
  const paint = { fill: e.backgroundColor, stroke: e.strokeColor, strokeWidth: 3 };
  const label = 'label' in e ? e.label : undefined;
  const bar = label ? Math.min(label.text.length * 8, width * 0.62) : 0;
  return (
    <>
      {e.type === 'ellipse' ? (
        <ellipse
          cx={e.x + width / 2}
          cy={e.y + height / 2}
          rx={width / 2}
          ry={height / 2}
          {...paint}
        />
      ) : (
        <rect x={e.x} y={e.y} width={width} height={height} rx={10} {...paint} />
      )}
      {label ? (
        <TextBar
          x={label.textAlign === 'left' ? e.x + 20 : e.x + (width - bar) / 2}
          y={label.verticalAlign === 'top' ? e.y + 28 : e.y + height / 2}
          width={bar}
          strong={label.strokeColor === '#1e1e1e'}
        />
      ) : null}
    </>
  );
}

/** Gambar kecil isi template, dari data yang sama dengan papannya, jadi selalu cocok. */
export function TemplatePreview({ id }: { id: TemplateId }) {
  const labels = useTemplateLabels();
  const { parts, viewBox } = useMemo(() => {
    const ids: string[] = [];
    const parts = buildTemplate(id, labels(id), () => String(ids.push(id)));
    if (parts.length === 0) return { parts, viewBox: '0 0 800 500' };
    const right = Math.max(...parts.map((e) => e.x + sizeOf(e).width));
    const bottom = Math.max(...parts.map((e) => e.y + sizeOf(e).height));
    return {
      parts,
      viewBox: [-PAD, -PAD, right + PAD * 2, bottom + PAD * 2].map(String).join(' '),
    };
  }, [id, labels]);
  return (
    <span className="flex aspect-[8/5] items-center justify-center overflow-hidden rounded-md border">
      <svg
        aria-hidden="true"
        viewBox={viewBox}
        className="size-full bg-white dark:hue-rotate-180 dark:invert-[0.9]"
      >
        {parts.map((e) => (
          <Part key={e.id} e={e} />
        ))}
      </svg>
    </span>
  );
}
