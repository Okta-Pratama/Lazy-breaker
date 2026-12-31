import { Coin, Jar } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Satu koin dibagi ke tiga toples. */
export function SplitPicture(props: PictureProps) {
  return (
    <PictureFrame viewBox="0 0 240 130" {...props}>
      <path d="M0 130C40 114 200 114 240 130Z" className="fill-art-leaf" />
      <Jar x={4} y={42} scale={0.68} rows={5} />
      <Jar x={84} y={42} scale={0.68} rows={3} />
      <Jar x={164} y={42} scale={0.68} rows={2} />
      <Coin x={121} y={22} r={10} />
      <path
        d="M100 22Q50 16 42 38M142 22Q192 16 200 38"
        strokeWidth="3.5"
        fill="none"
        strokeDasharray="1 8"
        strokeLinecap="round"
        className="stroke-art-gold"
      />
    </PictureFrame>
  );
}
