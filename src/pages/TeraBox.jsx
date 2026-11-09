import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Film } from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import Seo from '@/components/Seo';
import TeraBoxForm from '@/components/terabox/TeraBoxForm';
import TeraBoxPanel from '@/components/terabox/TeraBoxPanel';
import useTeraBox from '@/hooks/useTeraBox';

export default function TeraBox() {
  const [params, setParams] = useSearchParams();
  const link = params.get('url') || params.get('link') || '';
  const player = useTeraBox(link);
  const submit = (url) => {
    if (url === link) { if (player.phase !== 'resolving') player.retry(); }
    else setParams({ url });
  };
  return (
    <div className="flex min-h-screen flex-col bg-background font-body text-foreground">
      <Seo
        title="bs247 TeraBox Player — Play TeraBox Videos Online"
        description="Paste a TeraBox link and play the video online on bs247 with automatic source fallback."
        path="/terabox"
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-5">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold"><ArrowLeft className="h-4 w-4" /> bs247</Link>
          <nav className="flex items-center gap-4 text-sm text-muted-foreground"><Link to="/files" className="hover:text-foreground">Files</Link><Link to="/stream" className="hover:text-foreground">Stream</Link><span aria-current="page" className="font-medium text-foreground">TeraBox</span></nav>
        </header>
        <section className="pt-10 sm:pt-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"><Film className="h-3.5 w-3.5" /> TeraBox Player</span>
          <h1 className="mt-4 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Your link. Your player.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">Play your TeraBox video here and share it as a bs247 player link. If a source fails, we try API 1 → 2 → 3 → 4 → 5, then start again.</p>
          <TeraBoxForm initialLink={link} onSubmit={submit} />
        </section>
        <TeraBoxPanel link={link} player={player} />
        <p className="pb-8 text-xs leading-relaxed text-muted-foreground">Only open videos you own or have permission to watch. Video availability and browser compatibility depend on the third-party sources; no video is uploaded to this website.</p>
      </main>
      <SiteFooter />
    </div>
  );
}