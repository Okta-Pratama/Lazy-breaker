import { Flower, Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Ransel. */
export function BackpackPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <path d="M80 36q20 -26 40 0" fill="none" strokeWidth="7" className="stroke-art-orange-dark" />
      <rect x="50" y="70" width="16" height="40" rx="7" className="fill-art-orange-dark" />
      <rect x="134" y="70" width="16" height="40" rx="7" className="fill-art-orange-dark" />
      <path d="M62 124V62Q62 32 100 32T138 62V124Z" className="fill-art-orange" />
      <path d="M62 66Q100 86 138 66V58Q134 32 100 32T62 58Z" className="fill-art-orange-dark" />
      <rect x="76" y="88" width="48" height="36" rx="7" className="fill-art-sun" />
      <path d="M76 98H124" strokeWidth="4" className="stroke-art-gold" />
      <rect x="95" y="68" width="10" height="16" rx="3" className="fill-art-sun" />
      <rect x="58" y="18" width="84" height="15" rx="7.5" className="fill-art-blue" />
      <path d="M74 18v15M126 18v15" strokeWidth="4" className="stroke-art-haze" />
      <Flower x={166} y={122} className="fill-art-red" />
    </PictureFrame>
  );
}
