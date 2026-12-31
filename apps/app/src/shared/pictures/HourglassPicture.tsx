import { Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Jam pasir. */
export function HourglassPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <path
        d="M66 28H134C134 62 108 62 108 75S134 90 134 118H66C66 90 92 88 92 75S66 62 66 28Z"
        strokeWidth="4"
        className="fill-art-white stroke-art-blue-soft"
      />
      <path d="M76 48H124C120 60 104 62 100 74C96 62 80 60 76 48Z" className="fill-art-sun" />
      <path d="M100 72V104" strokeWidth="3" className="stroke-art-sun" />
      <path d="M71 114C76 98 90 96 100 92C110 96 124 98 129 114Z" className="fill-art-sun" />
      <rect x="54" y="14" width="92" height="14" rx="5" className="fill-art-wood" />
      <rect x="54" y="112" width="92" height="14" rx="5" className="fill-art-wood-dark" />
    </PictureFrame>
  );
}
