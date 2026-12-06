/** Isian form katalog; `format` menentukan reader yang dipakai saat buku dibuka. */
export interface Draft {
  title: string;
  author: string;
  external_url: string;
  format: 'pdf' | 'epub';
}

export const emptyDraft: Draft = { title: '', author: '', external_url: '', format: 'pdf' };
