import { Pine } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Jalan setapak dan bendera. */
export function TrailPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <path d="M0 130C50 96 150 100 200 130Z" className="fill-art-meadow" />
      <path
        d="M58 132C96 124 44 112 84 106S120 94 100 88"
        strokeWidth="12"
        fill="none"
        strokeLinecap="round"
        className="stroke-art-cream"
      />
      <path
        d="M58 132C96 124 44 112 84 106"
        strokeWidth="12"
        fill="none"
        strokeLinecap="round"
        className="stroke-art-sun"
      />
      <path d="M102 90V24" strokeWidth="5" strokeLinecap="round" className="stroke-art-trunk" />
      <path d="M104 24L150 38 104 53Z" className="fill-art-red" />
      <circle cx="102" cy="90" r="7" strokeWidth="4" className="fill-art-white stroke-art-blue" />
      <Pine x={162} y={124} scale={1.1} />
      <Pine x={184} y={126} scale={0.75} soft />
      <Pine x={26} y={126} scale={0.85} soft />
    </PictureFrame>
  );
}
