import { useState } from 'react';
import { Copy, ExternalLink } from 'lucide-react';

export default function AdminStreamLinks({ links }) {
  const [copied, setCopied] = useState('');
  if (!links) return null;
  const copy = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(''), 2000);
    } catch { setCopied('failed'); }
  };
  return (
    <div className="dark rounded-xl border border-border bg-card p-4 space-y-3 text-card-foreground">
      {links.error ? <p role="alert" className="text-xs text-destructive leading-relaxed">{links.message || links.error}</p> : <>
        <p className="truncate text-xs font-medium">{links.file_name}</p>
        <p className="text-xs text-muted-foreground">Media source checked · {links.via === 'botapi' ? 'Telegram, up to 20 MB' : 'Streaming service'}</p>
        {[
          { key: 'watch', label: 'Watch page', value: links.watch_url },
          { key: 'stream', label: 'Stream link', value: links.stream_url },
          { key: 'download', label: 'Download link', value: links.download_url },
        ].map((row) => <div key={row.key} className="flex items-center gap-2 min-w-0">
          <a href={row.value} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-center gap-2 text-xs text-primary hover:underline">
            <span className="shrink-0">{row.label}</span><span className="truncate text-muted-foreground">{row.value}</span><ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          <button type="button" aria-label={`Copy ${row.label}`} onClick={() => copy(row.value, row.key)} className="shrink-0 rounded-md border border-border px-2 py-1 text-xs">
            <Copy className="inline h-3 w-3" /> {copied === row.key ? 'Copied' : ''}
          </button>
        </div>)}
        {copied === 'failed' && <p className="text-xs text-destructive">Could not copy. Open the link and copy it from the address bar.</p>}
      </>}
    </div>
  );
}