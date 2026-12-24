import type { Mini } from '../engine';
export default function Walk(props: {
  mini: Mini;
  leave: () => void;
  audio: HTMLAudioElement;
}): React.ReactElement;
