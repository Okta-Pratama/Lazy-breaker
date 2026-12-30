import { useWideSettings } from '@/shared/settings-sections';
import { SectionList } from '../components/SectionList';
import { Component as GeneralPage } from './GeneralPage';

/** Pengaturan. Di PC langsung bagian pertamanya, karena daftarnya selalu ada di kiri (About #260). */
export function Component() {
  return useWideSettings() ? <GeneralPage /> : <SectionList />;
}
