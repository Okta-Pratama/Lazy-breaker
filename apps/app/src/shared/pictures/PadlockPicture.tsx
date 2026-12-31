import { Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Gembok dan kuncinya. */
export function PadlockPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <path
        d="M74 66V48a26 26 0 0 1 52 0V66"
        fill="none"
        strokeWidth="11"
        className="stroke-art-blue-soft"
      />
      <rect x="58" y="62" width="84" height="62" rx="12" className="fill-art-blue" />
      <circle cx="100" cy="87" r="9" className="fill-art-white" />
      <path d="M96 88h8l3 20h-14z" className="fill-art-white" />
      <g transform="translate(160 118) rotate(-28)">
        <circle r="12" fill="none" strokeWidth="7" className="stroke-art-sun" />
        <path
          d="M12 0H40M32 0v9M40 0v11"
          strokeWidth="7"
          strokeLinecap="round"
          className="stroke-art-sun"
        />
      </g>
    </PictureFrame>
  );
}
