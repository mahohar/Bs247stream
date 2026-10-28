import { RotateCw, Loader2 } from "lucide-react";

export default function StreamPlayer({ src, title, loading, onReload }) {
  return (
    <div className="relative rounded-2xl overflow-hidden bg-black border border-slate-800">
      {loading ? (
        <div className="aspect-video flex items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
        </div>
      ) : (
        <iframe
          src={src}
          title={`${title} player`}
          allowFullScreen
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          referrerPolicy="origin"
          className="w-full aspect-video"
        />
      )}
      {!loading && (
        <button
          onClick={onReload}
          aria-label="Player reload karo"
          className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-slate-950/80 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center backdrop-blur"
        >
          <RotateCw className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}