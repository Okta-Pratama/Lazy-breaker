import { Coin, Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Struk belanja. */
export function ReceiptPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <path
        d="M62 14H138V112l-9.500 8-9.500-8-9.500 8-9.500-8-9.500 8-9.500-8-9.500 8-9.500-8Z"
        strokeWidth="2.5"
        className="fill-art-white stroke-art-haze"
      />
      <path
        d="M76 34H112M76 50H104M76 66H110M76 82H100"
        strokeWidth="5"
        strokeLinecap="round"
        className="stroke-art-blue-soft"
      />
      <path
        d="M122 34h4M118 50h8M122 66h4M116 82h10"
        strokeWidth="5"
        strokeLinecap="round"
        className="stroke-art-navy"
      />
      <path d="M76 98H126" strokeWidth="5" strokeLinecap="round" className="stroke-art-red" />
      <Coin x={156} y={114} r={9} />
      <Coin x={44} y={116} r={8} />
    </PictureFrame>
  );
}
