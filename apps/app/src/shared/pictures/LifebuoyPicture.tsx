import { PictureFrame, type PictureProps } from './PictureFrame';

/** Pelampung. */
export function LifebuoyPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <path
        d="M8 118q11.500 -9 23 0t23 0 23 0 23 0 23 0 23 0 23 0 23 0V130H8Z"
        className="fill-art-blue-soft"
      />
      <g transform="translate(100 66) rotate(-14)">
        <circle r="37" fill="none" strokeWidth="22" className="stroke-art-white" />
        <circle
          r="37"
          fill="none"
          strokeWidth="22"
          strokeDasharray="29 29.110"
          transform="rotate(-22)"
          className="stroke-art-red"
        />
        <circle r="48" fill="none" strokeWidth="2" className="stroke-art-haze" />
        <circle r="26" fill="none" strokeWidth="2" className="stroke-art-haze" />
      </g>
      <path
        d="M8 122q11.500 -9 23 0t23 0 23 0 23 0 23 0 23 0 23 0 23 0V130H8Z"
        opacity="0.55"
        className="fill-art-blue"
      />
    </PictureFrame>
  );
}
