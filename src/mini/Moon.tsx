import { asset } from './asset';

/** The full moon: the photo the user supplied, cut to a disc (display only). */
export default function Moon({ size = 96 }: { size?: number }) {
  return (
    <img
      src={asset('data/mini/moon.webp')}
      alt=""
      width={size}
      height={size}
      decoding="async"
      draggable={false}
      style={{ width: size, height: size, filter: 'drop-shadow(0 0 18px rgba(235,230,210,.35))' }}
    />
  );
}
