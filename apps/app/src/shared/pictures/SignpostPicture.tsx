import { Flower, Pine } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Papan penunjuk arah. */
export function SignpostPicture(props: PictureProps) {
  return (
    <PictureFrame viewBox="0 0 240 130" {...props}>
      <path d="M0 130C50 110 190 110 240 130Z" className="fill-art-leaf" />
      <path d="M118 126V12" strokeWidth="10" strokeLinecap="round" className="stroke-art-trunk" />
      <path d="M84 18H168L184 31 168 44H84Z" className="fill-art-wood" />
      <path d="M152 50H72L56 63 72 76H152Z" className="fill-art-sun" />
      <path d="M92 82H162L176 94 162 106H92Z" className="fill-art-blue-soft" />
      <path
        d="M98 31H146M88 63H138M106 94H144"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.85"
        className="stroke-art-white"
      />
      <Pine x={28} y={124} scale={1.2} />
      <Pine x={52} y={126} scale={0.8} soft />
      <Pine x={208} y={125} />
      <Flower x={186} y={121} className="fill-art-red" />
      <Flower x={74} y={121} className="fill-art-lilac" />
    </PictureFrame>
  );
}
