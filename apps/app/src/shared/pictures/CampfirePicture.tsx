import { Ground, Pine } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Api unggun. */
export function CampfirePicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <Pine x={30} y={124} scale={1.1} />
      <Pine x={172} y={124} soft />
      <rect x="44" y="102" width="34" height="15" rx="7" className="fill-art-wood" />
      <rect x="122" y="102" width="34" height="15" rx="7" className="fill-art-wood" />
      <circle cx="50" cy="109.5" r="4.5" className="fill-art-cream" />
      <circle cx="150" cy="109.5" r="4.5" className="fill-art-cream" />
      <circle cx="100" cy="84" r="40" opacity="0.2" className="fill-art-sun" />
      <path
        d="M100 38C122 62 126 78 118 94C112 108 88 108 82 94C76 80 88 72 90 58C96 62 98 66 98 70C102 60 102 50 100 38Z"
        className="fill-art-orange"
      />
      <path
        d="M101 70C112 82 112 90 109 97C105 104 95 104 91 97C88 90 96 84 101 70Z"
        className="fill-art-sun"
      />
      <path
        d="M80 118L122 104M78 104L120 118"
        strokeWidth="8"
        strokeLinecap="round"
        className="stroke-art-trunk"
      />
    </PictureFrame>
  );
}
