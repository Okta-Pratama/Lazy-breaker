import { Button, cn, Menu, MenuContent, MenuItem, MenuTrigger } from '@lazy-breaker/ui';
import type { Editor } from '@tiptap/core';
import {
  Bold,
  Eraser,
  Heading,
  Image as ImageIcon,
  ListChecks,
  Pencil,
  Shapes,
  Sigma,
  Table,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import type { PenTool } from '../lib/book-context';

const noop = () => () => undefined;

/** Ikut berubah saat kursor pindah, supaya tombol yang menyala selalu benar. */
function useEditorState(editor: Editor | null) {
  return useSyncExternalStore(
    editor
      ? (onChange) => {
          editor.on('transaction', onChange);
          return () => editor.off('transaction', onChange);
        }
      : noop,
    () => (editor && !editor.isDestroyed ? editor.state : null),
  );
}

export function BookToolbar({
  editor,
  withEditor,
  pen,
  setPen,
  canUndo,
  onUndo,
  onFormula,
  onImage,
  onBoard,
  className,
}: {
  editor: Editor | null;
  /** Jalankan pada kotak yang sedang ditulis, atau tulisan utama halaman ini. */
  withEditor: (run: (editor: Editor) => void) => void;
  pen: PenTool | null;
  setPen: (tool: PenTool | null) => void;
  canUndo: boolean;
  onUndo: () => void;
  onFormula: () => void;
  onImage: () => void;
  onBoard: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const state = useEditorState(editor);
  const on = (name: string, attrs?: Record<string, unknown>) =>
    state !== null && editor !== null && editor.isActive(name, attrs);

  const undo = (
    <Tool icon={Undo2} label={t('notebooks.tools.undo')} disabled={!canUndo} onClick={onUndo} />
  );
  if (pen !== null) {
    return (
      <div
        role="toolbar"
        aria-label={t('notebooks.tools.pen')}
        className={cn('flex items-center', className)}
      >
        {(['ink', 'sky'] as const).map((color) => (
          <Tool
            key={color}
            icon={Pencil}
            label={t(`notebooks.tools.${color}`)}
            pressed={pen === color}
            className={color === 'sky' ? 'text-sky hover:text-sky' : undefined}
            onClick={() => setPen(color)}
          />
        ))}
        <Tool
          icon={Eraser}
          label={t('notebooks.tools.erase')}
          pressed={pen === 'erase'}
          onClick={() => setPen('erase')}
        />
        {undo}
        <Button size="sm" className="ml-auto lg:ml-3" onClick={() => setPen(null)}>
          {t('notebooks.tools.done')}
        </Button>
      </div>
    );
  }

  const styles = [
    {
      key: 'text',
      active: on('paragraph'),
      run: (e: Editor) => e.chain().focus().setParagraph().run(),
    },
    ...([1, 2] as const).map((level) => ({
      key: `h${level}`,
      active: on('heading', { level }),
      run: (e: Editor) => e.chain().focus().setHeading({ level }).run(),
    })),
    {
      key: 'bullets',
      active: on('bulletList'),
      run: (e: Editor) => e.chain().focus().toggleBulletList().run(),
    },
    {
      key: 'numbers',
      active: on('orderedList'),
      run: (e: Editor) => e.chain().focus().toggleOrderedList().run(),
    },
    {
      key: 'code',
      active: on('codeBlock'),
      run: (e: Editor) => e.chain().focus().toggleCodeBlock().run(),
    },
  ];
  const inTable = on('table');
  const tableActions = [
    { key: 'addRow', run: (e: Editor) => e.chain().focus().addRowAfter().run() },
    { key: 'addColumn', run: (e: Editor) => e.chain().focus().addColumnAfter().run() },
    { key: 'removeRow', run: (e: Editor) => e.chain().focus().deleteRow().run() },
    { key: 'removeColumn', run: (e: Editor) => e.chain().focus().deleteColumn().run() },
    { key: 'removeTable', run: (e: Editor) => e.chain().focus().deleteTable().run() },
  ];
  // Menu mengembalikan fokus ke tombolnya; yang benar adalah kembali ke tulisan.
  const keepFocus = (e: Event) => e.preventDefault();

  return (
    <div
      role="toolbar"
      aria-label={t('notebooks.tools.label')}
      className={cn('flex items-center', className)}
    >
      <Menu>
        <MenuTrigger asChild>
          <ToolButton icon={Heading} label={t('notebooks.tools.style')} pressed={on('heading')} />
        </MenuTrigger>
        <MenuContent align="start" onCloseAutoFocus={keepFocus}>
          {styles.map(({ key, active, run }) => (
            <MenuItem
              key={key}
              className={active ? 'bg-secondary font-medium' : undefined}
              onSelect={() => withEditor(run)}
            >
              {t(`notebooks.styles.${key}`)}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
      <Tool
        icon={Bold}
        label={t('notebooks.tools.bold')}
        pressed={on('bold')}
        onClick={() => withEditor((e) => e.chain().focus().toggleBold().run())}
      />
      <Tool
        icon={ListChecks}
        label={t('notebooks.tools.checklist')}
        pressed={on('taskList')}
        onClick={() => withEditor((e) => e.chain().focus().toggleTaskList().run())}
      />
      {inTable ? (
        <Menu>
          <MenuTrigger asChild>
            <ToolButton icon={Table} label={t('notebooks.tools.editTable')} pressed />
          </MenuTrigger>
          <MenuContent onCloseAutoFocus={keepFocus}>
            {tableActions.map(({ key, run }) => (
              <MenuItem
                key={key}
                destructive={key === 'removeTable'}
                onSelect={() => withEditor(run)}
              >
                {t(`notebooks.table.${key}`)}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
      ) : (
        <Tool
          icon={Table}
          label={t('notebooks.tools.table')}
          onClick={() =>
            withEditor((e) =>
              e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
            )
          }
        />
      )}
      <Tool icon={Sigma} label={t('notebooks.tools.formula')} onClick={onFormula} />
      <Menu>
        <MenuTrigger asChild>
          <ToolButton icon={ImageIcon} label={t('notebooks.tools.image')} />
        </MenuTrigger>
        <MenuContent onCloseAutoFocus={keepFocus}>
          <MenuItem onSelect={onImage}>
            <ImageIcon aria-hidden="true" strokeWidth={1.75} />
            {t('notebooks.tools.pickImage')}
          </MenuItem>
          <MenuItem onSelect={onBoard}>
            <Shapes aria-hidden="true" strokeWidth={1.75} />
            {t('notebooks.tools.board')}
          </MenuItem>
        </MenuContent>
      </Menu>
      <Tool icon={Pencil} label={t('notebooks.tools.pen')} onClick={() => setPen('ink')} />
      {undo}
    </div>
  );
}

function ToolButton({
  icon: Icon,
  label,
  pressed,
  className,
  ...props
}: {
  icon: LucideIcon;
  label: string;
  pressed?: boolean;
} & React.ComponentProps<'button'>) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={cn('min-w-0 max-lg:w-auto max-lg:flex-1', pressed && 'bg-secondary', className)}
      {...props}
    >
      <Icon aria-hidden="true" strokeWidth={1.75} />
    </Button>
  );
}

function Tool({
  onClick,
  ...props
}: React.ComponentProps<typeof ToolButton> & { onClick: () => void }) {
  // Kursor dan papan ketik HP tetap di tulisan saat tombol ditekan.
  return <ToolButton {...props} onPointerDown={(e) => e.preventDefault()} onClick={onClick} />;
}
