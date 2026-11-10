import { useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import FullscreenFrame from '@/components/video/FullscreenFrame';

export default function TelegramFilePlayer({ src }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  return <div className="dark mt-4 space-y-2">
    <FullscreenFrame className="overflow-hidden rounded-2xl border border-border">
      <video src={src} controls playsInline preload="metadata" className="w-full aspect-video"
        onLoadedMetadata={() => setLoading(false)} onCanPlay={() => setLoading(false)}
        onError={(event) => {
          setLoading(false);
          setError(event.currentTarget.error?.code === 4
            ? 'This browser cannot play this file format or codec. Download it and open it in a compatible player.'
            : 'The media connection failed. The streaming service must be running and able to read the source channel.');
        }} />
      {loading && <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/80 text-foreground"><Loader2 className="h-6 w-6 animate-spin" /><span className="sr-only">Loading video</span></div>}
    </FullscreenFrame>
    {error && <p role="alert" className="flex items-start gap-2 text-xs text-destructive"><AlertTriangle className="h-4 w-4 shrink-0" />{error}</p>}
  </div>;
}