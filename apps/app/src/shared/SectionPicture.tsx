import type { ComponentType } from 'react';
import { BackpackPicture } from './pictures/BackpackPicture';
import { BellPicture } from './pictures/BellPicture';
import { LifebuoyPicture } from './pictures/LifebuoyPicture';
import { MosquePicture } from './pictures/MosquePicture';
import { OwlPicture } from './pictures/OwlPicture';
import { PadlockPicture } from './pictures/PadlockPicture';
import { PaintPicture } from './pictures/PaintPicture';
import type { PictureProps } from './pictures/PictureFrame';
import { SavingsPicture } from './pictures/SavingsPicture';
import { StopwatchPicture } from './pictures/StopwatchPicture';
import type { SettingsSection } from './settings-sections';

const PICTURES: Record<SettingsSection, ComponentType<PictureProps>> = {
  general: PaintPicture,
  reminders: BellPicture,
  prayer: MosquePicture,
  focus: StopwatchPicture,
  finance: SavingsPicture,
  guard: PadlockPicture,
  coach: OwlPicture,
  account: BackpackPicture,
  help: LifebuoyPicture,
};

/** Gambar satu bagian Pengaturan: di daftarnya dan di kepala halamannya. */
export function SectionPicture({
  section,
  className,
}: PictureProps & { section: SettingsSection }) {
  const Picture = PICTURES[section];
  return <Picture {...(className ? { className } : {})} />;
}
