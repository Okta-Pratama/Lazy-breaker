import type { DocNode } from '@lazy-breaker/core';
import { mergeAttributes, Node, type Editor, type Extensions } from '@tiptap/core';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import { StarterKit } from '@tiptap/starter-kit';
import { loadFormulaEngine } from '@/features/workspace';

export interface FormulaOptions {
  /** Rumus diketuk; `pos` = letaknya di dokumen. */
  onOpen: ((editor: Editor, pos: number, latex: string) => void) | null;
  label: (latex: string) => string;
}

/** Tinggi satu baris buku dalam em (28 satuan, huruf 18). */
const LINE_EM = 28 / 18;

/**
 * Rumus di tengah kalimat. Yang disimpan hanya LaTeX-nya; gambarnya dibuat saat tampil dan mengikuti
 * warna tulisan. Rumus tinggi memakai kelipatan baris buku supaya baris di bawahnya tetap di garis.
 */
const Formula = Node.create<FormulaOptions>({
  name: 'formula',
  group: 'inline',
  inline: true,
  atom: true,
  addOptions: () => ({ onOpen: null, label: (latex) => latex }),
  addAttributes: () => ({
    latex: {
      default: '',
      parseHTML: (element) => element.getAttribute('data-formula') ?? '',
      renderHTML: (attrs) => ({ 'data-formula': String(attrs.latex) }),
    },
  }),
  parseHTML: () => [{ tag: 'span[data-formula]' }],
  renderHTML: ({ node, HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes),
    String(node.attrs.latex),
  ],
  renderText: ({ node }) => String(node.attrs.latex),
  addNodeView() {
    return ({ node, editor, getPos }) => {
      const latex = String(node.attrs.latex);
      const dom = document.createElement('span');
      dom.className = 'nb-formula';
      dom.contentEditable = 'false';
      dom.setAttribute('role', 'img');
      dom.setAttribute('aria-label', this.options.label(latex));
      dom.textContent = latex;
      dom.addEventListener('click', () => {
        const pos = getPos();
        if (pos !== undefined) this.options.onOpen?.(editor, pos, latex);
      });
      let gone = false;
      const pos = getPos();
      const parent = pos === undefined ? null : editor.state.doc.resolve(pos).parent;
      loadFormulaEngine().then(
        (engine) => {
          // Sendirian di barisnya: pecahan dan akar digambar ukuran penuh.
          const drawn = engine.formulaElement(latex, parent?.childCount === 1);
          if (gone || !drawn) return;
          const lines = Math.ceil((drawn.height - 0.3) / LINE_EM);
          if (lines > 1) {
            dom.classList.add('nb-formula-tall');
            dom.style.height = `${lines * LINE_EM}em`;
          }
          dom.replaceChildren(drawn.svg);
        },
        // LaTeX-nya tetap terbaca bila mesinnya belum bisa dimuat.
        (error: unknown) => console.error('Rumus belum bisa digambar', error),
      );
      return {
        dom,
        update: (next) => next.type === node.type && next.attrs.latex === latex,
        destroy: () => {
          gone = true;
        },
      };
    };
  },
});

export function bookExtensions(
  options: FormulaOptions & { taskLabel: (text: string) => string },
): Extensions {
  return [
    // Urungkan dipegang BookSession supaya berlaku juga untuk geser, gambar, dan coretan.
    StarterKit.configure({
      undoRedo: false,
      trailingNode: false,
      dropcursor: false,
      gapcursor: false,
      heading: { levels: [1, 2] },
      link: {
        openOnClick: 'whenNotEditable',
        HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
      },
    }),
    TaskList,
    TaskItem.configure({
      nested: true,
      a11y: { checkboxLabel: (node) => options.taskLabel(node.textContent) },
    }),
    TableKit.configure({ table: { resizable: false } }),
    Formula.configure({ onOpen: options.onOpen, label: options.label }),
  ];
}

export const EMPTY_DOC: DocNode = { type: 'doc', content: [{ type: 'paragraph' }] };
