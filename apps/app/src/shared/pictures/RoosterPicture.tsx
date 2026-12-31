import { Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Ayam jago di pagar. */
export function RoosterPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground wide />
      <path
        d="M20 124V84M66 124V84M134 124V84M180 124V84"
        strokeWidth="10"
        strokeLinecap="round"
        className="stroke-art-wood"
      />
      <path
        d="M10 94H190M10 110H190"
        strokeWidth="7"
        strokeLinecap="round"
        className="stroke-art-wood-dark"
      />
      <path
        d="M62 72C40 66 34 36 50 20C52 32 60 34 64 38C62 26 70 18 78 18C74 34 84 46 88 54Z"
        className="fill-art-blue"
      />
      <path d="M62 70C52 58 50 46 54 36C62 46 74 52 86 56Z" className="fill-art-pine-soft" />
      <path
        d="M62 58C70 92 126 92 130 56C132 46 128 40 126 30L104 32C104 46 88 56 62 58Z"
        className="fill-art-orange"
      />
      <path
        d="M104 34C102 16 128 12 130 30C134 48 122 54 116 60C108 52 104 44 104 34Z"
        className="fill-art-cream"
      />
      <path d="M106 22c-6-8 2-14 6-8 0-9 10-9 10-1 6-5 12 3 6 9Z" className="fill-art-red" />
      <path d="M130 28l14 5-14 5z" className="fill-art-sun" />
      <path d="M126 38c6 2 6 13 1 13s-6-8-1-13Z" className="fill-art-red" />
      <circle cx="121" cy="28" r="2.8" className="fill-art-navy" />
      <path d="M76 62Q92 84 110 66Q94 66 84 56Z" className="fill-art-orange-dark" />
      <path
        d="M90 82v11M104 82v11"
        strokeWidth="4"
        strokeLinecap="round"
        className="stroke-art-gold"
      />
      <path
        d="M152 22l10-6M154 34h12M151 46l10 6"
        strokeWidth="4"
        strokeLinecap="round"
        className="stroke-art-sun"
      />
    </PictureFrame>
  );
}
