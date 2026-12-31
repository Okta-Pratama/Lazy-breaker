import { Ground } from './parts';
import { PictureFrame, type PictureProps } from './PictureFrame';

/** Masjid. */
export function MosquePicture(props: PictureProps) {
  return (
    <PictureFrame {...props}>
      <Ground />
      <path d="M172 24a16 16 0 1 0 8 28 14 14 0 1 1-8-28Z" className="fill-art-sun" />
      <circle cx="34" cy="34" r="2.5" className="fill-art-sun" />
      <circle cx="54" cy="18" r="2" className="fill-art-sun" />
      <circle cx="150" cy="16" r="2" className="fill-art-sun" />
      <rect
        x="42"
        y="52"
        width="14"
        height="72"
        strokeWidth="2"
        className="fill-art-white stroke-art-haze"
      />
      <path d="M40 52Q49 30 58 52Z" className="fill-art-pine-soft" />
      <path d="M49 38v-10" strokeWidth="2.5" className="stroke-art-gold" />
      <rect
        x="142"
        y="60"
        width="14"
        height="64"
        strokeWidth="2"
        className="fill-art-white stroke-art-haze"
      />
      <path d="M140 60Q149 40 158 60Z" className="fill-art-pine-soft" />
      <rect
        x="64"
        y="78"
        width="70"
        height="46"
        strokeWidth="2"
        className="fill-art-white stroke-art-haze"
      />
      <path d="M66 78C62 48 90 44 99 28C108 44 136 48 132 78Z" className="fill-art-pine" />
      <path d="M99 30V16" strokeWidth="3" className="stroke-art-gold" />
      <circle cx="99" cy="15" r="4" className="fill-art-sun" />
      <path d="M88 124V104Q99 88 110 104V124Z" className="fill-art-blue" />
      <path
        d="M72 108V98Q76 92 80 98V108ZM118 108V98Q122 92 126 98V108Z"
        className="fill-art-sun"
      />
    </PictureFrame>
  );
}
