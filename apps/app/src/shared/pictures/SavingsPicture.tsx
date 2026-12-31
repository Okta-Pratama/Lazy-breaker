import { Coin, Ground, Jar } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Toples uang. */
export function SavingsPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <Jar x={56} y={20} scale={0.86} rows={5} />
      <Coin x={40} y={115} r={9} />
      <Coin x={166} y={116} r={8} />
    </PictureFrame>
  );
}
