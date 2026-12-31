import { Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Lonceng. */
export function BellPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <path
        d="M48 124V34M152 124V34"
        strokeWidth="9"
        strokeLinecap="round"
        className="stroke-art-trunk"
      />
      <path
        d="M34 34Q100 16 166 34"
        strokeWidth="11"
        fill="none"
        strokeLinecap="round"
        className="stroke-art-red"
      />
      <path d="M48 54H152" strokeWidth="7" className="stroke-art-trunk" />
      <path d="M100 54v10" strokeWidth="4" className="stroke-art-wood-dark" />
      <path
        d="M100 62c-20 0-25 16-26 30-1 8-6 10-6 14H132c0-4-5-6-6-14-1-14-6-30-26-30Z"
        className="fill-art-sun"
      />
      <path
        d="M88 72c-5 5-6 13-7 22"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        opacity="0.69"
        className="stroke-art-white"
      />
      <circle cx="100" cy="110" r="7" className="fill-art-gold" />
    </PictureFrame>
  );
}
