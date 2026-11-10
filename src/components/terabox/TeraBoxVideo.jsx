import { Loader2 } from 'lucide-react';
import useTeraBoxPlayback from '@/hooks/useTeraBoxPlayback';
import FullscreenFrame from '@/components/video/FullscreenFrame';

export default function TeraBoxVideo({ file, onFailure, onProgress, getPosition }) {
  const { videoRef, status } = useTeraBoxPlayback(file, onFailure, onProgress, getPosition);
  const waiting = status === 'loading' || status === 'buffering';
  return (
    <div>
      <FullscreenFrame className="overflow-hidden rounded-2xl border border-border bg-primary">
        <video ref={videoRef} controls autoPlay playsInline preload="auto" aria-label={file.name} className="aspect-video w-full bg-primary" />
        {waiting && <div role="status" className="pointer-events-none absolute inset-x-0 top-4 flex justify-center"><span className="inline-flex items-center gap-2 rounded-full bg-card/95 px-4 py-2 text-xs text-card-foreground shadow-sm"><Loader2 className="h-4 w-4 animate-spin" /> {status === 'loading' ? 'Loading video…' : 'Buffering…'}</span></div>}
      </FullscreenFrame>
      <p className="mt-2 text-xs text-muted-foreground">{status === 'ready' ? 'Press Play to start the video.' : status === 'ended' ? 'Video finished.' : status === 'paused' ? 'Paused. Automatic switching is paused too.' : 'If playback fails or buffers for 20 seconds, the next source is tried automatically.'}</p>
    </div>
  );
}