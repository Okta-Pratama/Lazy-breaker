import { createContext, useContext } from 'react';

export interface CardPeople {
  me: string;
  nameOf: (userId: string) => string;
  faceOf: (userId: string) => { path: string | null; name: string };
}

/**
 * Anggota untuk kartu di halaman tim (siapa yang mengerjakan). `null` di papan pribadi: kartu tidak
 * menampilkan penanggung jawab.
 */
export const CardPeopleContext = createContext<CardPeople | null>(null);

export function useCardPeople(): CardPeople | null {
  return useContext(CardPeopleContext);
}
