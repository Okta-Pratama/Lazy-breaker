import { PictureFrame, type PictureProps } from './PictureFrame';

/** Ayunan di antara dua pohon. */
export function HammockPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <path d="M0 130C40 112 160 112 200 130Z" className="fill-art-leaf" />
      <path
        d="M30 126V46M170 126V46"
        strokeWidth="10"
        strokeLinecap="round"
        className="stroke-art-trunk"
      />
      <path
        d="M30 6c-26 0-36 20-26 34-6 18 14 28 26 20 14 8 32-2 26-20 10-14-2-34-26-34ZM170 6c-26 0-36 20-26 34-6 18 14 28 26 20 14 8 32-2 26-20 10-14-2-34-26-34Z"
        className="fill-art-pine-soft"
      />
      <path d="M30 70L52 80M170 70L148 80" strokeWidth="4" className="stroke-art-wood-dark" />
      <path d="M48 77Q100 146 152 77Q100 98 48 77Z" className="fill-art-red" />
      <path
        d="M66 86Q70 100 78 108M89 91q2 12 5 21M111 91q-2 12 -5 21M134 86Q130 100 122 108"
        strokeWidth="5"
        opacity="0.8"
        fill="none"
        className="stroke-art-white"
      />
      <path
        d="M58 80q10 -20 28 -6l-4 14Z"
        strokeWidth="2"
        className="fill-art-white stroke-art-haze"
      />
    </PictureFrame>
  );
}
