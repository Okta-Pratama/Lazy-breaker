import { Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Jam beker. */
export function AlarmPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <g transform="translate(100 74)">
        <path
          d="M-26 36l-10 12M26 36l10 12"
          strokeWidth="7"
          strokeLinecap="round"
          className="stroke-art-navy"
        />
        <path
          d="M-41 -20A19 19 0 0 1 -14 -42ZM41 -20A19 19 0 0 0 14 -42Z"
          className="fill-art-gold"
        />
        <path
          d="M0 -42v-9M-8 -52h16"
          strokeWidth="5"
          strokeLinecap="round"
          className="stroke-art-navy"
        />
        <circle r="42" className="fill-art-blue" />
        <circle r="32" className="fill-art-white" />
        <path
          d="M0 0L0 -21M0 0L8 14"
          strokeWidth="4.5"
          strokeLinecap="round"
          className="stroke-art-navy"
        />
        <path
          d="M0 -28v4M0 28v-4M-28 0h4M28 0h-4"
          strokeWidth="3"
          strokeLinecap="round"
          className="stroke-art-blue-soft"
        />
        <circle r="3.6" className="fill-art-red" />
      </g>
    </PictureFrame>
  );
}
