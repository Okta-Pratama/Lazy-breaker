import { createContext, useContext } from 'react';

/**
 * Nama anggota untuk kartu di ruang tim (avatar penanggung jawab di kartu). `null` di Ruang
 * Pribadi: kartu tidak menampilkan penanggung jawab.
 */
export const CardPeopleContext = createContext<((userId: string) => string) | null>(null);

export function useCardPeople(): ((userId: string) => string) | null {
  return useContext(CardPeopleContext);
}
