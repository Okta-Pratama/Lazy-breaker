import { Coin, Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Celengan. */
export function PiggyPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <path
        d="M68 100v22M88 104v18M118 104v18M136 98v24"
        strokeWidth="11"
        strokeLinecap="round"
        className="stroke-art-pink-dark"
      />
      <path
        d="M42 72C42 42 70 32 98 32C134 32 156 50 156 74C156 100 130 110 98 110S42 100 42 72Z"
        className="fill-art-pink"
      />
      <path d="M58 46L52 24Q68 24 78 36Z" className="fill-art-pink-dark" />
      <rect x="32" y="62" width="22" height="26" rx="8" className="fill-art-pink-dark" />
      <circle cx="39" cy="75" r="2.6" className="fill-art-red-dark" />
      <circle cx="47" cy="75" r="2.6" className="fill-art-red-dark" />
      <circle cx="68" cy="62" r="4" className="fill-art-navy" />
      <path
        d="M155 66q18 -4 12 -16q-10 -4 -8 8"
        strokeWidth="4.5"
        fill="none"
        strokeLinecap="round"
        className="stroke-art-pink-dark"
      />
      <path
        d="M96 41H122"
        strokeWidth="4.5"
        strokeLinecap="round"
        className="stroke-art-red-dark"
      />
      <Coin x={109} y={20} r={10} />
    </PictureFrame>
  );
}
