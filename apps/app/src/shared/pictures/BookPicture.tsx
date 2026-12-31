import { Flower, Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Buku terbuka. */
export function BookPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <path
        d="M100 52C80 34 52 34 30 42V108C52 100 80 100 100 116C120 100 148 100 170 108V42C148 34 120 34 100 52Z"
        className="fill-art-blue"
      />
      <path
        d="M100 48C82 32 58 30 38 36V98C58 92 82 94 100 108Z"
        strokeWidth="2"
        className="fill-art-white stroke-art-haze"
      />
      <path
        d="M100 48C118 32 142 30 162 36V98C142 92 118 94 100 108Z"
        strokeWidth="2"
        className="fill-art-white stroke-art-haze"
      />
      <path
        d="M50 50Q70 48 88 58M50 64Q70 62 88 72M50 78Q70 76 88 86M112 58Q130 48 150 50M112 72Q130 62 150 64"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
        className="stroke-art-blue-soft"
      />
      <path d="M132 32L146 34V82L139 74 132 80Z" className="fill-art-red" />
      <Flower x={180} y={124} className="fill-art-red" />
    </PictureFrame>
  );
}
