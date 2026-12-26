import {
  LAYOUT_MAX,
  parseColor,
  toggleProjectColor,
  type AlignEdge,
  type ComponentReading,
  type Axis,
  type CombineOp,
  type Corners,
  type Gradient,
  type Inspection,
  type Layout,
  type LayoutReading,
  type Shadow,
  type ShapeReading,
  type StylePatch,
} from '@lazy-breaker/core';
import { Button, cn, Switch } from '@lazy-breaker/ui';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowDown,
  ArrowRight,
  Blend,
  ChevronDown,
  Minus,
  PenTool,
  Plus,
  RotateCw,
  Scan,
  SquareRoundCorner,
  SquaresExclude,
  SquaresIntersect,
  SquaresSubtract,
  SquaresUnite,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignStart,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Fragment, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { NewItemStyle } from '../lib/new-item-style';
import {
  CANVAS_TONE,
  Choices,
  ColorField,
  Field,
  FieldButton,
  LiveInput,
  NumberField,
  StrokeSample,
} from './StyleFields';

export interface StyleEdits {
  move: (to: { x?: number; y?: number }) => void;
  resize: (size: { width?: number; height?: number }) => void;
  rotate: (degrees: number) => void;
  align: (edge: AlignEdge) => void;
  distribute: (axis: Axis) => void;
  /** `null` = matikan. */
  arrange: (patch: Partial<Layout> | null) => void;
  /** Komponen induk dan salinannya; `null` = lepas atau matikan. */
  component: (action: 'make' | 'add' | 'show' | 'match' | null) => void;
  combine: (op: CombineOp) => void;
  editPath: (id: string) => void;
  /** `live` = masih digeser; satu langkah urungkan baru dicatat saat dilepas. */
  style: (patch: StylePatch, live: boolean) => void;
  colors: (next: string[]) => void;
}

const EDGES: [AlignEdge, LucideIcon][] = [
  ['left', AlignStartVertical],
  ['center', AlignCenterVertical],
  ['right', AlignEndVertical],
  ['top', AlignStartHorizontal],
  ['middle', AlignCenterHorizontal],
  ['bottom', AlignEndHorizontal],
];
const LAYOUT_ALIGNS: Record<Layout['dir'], [Layout['align'], LucideIcon][]> = {
  row: [
    ['start', AlignStartHorizontal],
    ['center', AlignCenterHorizontal],
    ['end', AlignEndHorizontal],
  ],
  column: [
    ['start', AlignStartVertical],
    ['center', AlignCenterVertical],
    ['end', AlignEndVertical],
  ],
};
const COMBINES: [CombineOp, LucideIcon][] = [
  ['union', SquaresUnite],
  ['subtract', SquaresSubtract],
  ['intersect', SquaresIntersect],
  ['exclude', SquaresExclude],
];
/** Tulisan tangan, rapi, dan kode: id huruf Excalidraw. */
const FONTS: [number, 'hand' | 'neat' | 'code', string][] = [
  [5, 'hand', 'Excalifont'],
  [6, 'neat', 'Nunito'],
  [8, 'code', 'Comic Shanns'],
];
const SKETCHES: (0 | 1 | 2)[] = [0, 1, 2];
const ARROWHEADS = ['none', 'arrow', 'triangle', 'circle', 'bar'] as const;
const TARGETS = ['fill', 'gradientTo', 'stroke', 'textColor', 'shadowColor'] as const;
type Target = (typeof TARGETS)[number];

/** Awal gradasi untuk benda yang belum berwarna. */
const SKY = '#e3f0fa';
const NEW_GRADIENT: Gradient = { to: '#8ec5e8', angle: 135 };
const NEW_SHADOW: Shadow = { x: 0, y: 4, blur: 12, color: '#000000', opacity: 20 };
/** Urutan tampil, letaknya di `Corners`, dan arah ikonnya. */
const CORNERS = [
  ['topLeft', 0, '-rotate-90'],
  ['topRight', 1, ''],
  ['bottomLeft', 3, 'rotate-180'],
  ['bottomRight', 2, 'rotate-90'],
] as const;

