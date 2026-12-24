import type { Mini } from '../engine';
export default function Walk(props: {
  mini: Mini;
  start: import('../destinations').Destination | null;
  leave: () => void;
  audio: HTMLAudioElement;
}): React.ReactElement;
