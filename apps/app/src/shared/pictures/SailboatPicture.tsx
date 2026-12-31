import { Cloud } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Perahu layar. */
export function SailboatPicture(props: PictureProps) {
  return (
    <PictureFrame viewBox="0 0 216 130" {...props}>
      <Cloud x={10} y={34} scale={0.8} />
      <Cloud x={166} y={26} scale={0.7} />
      <path d="M108 88V10" strokeWidth="5" strokeLinecap="round" className="stroke-art-trunk" />
      <path
        d="M112 14Q162 46 156 82H112Z"
        strokeWidth="2"
        className="fill-art-white stroke-art-haze"
      />
      <path d="M104 24Q72 54 74 82H104Z" className="fill-art-sun" />
      <path d="M108 6l-18 5 18 6z" className="fill-art-red" />
      <path d="M44 88H178Q170 116 146 118H76Q52 116 44 88Z" className="fill-art-wood" />
      <path d="M44 88H178L175 96H47Z" className="fill-art-wood-dark" />
      <circle cx="82" cy="104" r="4.5" className="fill-art-white" />
      <circle cx="108" cy="104" r="4.5" className="fill-art-white" />
      <circle cx="134" cy="104" r="4.5" className="fill-art-white" />
      <path
        d="M4 114q13 -9 26 0t26 0 26 0 26 0 26 0 26 0 26 0 26 0V130H4Z"
        className="fill-art-blue-soft"
      />
      <path
        d="M4 122q13 -9 26 0t26 0 26 0 26 0 26 0 26 0 26 0 26 0V130H4Z"
        opacity="0.5"
        className="fill-art-blue"
      />
    </PictureFrame>
  );
}