export interface BoardAids {
  grid: boolean;
  guides: boolean;
}

export interface StylePanelProps {
  /** `null` = tidak ada yang dipilih; yang diatur gaya untuk benda berikutnya. */
  inspection: Inspection | null;
  /** Susunan pilihan ini; `null` = tidak bisa disusun. */
  layout: LayoutReading | null;
  /** Letaknya ditentukan susunan induknya. */
  arranged: boolean;
  /** `null` = bukan komponen; `undefined` = tidak bisa dijadikan komponen. */
  component: ComponentReading | null | undefined;
  shapes: (ShapeReading & { vector: boolean }) | null;
  newItem: NewItemStyle;
  colors: string[];
  edits: StyleEdits;
  board: BoardAids;
  onBoard: (patch: Partial<BoardAids>) => void;
}

/** Bagian-bagian panel Gaya; di laptop tampil berurutan, di HP dibagi tiga tab. */
function useSections({
  inspection,
  layout,
  arranged,
  component,
  shapes,
  newItem,
  colors,
  edits,
  board,
  onBoard,
  tall,
}: StylePanelProps & { tall: boolean }) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<Target>('fill');
  const style = inspection?.style ?? newItem.style;
  const [split, setSplit] = useState(false);
  const label = (key: Target) => t(`workspace.style.${key}`);
  const set = (patch: StylePatch, live = false) => edits.style(patch, live);

  const gradient = inspection?.gradient ?? null;
  const shadow = inspection?.shadow ?? null;
  const corners = inspection?.corners ?? null;
  const fades = gradient !== null && gradient !== 'none' && gradient !== 'mixed';
  const drops = shadow !== null && shadow !== 'none' && shadow !== 'mixed';
  const values: Record<Target, string | null> = {
    fill: style.fill,
    gradientTo: fades ? gradient.to : null,
    stroke: style.stroke,
    textColor: style.textColor,
    shadowColor: drops ? shadow.color : null,
  };
  const paintWith = (key: Target, value: string, live = false) => {
    const off = value === 'transparent';
    if (key === 'gradientTo') {
      if (fades) set({ gradient: off ? null : { ...gradient, to: value } }, live);
    } else if (key === 'shadowColor') {
      if (drops) set({ shadow: off ? null : { ...shadow, color: value } }, live);
    } else set({ [key]: value }, live);
  };
  const targets = TARGETS.filter((key) => values[key] !== null);
  const target = targets.includes(picked) ? picked : targets[0];
  const current = target ? values[target] : null;
  const color = current && current !== 'mixed' ? (parseColor(current) ?? null) : null;
  const saved = color !== null && colors.includes(color);

  const each = corners === 'mixed' ? null : corners;
  /** Sudut yang sudah berbeda selalu dirinci; angkanya tidak bisa diwakili satu isian. */
  const showCorners = each !== null && (split || inspection?.radius === 'mixed');
  const geometry = inspection ? (
    <Field
      title={t('workspace.style.geometry')}
      note={
        inspection.count > 1 && !tall
          ? t('workspace.style.selected', { count: inspection.count })
          : undefined
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {(arranged ? [] : (['x', 'y'] as const)).map((key) => (
          <NumberField
            key={key}
            tall={tall}
            prefix={key.toUpperCase()}
            label={t(`workspace.style.${key}`)}
            value={inspection.box[key]}
            onChange={(value) => edits.move({ [key]: value })}
          />
        ))}
        {(['width', 'height'] as const).map((key) => (
          <NumberField
            key={key}
            tall={tall}
            min={1}
            prefix={t(`workspace.style.${key}Short`)}
            label={t(`workspace.style.${key}`)}
            value={inspection.box[key]}
            disabled={!inspection.sizable[key]}
            onChange={(value) => edits.resize({ [key]: value })}
          />
        ))}
        {inspection.angle !== null ? (
          <NumberField
            tall={tall}
            prefix={<RotateCw />}
            suffix="°"
            label={t('workspace.style.angle')}
            value={inspection.angle}
            onChange={edits.rotate}
          />
        ) : null}
        {inspection.radius !== null ? (
          <NumberField
            tall={tall}
            min={0}
            prefix={<SquareRoundCorner />}
            label={t('workspace.style.radius')}
            value={inspection.radius}
            trailing={
              each !== null && inspection.radius !== 'mixed' ? (
                <FieldButton
                  label={t('workspace.style.eachCorner')}
                  pressed={showCorners}
                  onClick={() => setSplit(!showCorners)}
                >
                  <Scan aria-hidden="true" />
                </FieldButton>
              ) : undefined
            }
            onChange={(radius) => set({ radius })}
          />
        ) : null}
        {showCorners
          ? CORNERS.map(([key, at, turn]) => (
              <NumberField
                key={key}
                tall={tall}
                min={0}
                prefix={<SquareRoundCorner className={turn} />}
                label={t(`workspace.style.corners.${key}`)}
                value={each[at]}
                onChange={(value) => {
                  const next: Corners = [...each];
                  next[at] = value;
                  set({ corners: next });
                }}
              />
            ))
          : null}
      </div>
      {arranged ? (
        <p className="text-xs text-muted-foreground">{t('workspace.style.arrange.held')}</p>
      ) : null}
    </Field>
  ) : null;

  const many = inspection !== null && inspection.count > 1;
  const align =
    inspection && !arranged && (many || inspection.frameId) ? (
      <Field title={t(many ? 'workspace.style.align' : 'workspace.style.alignToFrame')}>
        <div className="flex divide-x overflow-hidden rounded-md border border-input bg-card">
          {EDGES.map(([edge, Icon]) => (
            <button
              key={edge}
              type="button"
              aria-label={t(`workspace.style.edges.${edge}`)}
              title={t(`workspace.style.edges.${edge}`)}
              onClick={() => edits.align(edge)}
              className={cn(
                'grid flex-1 place-items-center text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                tall ? 'h-11' : 'h-9',
              )}
            >
              <Icon aria-hidden="true" strokeWidth={1.75} className="size-4" />
            </button>
          ))}
        </div>
        {inspection.count > 2 ? (
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['horizontal', AlignHorizontalDistributeCenter],
                ['vertical', AlignVerticalDistributeCenter],
              ] as const
            ).map(([axis, Icon]) => (
              <Button
                key={axis}
                variant="outline"
                size="sm"
                className={cn('px-2 font-normal', !tall && 'min-h-9 py-1')}
                onClick={() => edits.distribute(axis)}
              >
                <Icon aria-hidden="true" strokeWidth={1.75} />
                {t(`workspace.style.spacing.${axis}`)}
              </Button>
            ))}
          </div>
        ) : null}
      </Field>
    ) : null;

  const flow = layout?.layout ?? null;
  const arrange = layout ? (
    <Field
      title={t('workspace.style.arrange.title')}
      action={
        <Switch
          aria-label={t('workspace.style.arrange.title')}
          checked={flow !== null}
          onCheckedChange={(on) => edits.arrange(on ? {} : null)}
        />
      }
    >
      {flow ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Choices
              tall={tall}
              label={t('workspace.style.arrange.dir')}
              value={flow.dir}
              choices={(
                [
                  ['row', ArrowRight],
                  ['column', ArrowDown],
                ] as const
              ).map(([value, Icon]) => ({
                value,
                label: t(`workspace.style.arrange.${value}`),
                view: <Icon aria-hidden="true" />,
              }))}
              onChange={(dir) => edits.arrange({ dir })}
            />
            <Choices
              tall={tall}
              label={t('workspace.style.arrange.align')}
              value={flow.align}
              choices={LAYOUT_ALIGNS[flow.dir].map(([value, Icon]) => ({
                value,
                label: t(`workspace.style.arrange.aligns.${flow.dir}.${value}`),
                view: <Icon aria-hidden="true" />,
              }))}
              onChange={(next) => edits.arrange({ align: next })}
            />
            {(layout.padded ? (['gap', 'pad'] as const) : (['gap'] as const)).map((key) => (
              <NumberField
                key={key}
                tall={tall}
                min={0}
                prefix={t(`workspace.style.arrange.${key}`)}
                label={t(`workspace.style.arrange.${key}Label`)}
                value={flow[key]}
                onChange={(value) => edits.arrange({ [key]: Math.min(value, LAYOUT_MAX) })}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t('workspace.style.arrange.locked')}</p>
        </>
      ) : null}
    </Field>
  ) : null;

  const pathId = shapes?.path;
  const points = pathId ? (
    <Button
      variant="outline"
      size="sm"
      className={cn('w-full px-2 font-normal', !tall && 'min-h-9 py-1')}
      onClick={() => edits.editPath(pathId)}
    >
      <PenTool aria-hidden="true" strokeWidth={1.75} />
      {t('workspace.style.shape.edit')}
    </Button>
  ) : null;
  const combine = shapes?.combine ? (
    <Field title={t('workspace.style.shape.title')}>
      <div className="grid grid-cols-2 gap-2">
        {COMBINES.map(([op, Icon]) => (
          <Button
            key={op}
            variant="outline"
            size="sm"
            className={cn('justify-start px-2 font-normal', !tall && 'min-h-9 py-1')}
            onClick={() => edits.combine(op)}
          >
            <Icon aria-hidden="true" strokeWidth={1.75} />
            {t(`workspace.style.shape.${op}`)}
          </Button>
        ))}
      </div>
    </Field>
  ) : null;

  const buttonSize = cn('px-2 font-normal', !tall && 'min-h-9 py-1');
  const master =
    component === undefined ? null : component?.kind === 'copy' ? (
      <Field title={t('workspace.style.component.copyTitle')}>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            className={buttonSize}
            onClick={() => edits.component('show')}
          >
            {t('workspace.style.component.show')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className={buttonSize}
            onClick={() => edits.component(null)}
          >
            {t('workspace.style.component.release')}
          </Button>
          {component.changed ? (
            <Button
              variant="outline"
              size="sm"
              className={cn(buttonSize, 'col-span-2')}
              onClick={() => edits.component('match')}
            >
              {t('workspace.style.component.match')}
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">{t('workspace.style.component.copyNote')}</p>
      </Field>
    ) : (
      <Field
        title={t('workspace.style.component.title')}
        action={
          <Switch
            aria-label={t('workspace.style.component.title')}
            checked={component !== null}
            onCheckedChange={(on) => edits.component(on ? 'make' : null)}
          />
        }
      >
        {component ? (
          <>
            <Button
              variant="outline"
              size="sm"
              className={buttonSize}
              onClick={() => edits.component('add')}
            >
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('workspace.style.component.add')}
            </Button>
            <p className="text-xs text-muted-foreground">
              {component.copies > 0
                ? t('workspace.style.component.copies', { count: component.copies })
                : t('workspace.style.component.none')}
            </p>
          </>
        ) : null}
      </Field>
    );

  const paint =
    targets.length > 0 ? (
      <>
        <Field title={t('workspace.style.color')}>
          {targets
            .filter((key) => key !== 'shadowColor')
            .map((key) => (
              <Fragment key={key}>
                <ColorField
                  tall={tall}
                  label={label(key)}
                  value={values[key]}
                  active={key === target}
                  clearable={key !== 'textColor'}
                  clearLabel={
                    key === 'gradientTo' ? t('workspace.style.removeGradient') : undefined
                  }
                  swatch={
                    key === 'fill' && fades && style.fill
                      ? `linear-gradient(${String(gradient.angle)}deg, ${style.fill}, ${gradient.to})`
                      : undefined
                  }
                  trailing={
                    key === 'fill' && gradient !== null && !fades ? (
                      <FieldButton
                        label={t('workspace.style.addGradient')}
                        pressed={false}
                        onClick={() => {
                          setPicked('gradientTo');
                          set({
                            gradient: NEW_GRADIENT,
                            ...(style.fill === 'transparent' ? { fill: SKY } : {}),
                          });
                        }}
                      >
                        <Blend aria-hidden="true" />
                      </FieldButton>
                    ) : undefined
                  }
                  onActivate={() => setPicked(key)}
                  onChange={(value, live) => paintWith(key, value, live)}
                />
                {key === 'gradientTo' && fades ? (
                  <NumberField
                    tall={tall}
                    prefix={t('workspace.style.direction')}
                    suffix="°"
                    label={t('workspace.style.gradientAngle')}
                    value={gradient.angle}
                    onChange={(angle) =>
                      set({ gradient: { ...gradient, angle: ((angle % 360) + 360) % 360 } })
                    }
                  />
                ) : null}
              </Fragment>
            ))}
        </Field>
        <Field
          title={t('workspace.style.palette')}
          note={
            target && targets.length > 1
              ? t('workspace.style.paletteFor', { name: label(target).toLowerCase() })
              : undefined
          }
        >
          <div className="flex flex-wrap gap-2">
            {colors.map((value) => (
              <button
                key={value}
                type="button"
                aria-label={t('workspace.style.use', { color: value.slice(1).toUpperCase() })}
                aria-pressed={value === color}
                onClick={() => target && paintWith(target, value)}
                className={cn(
                  'rounded-md outline-none ring-offset-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-ring',
                  tall ? 'size-9' : 'size-7',
                )}
              >
                <span
                  className={cn(
                    'block size-full rounded-md border border-foreground/20',
                    CANVAS_TONE,
                  )}
                  style={{ backgroundColor: value }}
                />
              </button>
            ))}
            <button
              type="button"
              disabled={color === null}
              aria-label={t(saved ? 'workspace.style.forget' : 'workspace.style.keep')}
              title={t(saved ? 'workspace.style.forget' : 'workspace.style.keep')}
              onClick={() => color && edits.colors(toggleProjectColor(colors, color))}
              className={cn(
                'grid place-items-center rounded-md border border-dashed border-muted-foreground/50 text-muted-foreground outline-none hover:border-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
                tall ? 'size-9' : 'size-7',
              )}
            >
              {saved ? (
                <Minus aria-hidden="true" strokeWidth={1.75} className="size-4" />
              ) : (
                <Plus aria-hidden="true" strokeWidth={1.75} className="size-4" />
              )}
            </button>
          </div>
        </Field>
      </>
    ) : null;

  const stroke =
    style.strokeWidth !== null ? (
      <Field title={t('workspace.style.stroke')}>
        <div className="grid grid-cols-2 gap-2">
          <Choices
            tall={tall}
            label={t('workspace.style.strokeWidth')}
            value={style.strokeWidth}
            choices={[1, 2, 4].map((value) => ({
              value,
              label: t(`workspace.style.widths.${value as 1 | 2 | 4}`),
              view: <StrokeSample width={value} />,
            }))}
            onChange={(strokeWidth) => set({ strokeWidth })}
          />
          {style.strokeStyle !== null ? (
            <Choices
              tall={tall}
              label={t('workspace.style.strokeStyle')}
              value={style.strokeStyle}
              choices={(
                [
                  ['solid', undefined],
                  ['dashed', '4 4'],
                  ['dotted', '0.1 4'],
                ] as const
              ).map(([value, dash]) => ({
                value,
                label: t(`workspace.style.strokes.${value}`),
                view: <StrokeSample width={1.75} {...(dash ? { dash } : {})} />,
              }))}
              onChange={(strokeStyle) => set({ strokeStyle })}
            />
          ) : null}
        </div>
      </Field>
    ) : null;

  const shade =
    shadow !== null ? (
      <Field title={t('workspace.style.shadow')}>
        {drops ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              {(['y', 'blur', 'x', 'opacity'] as const).map((key) => (
                <NumberField
                  key={key}
                  tall={tall}
                  {...(key === 'blur' || key === 'opacity' ? { min: 0 } : {})}
                  {...(key === 'opacity' ? { suffix: '%' } : {})}
                  prefix={t(`workspace.style.shadows.${key}`)}
                  label={t(`workspace.style.shadowLabels.${key}`)}
                  value={shadow[key]}
                  onChange={(value) =>
                    set({
                      shadow: {
                        ...shadow,
                        [key]: key === 'opacity' ? Math.min(100, value) : value,
                      },
                    })
                  }
                />
              ))}
            </div>
            <ColorField
              tall={tall}
              label={t('workspace.style.shadowColor')}
              value={shadow.color}
              active={target === 'shadowColor'}
              clearable
              clearLabel={t('workspace.style.removeShadow')}
              onActivate={() => setPicked('shadowColor')}
              onChange={(value, live) => paintWith('shadowColor', value, live)}
            />
          </>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className={cn('font-normal', !tall && 'min-h-9 py-1')}
            onClick={() => set({ shadow: NEW_SHADOW })}
          >
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t(shadow === 'mixed' ? 'workspace.style.sameShadow' : 'workspace.style.addShadow')}
          </Button>
        )}
      </Field>
    ) : null;

  const opacity =
    style.opacity !== null ? (
      <Field title={t('workspace.style.opacity')}>
        <div className="flex items-center gap-3">
          <LiveInput
            type="range"
            min={0}
            max={100}
            step={5}
            label={t('workspace.style.opacity')}
            value={String(style.opacity === 'mixed' ? 100 : style.opacity)}
            onChange={(value, live) => set({ opacity: Number(value) }, live)}
            className={cn('min-w-0 flex-1 accent-ring', tall ? 'h-11' : 'h-6')}
          />
          <span className="w-10 text-right text-sm tabular-nums">
            {style.opacity === 'mixed' ? '–' : `${String(style.opacity)}%`}
          </span>
        </div>
      </Field>
    ) : null;

  const font = style.fontSize !== null || style.fontFamily !== null;
  const text = font ? (
    <Field title={t('workspace.style.text')}>
      <Choices
        tall={tall}
        label={t('workspace.style.font')}
        value={style.fontFamily}
        choices={FONTS.map(([value, name, family]) => ({
          value,
          label: t(`workspace.style.fonts.${name}`),
          view: <span style={{ fontFamily: family }}>{t(`workspace.style.fonts.${name}`)}</span>,
        }))}
        onChange={(fontFamily) => set({ fontFamily })}
      />
      <div className="grid grid-cols-2 gap-2">
        <NumberField
          tall={tall}
          min={4}
          prefix={t('workspace.style.fontSizeShort')}
          label={t('workspace.style.fontSize')}
          value={style.fontSize}
          onChange={(fontSize) => set({ fontSize })}
        />
        <Choices
          tall={tall}
          label={t('workspace.style.textAlign')}
          value={style.textAlign}
          choices={[
            { value: 'left', label: t('workspace.style.aligns.left'), view: <TextAlignStart /> },
            {
              value: 'center',
              label: t('workspace.style.aligns.center'),
              view: <TextAlignCenter />,
            },
            { value: 'right', label: t('workspace.style.aligns.right'), view: <TextAlignEnd /> },
          ]}
          onChange={(textAlign) => set({ textAlign })}
        />
      </div>
    </Field>
  ) : null;

  const arrow =
    style.curved !== null || style.endArrowhead !== null ? (
      <Field title={t('workspace.style.line')}>
        {style.curved !== null ? (
          <Choices
            tall={tall}
            label={t('workspace.style.line')}
            value={style.curved}
            choices={[
              {
                value: false,
                label: t('workspace.style.straight'),
                view: t('workspace.style.straight'),
              },
              {
                value: true,
                label: t('workspace.style.curved'),
                view: t('workspace.style.curved'),
              },
            ]}
            onChange={(curved) => set({ curved })}
          />
        ) : null}
        {style.endArrowhead !== null ? (
          <div className="grid grid-cols-2 gap-2">
            {(['startArrowhead', 'endArrowhead'] as const).map((key) => (
              <label
                key={key}
                className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground"
              >
                {t(`workspace.style.${key}`)}
                <select
                  value={style[key] ?? 'none'}
                  onChange={(e) => set({ [key]: e.target.value })}
                  className={cn(
                    'min-w-0 rounded-md border border-input bg-card px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    tall ? 'h-11' : 'h-9',
                  )}
                >
                  {ARROWHEADS.map((value) => (
                    <option key={value} value={value}>
                      {t(`workspace.style.arrowheads.${value}`)}
                    </option>
                  ))}
                  {/* Ujung lain dari Excalidraw tetap disebut, supaya tidak tampak seperti "Tidak ada". */}
                  {style[key] !== null &&
                  !(ARROWHEADS as readonly string[]).includes(style[key]) ? (
                    <option value={style[key]}>
                      {t(
                        style[key] === 'mixed'
                          ? 'workspace.style.mixed'
                          : 'workspace.style.arrowheads.other',
                      )}
                    </option>
                  ) : null}
                </select>
              </label>
            ))}
          </div>
        ) : null}
      </Field>
    ) : null;

  const newCorners = inspection ? null : (
    <Field title={t('workspace.style.radius')}>
      <Choices
        tall={tall}
        label={t('workspace.style.radius')}
        value={newItem.round}
        choices={[
          { value: false, label: t('workspace.style.sharp'), view: t('workspace.style.sharp') },
          { value: true, label: t('workspace.style.round'), view: t('workspace.style.round') },
        ]}
        onChange={(round) => set({ radius: round ? 1 : 0 })}
      />
    </Field>
  );

  const sketch = (
    <>
      {style.roughness !== null ? (
        <Field title={t('workspace.style.roughness')}>
          <Choices
            tall={tall}
            label={t('workspace.style.roughness')}
            value={style.roughness}
            choices={SKETCHES.map((value) => ({
              value,
              label: t(`workspace.style.sketches.${value}`),
              view: t(`workspace.style.sketches.${value}`),
            }))}
            onChange={(roughness) => set({ roughness })}
          />
        </Field>
      ) : null}
      {style.fillStyle !== null ? (
        <Field title={t('workspace.style.fillStyle')}>
          <Choices
            tall={tall}
            label={t('workspace.style.fillStyle')}
            value={style.fillStyle}
            choices={(['solid', 'hachure', 'cross-hatch'] as const).map((value) => ({
              value,
              label: t(`workspace.style.fills.${value}`),
              view: t(`workspace.style.fills.${value}`),
            }))}
            onChange={(fillStyle) => set({ fillStyle })}
          />
        </Field>
      ) : null}
    </>
  );
  const aids = inspection ? null : (
    <Field title={t('workspace.style.board')}>
      <div className="flex flex-col">
        {(['grid', 'guides'] as const).map((key) => (
          <label key={key} className="flex items-center justify-between gap-3 text-sm">
            {t(`workspace.style.aids.${key}`)}
            <Switch checked={board[key]} onCheckedChange={(on) => onBoard({ [key]: on })} />
          </label>
        ))}
      </div>
    </Field>
  );
  const hasSketch = style.roughness !== null || style.fillStyle !== null;
  /** Hanya teks atau hanya panah: setelannya langsung terlihat, tidak masuk "Pengaturan lain". */
  const textFirst = inspection !== null && style.strokeWidth === null;
  const arrowFirst = inspection !== null && style.fill === null;
  return {
    geometry,
    align,
    arrange,
    master,
    combine,
    points,
    pathFirst: shapes?.vector === true,
    paint,
    stroke,
    shade,
    opacity,
    text,
    arrow,
    corners: newCorners,
    aids,
    sketch: hasSketch ? sketch : null,
    textFirst,
    arrowFirst,
  };
}

