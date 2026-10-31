import { useEffect, useState } from 'react';
import { Copy, RotateCw, Square } from 'lucide-react';

export default function TeraBoxControls({ link, phase, onRetry, onStop }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setCopied(false); setError(''); }, [link]);
  const copy = async () => {
    const url = new URL('/terabox', window.location.origin);
    url.searchParams.set('url', link);
    try { await navigator.clipboard.writeText(url.href); setCopied(true); setError(''); }
    catch { setError('Copy the address from your browser to share this player.'); }
  };
  const button = 'inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-40';
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={button}><Copy className="h-4 w-4" /> {copied ? 'Copied' : 'Copy player link'}</button>
        <button type="button" onClick={onRetry} disabled={phase === 'resolving'} className={button}><RotateCw className="h-4 w-4" /> Retry from API 1</button>
        {phase !== 'stopped' && <button type="button" onClick={onStop} className={button}><Square className="h-4 w-4" /> Stop</button>}
      </div>
      {error && <p role="status" className="mt-2 text-xs text-muted-foreground">{error}</p>}
    </div>
  );
}