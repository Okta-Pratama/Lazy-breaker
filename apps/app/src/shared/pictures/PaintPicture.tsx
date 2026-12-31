import { Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Ember cat. */
export function PaintPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <g>
        <path d="M62 58H122L116 116Q115 122 108 122H76Q69 122 68 116Z" className="fill-art-blue" />
        <ellipse cx="92" cy="58" rx="30" ry="9" className="fill-art-navy" />
        <ellipse cx="92" cy="60" rx="25" ry="6.5" className="fill-art-sun" />
        <path d="M66 62c4 0 3 14 7 14s2-8 6-8 2 22 7 22 3-24 8-25" className="fill-art-sun" />
        <path
          d="M62 56C66 22 118 22 122 56"
          fill="none"
          strokeWidth="4"
          className="stroke-art-blue-soft"
        />
      </g>
      <g transform="translate(146 122) rotate(14)">
        <rect x="-5" y="-88" width="10" height="46" rx="5" className="fill-art-wood" />
        <rect x="-10" y="-46" width="20" height="14" className="fill-art-haze" />
        <path d="M-10 -32H10V-10Q8 0 0 -2Q-8 0 -10 -10Z" className="fill-art-red" />
      </g>
    </PictureFrame>
  );
}
