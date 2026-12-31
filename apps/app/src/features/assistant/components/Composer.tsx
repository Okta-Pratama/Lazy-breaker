import { MAX_MESSAGE } from '@lazy-breaker/core';
import { Button, cn, Menu, MenuContent, MenuItem, MenuLabel, MenuTrigger } from '@lazy-breaker/ui';
import { ArrowUp, Camera, Image, X } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type Ref, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { shrinkPhoto } from '../lib/shrink-photo';

/** Kolom tulis di tepi bawah: foto, tulisan, lalu kirim. */
export function Composer({
  busy,
  canPhoto,
  wide,
  plans,
  onSend,
}: {
  /** Asisten masih menjawab; tulisannya tetap bisa disiapkan. */
  busy: boolean;
  canPhoto: boolean;
  /** Cukup lebar untuk satu contoh di kolom kosong. */
  wide: boolean;
  /** Bisa mencatat tugas, jadwal, dan alarm; contohnya ikut berganti. */
  plans: boolean;
  onSend: (text: string, photo: string | null) => void;
}) {
  const { t } = useTranslation();
  const { kind } = usePlatform();
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const ready = !busy && (text.trim() !== '' || photo !== null);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setFailed(false);
    try {
      setPhoto(await shrinkPhoto(file));
      field.current?.focus();
    } catch {
      setFailed(true);
    }
  };
  const send = (event?: SyntheticEvent) => {
    event?.preventDefault();
    if (!ready) return;
    onSend(text.trim(), photo);
    setText('');
    setPhoto(null);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // `isComposing`: Enter yang memilih kata di papan ketik Jepang atau Mandarin bukan kirim.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  };
  const cameraButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="text-sky"
      disabled={!canPhoto}
      aria-label={t('assistant.photo.add')}
      {...(kind === 'android' ? {} : { onClick: () => gallery.current?.click() })}
    >
      <Camera aria-hidden="true" strokeWidth={1.75} />
    </Button>
  );

  return (
    <form onSubmit={send}>
      {failed ? (
        <p role="alert" className="mb-2 text-sm text-destructive">
          {t('assistant.photo.failed')}
        </p>
      ) : null}
      <div className="rounded-lg border border-input bg-card p-1.5 focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/15">
        {photo ? (
          <div className="flex items-start gap-1 p-1.5">
            <img
              src={photo}
              alt={t('assistant.photo.alt')}
              className="h-24 w-20 rounded-md object-cover object-top"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('assistant.photo.remove')}
              onClick={() => setPhoto(null)}
            >
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          </div>
        ) : null}
        <div className="flex items-end gap-1">
          {kind === 'android' ? (
            <Menu>
              <MenuTrigger asChild>{cameraButton}</MenuTrigger>
              <MenuContent align="start" side="top">
                <MenuItem onSelect={() => camera.current?.click()}>
                  <Camera aria-hidden="true" strokeWidth={1.75} />
                  {t('assistant.photo.take')}
                </MenuItem>
                <MenuItem onSelect={() => gallery.current?.click()}>
                  <Image aria-hidden="true" strokeWidth={1.75} />
                  {t('assistant.photo.pick')}
                </MenuItem>
                <MenuLabel>{t('assistant.photo.why')}</MenuLabel>
              </MenuContent>
            </Menu>
          ) : (
            cameraButton
          )}
          <PhotoInput ref={gallery} label={t('assistant.photo.pick')} onPick={choose} />
          <PhotoInput ref={camera} label={t('assistant.photo.take')} camera onPick={choose} />
          <textarea
            ref={field}
            rows={1}
            value={text}
            maxLength={MAX_MESSAGE}
            aria-label={t('assistant.composer.label')}
            placeholder={t(
              !canPhoto
                ? 'assistant.composer.textOnly'
                : wide
                  ? plans
                    ? 'assistant.composer.placeholderPlans'
                    : 'assistant.composer.placeholderWide'
                  : 'assistant.composer.placeholder',
            )}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            className="field-sizing-content max-h-36 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-1.5 py-2.5 text-base leading-6 outline-none placeholder:text-muted-foreground"
          />
          <Button
            type="submit"
            size="icon"
            aria-label={t('assistant.composer.send')}
            aria-disabled={!ready}
            className={cn(!ready && 'opacity-50')}
          >
            <ArrowUp aria-hidden="true" strokeWidth={2} />
          </Button>
        </div>
      </div>
    </form>
  );
}

/** Pemilih berkas tersembunyi; `camera` langsung membuka kamera di HP. */
function PhotoInput({
  ref,
  label,
  camera = false,
  onPick,
}: {
  ref: Ref<HTMLInputElement>;
  label: string;
  camera?: boolean;
  onPick: (file: File | undefined) => Promise<void>;
}) {
  return (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      hidden
      aria-label={label}
      {...(camera ? { capture: 'environment' as const } : {})}
      onChange={(e) => {
        const file = e.target.files?.[0];
        // Dikosongkan supaya foto yang sama bisa dipilih lagi.
        e.target.value = '';
        void onPick(file);
      }}
    />
  );
}
