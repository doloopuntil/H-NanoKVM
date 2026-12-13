import { useEffect, useRef, useState } from 'react';

// Browsers keep receiving and decoding video in a background tab; the device encodes every frame.
const HIDDEN_PAUSE_MS = 5000;

// True once the page has been hidden for a while, so a quick tab switch keeps the stream.
export function useHiddenPause(): boolean {
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      clearTimeout(timer);
      if (document.hidden) {
        timer = setTimeout(() => {
          pausedRef.current = true;
          setPaused(true);
        }, HIDDEN_PAUSE_MS);
      } else if (pausedRef.current) {
        pausedRef.current = false;
        setPaused(false);
      }
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return paused;
}
