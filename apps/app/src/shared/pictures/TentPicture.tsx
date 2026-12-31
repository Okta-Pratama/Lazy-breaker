import { Pine } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Gunung dan tenda. */
export function TentPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <path d="M8 118L78 26Q84 18 90 26L158 118Z" className="fill-art-blue-soft" />
      <path
        d="M78 26Q84 18 90 26L108 50 96 58 84 48 72 58 62 48Z"
        strokeWidth="1.5"
        className="fill-art-white stroke-art-haze"
      />
      <path d="M84 22V4" strokeWidth="4" strokeLinecap="round" className="stroke-art-trunk" />
      <path d="M85 4l20 7-20 7z" className="fill-art-red" />
      <path d="M0 130C50 108 150 108 200 130Z" className="fill-art-leaf" />
      <path d="M138 72L174 124H102Z" className="fill-art-orange" />
      <path d="M138 72L150 124H126Z" className="fill-art-orange-dark" />
      <Pine x={184} y={124} scale={0.9} />
      <Pine x={28} y={124} scale={0.8} soft />
    </PictureFrame>
  );
}
