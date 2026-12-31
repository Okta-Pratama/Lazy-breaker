import { Ground, Pine } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** `receipt` memegang struk, `wave` melambai, `sleep` tertidur karena jatahnya habis. */
export type RobotPose = 'receipt' | 'wave' | 'sleep';

/** Robot kebun dengan daun di kepala: Asisten. */
export function RobotPicture({ pose = 'wave', ...props }: PictureProps & { pose?: RobotPose }) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <Pine x={168} y={125} scale={1.05} />
      <Pine x={30} y={125} scale={0.85} soft />
      <path d="M100 26V15" strokeWidth="3.5" strokeLinecap="round" className="stroke-art-pine" />
      <path d="M100 16C100 5 109 1 119 3 118 13 110 18 100 16Z" className="fill-art-leaf" />
      <path d="M100 17C92 17 87 12 86 5 94 4 100 9 100 17Z" className="fill-art-pine-soft" />
      <g strokeLinecap="round" fill="none">
        <path d="M84 104v14M114 104v14" strokeWidth="8" className="stroke-art-navy" />
        <path d="M64 80Q52 88 57 100" strokeWidth="7" className="stroke-art-blue-soft" />
        {pose === 'wave' ? (
          <path d="M133 84Q146 80 148 68" strokeWidth="7" className="stroke-art-blue-soft" />
        ) : null}
        {pose === 'sleep' ? (
          <path d="M134 82Q145 90 140 102" strokeWidth="7" className="stroke-art-blue-soft" />
        ) : null}
      </g>
      <rect x="68" y="70" width="62" height="40" rx="11" className="fill-art-blue" />
      <circle cx="84" cy="88" r="5.5" className="fill-art-sun" />
      <rect x="60" y="25" width="78" height="50" rx="16" className="fill-art-blue-soft" />
      <rect x="68" y="33" width="62" height="33" rx="10" className="fill-art-navy" />
      {pose === 'sleep' ? null : (
        <g className="fill-art-white">
          <circle cx="86" cy="47" r="5" />
          <circle cx="112" cy="47" r="5" />
        </g>
      )}
      <path
        d={`${pose === 'sleep' ? 'M80 47q6 5 12 0M106 47q6 5 12 0' : ''}M92 57Q99 62 106 57`}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
        className="stroke-art-white"
      />
      <circle cx="60" cy="50" r="5" className="fill-art-gold" />
      <circle cx="138" cy="50" r="5" className="fill-art-gold" />
      {pose === 'receipt' ? (
        <>
          <g transform="rotate(8 140 92)" strokeLinecap="round">
            <path
              d="M122 72H154V108l-5.3 4-5.3-4-5.3 4-5.4-4-5.3 4-5.4-4Z"
              strokeWidth="2.2"
              className="fill-art-white stroke-art-haze"
            />
            <path d="M129 81h17M129 89h12" strokeWidth="3.5" className="stroke-art-blue-soft" />
            <path d="M129 98h18" strokeWidth="3.5" className="stroke-art-red" />
          </g>
          <circle cx="127" cy="99" r="5" className="fill-art-blue-soft" />
        </>
      ) : null}
      {pose === 'sleep' ? (
        <path
          d="M148 28h9l-9 10h9M163 12h7l-7 8h7"
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-art-blue"
        />
      ) : null}
    </PictureFrame>
  );
}
