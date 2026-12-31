import { Coin, Ground, Jar } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Koin masuk ke toples. */
export function IncomePicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <Jar x={52} y={30} scale={0.8} rows={4} />
      <Coin x={96} y={22} r={10} />
      <path
        d="M96 2v7M80 8l4 6M112 8l-4 6"
        strokeWidth="3.5"
        strokeLinecap="round"
        className="stroke-art-sun"
      />
    </PictureFrame>
  );
}
