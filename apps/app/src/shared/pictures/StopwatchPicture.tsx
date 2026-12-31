import { Flower, Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Stopwatch. */
export function StopwatchPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <g transform="translate(100 76)">
        <path
          d="M0 -44v-14M-10 -60H10"
          strokeWidth="8"
          strokeLinecap="round"
          className="stroke-art-navy"
        />
        <path d="M32 -36l8 -8" strokeWidth="7" strokeLinecap="round" className="stroke-art-navy" />
        <circle r="46" className="fill-art-pine" />
        <circle r="35" className="fill-art-white" />
        <path d="M0 0V-35A35 35 0 0 1 30 18Z" className="fill-art-sun" />
        <path d="M0 0L0 -25" strokeWidth="4.5" strokeLinecap="round" className="stroke-art-navy" />
        <circle r="4" className="fill-art-navy" />
      </g>
      <Flower x={36} y={122} className="fill-art-red" />
      <Flower x={166} y={121} className="fill-art-lilac" />
    </PictureFrame>
  );
}
