import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { useAtom, useAtomValue } from 'jotai';

import { stopFrameDetect } from '@/api/stream.ts';
import { getFrameDetect } from '@/lib/localstorage.ts';
import * as storage from '@/lib/localstorage.ts';
import { getBaseUrl } from '@/lib/service.ts';
import { client } from '@/lib/websocket.ts';
import { mouseStyleAtom } from '@/jotai/mouse.ts';
import { resolutionAtom, videoScaleAtom } from '@/jotai/screen.ts';

import { StreamStatus, type StreamState } from './stream-status.tsx';
import { useScreenFit } from './use-screen-fit.ts';

// A dropped stream (server restart, network change) is requested again after this delay.
const RETRY_MS = 3000;

export const Mjpeg = ({ paused }: { paused: boolean }) => {
  const resolution = useAtomValue(resolutionAtom);
  const mouseStyle = useAtomValue(mouseStyleAtom);
  const [videoScale, setVideoScale] = useAtom(videoScaleAtom);
  const [hasError, setHasError] = useState(false);
  const [streamNonce, setStreamNonce] = useState(0);
  const [state, setState] = useState<StreamState>('connecting');
  const streamURL = `${getBaseUrl('http')}/api/stream/mjpeg`;
  const streamSrc = hasError || paused ? undefined : `${streamURL}?v=${streamNonce}`;
  const { containerRef, mediaStyle } = useScreenFit(resolution, videoScale, {
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: 'scale-down'
  });

  useEffect(() => {
    // stop frame detect for a while
    const enabled = getFrameDetect();
    if (enabled) {
      stopFrameDetect(10);
    }
  }, [resolution]);

  // a new resolution restarts the stream and clears the error
  const [streamResolution, setStreamResolution] = useState(resolution);
  if (streamResolution !== resolution) {
    setStreamResolution(resolution);
    setHasError(false);
    setStreamNonce((current) => current + 1);
  }

  // showing the page again requests the stream anew
  const [wasPaused, setWasPaused] = useState(paused);
  if (wasPaused !== paused) {
    setWasPaused(paused);
    if (!paused) {
      setHasError(false);
      setStreamNonce((current) => current + 1);
      setState('connecting');
    }
  }

  // An open stream that ends raises no error event, so a server restart or a network change
  // shows only as the control socket closing; treat it as a stream error and retry.
  useEffect(
    () =>
      client.onClose(() => {
        setHasError(true);
        setState('failed');
      }),
    []
  );

  useEffect(() => {
    if (!hasError || paused) return;
    const timer = setTimeout(() => {
      setHasError(false);
      setStreamNonce((current) => current + 1);
    }, RETRY_MS);
    return () => clearTimeout(timer);
  }, [hasError, paused]);

  useEffect(() => {
    const scale = storage.getVideoScale();
    if (scale) {
      setVideoScale(scale);
    }
  }, [setVideoScale]);

  return (
    <div className="relative size-full min-h-0 min-w-0 overflow-hidden">
      <div
        ref={containerRef}
        data-kvm-screen-scroll
        className="flex size-full min-h-0 min-w-0 items-start justify-start overflow-auto overscroll-contain bg-black"
      >
        <img
          id="screen"
          className={clsx('m-auto block select-none', mouseStyle)}
          style={{
            ...mediaStyle,
            visibility: hasError ? 'hidden' : 'visible'
          }}
          src={streamSrc}
          onLoad={() => setState('live')}
          // removing the source to pause also fires an error
          onError={() => {
            if (paused) return;
            setHasError(true);
            setState('failed');
          }}
          alt="screen"
        />
      </div>

      <StreamStatus state={state} />
    </div>
  );
};
