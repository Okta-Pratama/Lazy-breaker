import { Ground, Pine } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

function House({
  x,
  y,
  scale,
  wall,
  roof,
}: {
  x: number;
  y: number;
  scale: number;
  wall: string;
  roof: string;
}) {
  return (
    <g transform={`translate(${String(x)} ${String(y)}) scale(${String(scale)})`}>
      <rect x="-17" y="-26" width="34" height="26" className={wall} />
      <path d="M-22 -25 0 -44 22 -25Z" className={roof} />
      <rect x="-5" y="-15" width="10" height="15" rx="1.5" className="fill-art-navy" />
      <path d="M8 -20h6v7h-6zM-14 -20h6v7h-6z" className="fill-art-sun" />
    </g>
  );
}

/** Tiga rumah di satu bukit: orang-orang yang memakai Lazybreaker. */
export function VillagePicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <circle cx="150" cy="34" r="12" className="fill-art-sun" />
      <Ground />
      <Pine x={176} y={124} scale={0.9} />
      <Pine x={22} y={125} scale={0.8} soft />
      <path d="M100 130Q96 118 104 112" strokeWidth="7" fill="none" className="stroke-art-cream" />
      <House x={60} y={118} scale={1.05} wall="fill-art-haze" roof="fill-art-red" />
      <House x={142} y={118} scale={1.05} wall="fill-art-cream" roof="fill-art-blue" />
      <House x={101} y={113} scale={1.35} wall="fill-art-white" roof="fill-art-pine" />
    </PictureFrame>
  );
}