const Intro = () => {
  const { t } = useTranslation();
  return <p className="text-sm text-muted-foreground">{t('workspace.style.newItem')}</p>;
};

/** Isi tab Gaya di panel kanan (06 §4.5). */
export function StylePanel(props: StylePanelProps) {
  const { t } = useTranslation();
  const [more, setMore] = useState(false);
  const s = useSections({ ...props, tall: false });
  const rest = [
    s.textFirst ? null : s.text,
    s.arrowFirst ? null : s.arrow,
    s.corners,
    s.sketch,
    s.pathFirst ? null : s.points,
  ].filter(Boolean);
  return (
    <div className="flex flex-col gap-4">
      {props.inspection ? null : <Intro />}
      {s.geometry}
      {s.pathFirst ? s.points : null}
      {s.align}
      {s.combine}
      {s.arrange}
      {s.master}
      {s.textFirst ? s.text : null}
      {s.arrowFirst ? s.arrow : null}
      {s.paint}
      {s.stroke}
      {s.shade}
      {s.opacity}
      {s.aids}
      {rest.length > 0 ? (
        <div className="border-t pt-2">
          <button
            type="button"
            aria-expanded={more}
            onClick={() => setMore(!more)}
            className="flex h-9 w-full items-center justify-between rounded-md text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t('workspace.style.more')}
            <ChevronDown
              aria-hidden="true"
              strokeWidth={1.75}
              className={cn(
                'size-4 text-muted-foreground transition-transform',
                more && 'rotate-180',
              )}
            />
          </button>
          {more ? (
            <div className="flex flex-col gap-4 pt-2">
              {s.textFirst ? null : s.text}
              {s.arrowFirst ? null : s.arrow}
              {s.corners}
              {s.sketch}
              {s.pathFirst ? null : s.points}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const TABS = ['size', 'color', 'line'] as const;

/** Di HP: lembar yang menutup separuh bawah kanvas, supaya hasilnya langsung terlihat. */
export function StyleSheet({
  name,
  onClose,
  ...props
}: StylePanelProps & { name: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<(typeof TABS)[number]>(props.inspection ? 'size' : 'color');
  const s = useSections({ ...props, tall: true });
  const contents: Record<(typeof TABS)[number], ReactNode> = {
    size:
      s.geometry || s.align ? (
        <>
          {s.geometry}
          {s.pathFirst ? s.points : null}
          {s.align}
          {s.combine}
          {s.arrange}
          {s.master}
          {s.pathFirst ? null : s.points}
        </>
      ) : (
        s.aids
      ),
    color:
      s.paint || s.opacity ? (
        <>
          {s.paint}
          {s.shade}
          {s.opacity}
        </>
      ) : null,
    line:
      s.text || s.stroke || s.arrow || s.corners || s.sketch ? (
        <>
          {s.text}
          {s.stroke}
          {s.arrow}
          {s.corners}
          {s.sketch}
        </>
      ) : null,
  };
  const tabs = TABS.filter((key) => contents[key] !== null);
  const shown = tabs.includes(tab) ? tab : (tabs[0] ?? 'line');
  return (
    <CanvasSheet
      label={t('workspace.style.title')}
      title={name ?? t('workspace.style.newTitle')}
      closeLabel={t('workspace.style.close')}
      onClose={onClose}
    >
      <PanelTabs
        value={shown}
        tabs={tabs.map((key) => ({
          key,
          label: t(
            key === 'size' && s.aids ? 'workspace.style.board' : `workspace.style.tabs.${key}`,
          ),
        }))}
        onChange={setTab}
      />
      <CanvasSheetBody>{contents[shown]}</CanvasSheetBody>
    </CanvasSheet>
  );
}

/** Lembar yang menempel di bawah kanvas tanpa menutupi separuh atasnya. */
export function CanvasSheet({
  label,
  title,
  closeLabel,
  onClose,
  children,
}: {
  label: string;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <aside
      aria-label={label}
      className="absolute inset-x-0 bottom-0 z-20 flex h-[54%] animate-in flex-col gap-3 rounded-t-xl border-t bg-popover px-4 pt-1 shadow-lg duration-200 slide-in-from-bottom sm:right-3 sm:left-auto sm:w-88 sm:border-x"
    >
      <div className="flex shrink-0 items-center">
        <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{title}</h2>
        <Button
          variant="ghost"
          size="icon"
          className="-mr-2"
          aria-label={closeLabel}
          onClick={onClose}
        >
          <X aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </div>
      {children}
    </aside>
  );
}

export const CanvasSheetBody = ({ children }: { children: ReactNode }) => (
  <div className="-mx-4 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
    <div className="flex flex-col gap-4">{children}</div>
  </div>
);

export function PanelTabs<K extends string>({
  value,
  tabs,
  onChange,
}: {
  value: K;
  tabs: { key: K; label: string }[];
  onChange: (key: K) => void;
}) {
  return (
    <div role="group" className="flex shrink-0 rounded-md bg-secondary p-0.75">
      {tabs.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className="h-8 min-w-0 flex-auto truncate rounded px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-card aria-pressed:font-medium aria-pressed:text-foreground max-lg:h-10"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
