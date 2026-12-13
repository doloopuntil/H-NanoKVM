import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { useAtom, useAtomValue } from 'jotai';

import * as storage from '@/lib/localstorage.ts';
import { getBaseUrl } from '@/lib/service.ts';
import { mouseStyleAtom } from '@/jotai/mouse';
import { resolutionAtom, videoScaleAtom } from '@/jotai/screen.ts';

import DirectWorker from './direct.worker.ts?worker';
import { StreamStatus, type StreamState } from './stream-status.tsx';
import { useScreenFit } from './use-screen-fit.ts';

export const H264Direct = ({ paused }: { paused: boolean }) => {
  const resolution = useAtomValue(resolutionAtom);
  const mouseStyle = useAtomValue(mouseStyleAtom);
  const [videoScale, setVideoScale] = useAtom(videoScaleAtom);
  const [state, setState] = useState<StreamState>('connecting');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const { containerRef, mediaStyle } = useScreenFit(resolution, videoScale, {
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: 'scale-down'
  });

  useEffect(() => {
    const scale = storage.getVideoScale();
    if (scale) {
      setVideoScale(scale);
    }
  }, [setVideoScale]);

  useEffect(() => {
    if (!window.VideoDecoder) {
      console.log('Error: WebCodecs API not supported.');
      return;
    }
    if (!canvasRef.current) {
      return;
    }

    const worker = new DirectWorker();
    workerRef.current = worker;

    const offscreen = canvasRef.current.transferControlToOffscreen();
    const url = `${getBaseUrl('ws')}/api/stream/h264/direct`;
    // A canvas handed to a worker no longer reports the size the worker gives it, so
    // the worker tells us, and the mouse mapping reads it back from the element.
    worker.onmessage = (
      event: MessageEvent<{ type?: string; width?: number; height?: number }>
    ) => {
      const { type, width, height } = event.data;
      if (type === 'live' || type === 'lost') {
        setState(type === 'live' ? 'live' : 'failed');
        return;
      }
      if (type !== 'frame-size' || !width || !height || !canvasRef.current) {
        return;
      }

      canvasRef.current.dataset.mediaWidth = String(width);
      canvasRef.current.dataset.mediaHeight = String(height);
    };
    worker.postMessage({ type: 'h264', canvas: offscreen, url }, [offscreen]);

    return () => {
      workerRef.current = null;
      worker.postMessage({ type: 'stop' });
      worker.terminate();
    };
  }, []);

  // The canvas stays, so the mouse handlers keep their element; only the socket closes.
  const [wasPaused, setWasPaused] = useState(paused);
  if (wasPaused !== paused) {
    setWasPaused(paused);
    if (!paused) setState('connecting');
  }
  useEffect(() => {
    workerRef.current?.postMessage({ type: paused ? 'pause' : 'resume' });
  }, [paused]);

  return (
    <div className="relative size-full min-h-0 min-w-0 overflow-hidden">
      <div
        ref={containerRef}
        data-kvm-screen-scroll
        className="flex size-full min-h-0 min-w-0 items-start justify-start overflow-auto overscroll-contain bg-black"
      >
        <canvas
          id="screen"
          ref={canvasRef}
          className={clsx('m-auto block select-none', mouseStyle)}
          style={mediaStyle}
        ></canvas>
      </div>

      <StreamStatus state={state} />
    </div>
  );
};
