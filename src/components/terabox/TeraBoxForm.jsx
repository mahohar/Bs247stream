import { useEffect, useState } from 'react';
import { Link2, Play } from 'lucide-react';
import { teraboxLink } from '@/lib/teraboxLink';

export default function TeraBoxForm({ initialLink, onSubmit }) {
  const [value, setValue] = useState(initialLink);
  const [error, setError] = useState('');
  useEffect(() => { setValue(initialLink); setError(''); }, [initialLink]);
  const submit = (event) => {
    event.preventDefault();
    try { const link = teraboxLink(value); setError(''); onSubmit(link); }
    catch (issue) { setError(issue.message); }
  };
  return (
    <div className="mt-6">
      <form onSubmit={submit} className="flex flex-col gap-2 rounded-2xl border border-input bg-card p-2.5 sm:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-2 px-2">
          <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">TeraBox share link</span>
          <input type="text" inputMode="url" value={value} onChange={(event) => { setValue(event.target.value); setError(''); }} maxLength={4096} placeholder="Paste your TeraBox share link…" required aria-invalid={!!error} aria-describedby={error ? 'terabox-link-error' : undefined} className="min-w-0 w-full bg-transparent py-3 text-base outline-none placeholder:text-muted-foreground" />
        </label>
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90">
          <Play className="h-4 w-4" /> Play video
        </button>
      </form>
      {error && <p id="terabox-link-error" role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}