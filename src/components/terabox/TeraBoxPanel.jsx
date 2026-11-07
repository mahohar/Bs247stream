import { Loader2, Play, AlertCircle } from 'lucide-react';
import TeraBoxVideo from '@/components/terabox/TeraBoxVideo';
import TeraBoxControls from '@/components/terabox/TeraBoxControls';
import { TERA_PROVIDER_COUNT } from '@/lib/teraboxLink';

export default function TeraBoxPanel({ link, player }) {
  const loading = player.phase === 'resolving' || player.phase === 'cooldown';
  const total = Math.max(1, player.total || TERA_PROVIDER_COUNT);
  return (
    <section className="mt-8 pb-12" aria-label="TeraBox player">
      {player.phase === 'idle' ? (
        <div className="rounded-2xl border border-dashed border-border bg-card py-16 text-center text-muted-foreground"><Play className="mx-auto mb-3 h-8 w-8" /><p className="text-sm">Paste a TeraBox video link above to start.</p></div>
      ) : player.phase === 'error' ? (
        <p role="alert" className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-card p-4 text-sm text-destructive"><AlertCircle className="h-4 w-4 shrink-0" />{player.message}</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
            {Array.from({ length: total }, (_, index) => index).map((provider) => <span key={provider} className={`rounded-full border px-3 py-1.5 ${provider === player.provider ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground'}`}>API {provider + 1}</span>)}
            {player.cycle > 1 && <span className="text-muted-foreground">Cycle {player.cycle}</span>}
          </div>
          {player.files.length > 1 && <label className="mb-4 block text-sm">Video<select value={player.selectedName} onChange={(event) => player.select(event.target.value)} className="mt-2 w-full rounded-xl border border-input bg-card p-3 text-base">{player.files.map((file) => <option key={file.name} value={file.name}>{file.name}</option>)}</select></label>}
          {player.file ? <>
            <div className="mb-3"><h2 className="break-words text-base font-semibold">{player.file.name}</h2>{player.file.size && <p className="mt-1 text-xs text-muted-foreground">{player.file.size}</p>}</div>
            <TeraBoxVideo key={`${player.provider}-${player.cycle}-${player.file.name}`} file={player.file} onFailure={player.fail} onProgress={player.progress} getPosition={player.getPosition} />
            {player.file.download_url && <a href={player.file.download_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground">Download / open file</a>}
          </> : <div role="status" className="flex aspect-video flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-muted px-6 text-center text-muted-foreground">{loading && <Loader2 className="h-7 w-7 animate-spin" />}<p className="max-w-sm text-sm">{player.message}</p></div>}
          <TeraBoxControls link={link} phase={player.phase} onRetry={player.retry} onStop={player.stop} />
        </>
      )}
    </section>
  );
}