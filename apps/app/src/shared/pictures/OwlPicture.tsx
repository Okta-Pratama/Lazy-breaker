import { Ground, Pine } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Burung hantu di tunggul. */
export function OwlPicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <path d="M66 98H134L142 126H58Z" className="fill-art-wood" />
      <ellipse
        cx="100"
        cy="98"
        rx="35"
        ry="7"
        strokeWidth="2.5"
        className="fill-art-cream stroke-art-wood-dark"
      />
      <path
        d="M78 108v14M100 110v14M122 108v14"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-art-wood-dark"
      />
      <Pine x={170} y={125} scale={1.1} />
      <Pine x={30} y={125} scale={0.9} soft />
      <g transform="translate(0 -12)">
        <path
          d="M64 60C62 20 138 20 136 60C142 90 124 104 100 104S58 90 64 60Z"
          className="fill-art-trunk"
        />
        <path d="M66 36L74 12 92 28ZM134 36L126 12 108 28Z" className="fill-art-trunk" />
        <path d="M78 74Q100 60 122 74Q124 100 100 102Q76 100 78 74Z" className="fill-art-cream" />
        <path
          d="M88 82l5 5 5-5M102 82l5 5 5-5M95 92l5 5 5-5"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          className="stroke-art-wood"
        />
        <circle cx="84" cy="50" r="16" className="fill-art-white" />
        <circle cx="116" cy="50" r="16" className="fill-art-white" />
        <circle cx="86" cy="51" r="7.5" className="fill-art-navy" />
        <circle cx="114" cy="51" r="7.5" className="fill-art-navy" />
        <circle cx="88.5" cy="48" r="2.4" className="fill-art-white" />
        <circle cx="116.5" cy="48" r="2.4" className="fill-art-white" />
        <path d="M95 58h10l-5 10z" className="fill-art-sun" />
        <path
          d="M64 62C56 78 62 94 74 98C70 86 70 74 72 64ZM136 62C144 78 138 94 126 98C130 86 130 74 128 64Z"
          className="fill-art-bark"
        />
        <path
          d="M88 102v8M94 103v8M106 103v8M112 102v8"
          strokeWidth="4"
          strokeLinecap="round"
          className="stroke-art-gold"
        />
      </g>
    </PictureFrame>
  );
}
