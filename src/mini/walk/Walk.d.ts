import type { Mini } from '../engine';
export default function Walk(props: {
  mini: Mini;
  startCycling: boolean;
  leave: () => void;
  audio: HTMLAudioElement;
}): React.ReactElement;
