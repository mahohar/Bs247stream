export default function TvPlaybackNotice({ failure, onRetry }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-background/95 p-4 text-center sm:p-6" role="alert">
      <div className="max-w-lg">
        <p className="text-sm font-semibold">This channel could not play here</p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{failure || "No playable source is available in this browser."}</p>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          HLS and MPEG-TS/FLV are supported. A player cannot repair missing links, bypass provider restrictions, or decode every codec. A failed request here does not mean the channel is offline for everyone.
        </p>
        <button type="button" onClick={onRetry} className="mt-3 rounded-full bg-secondary px-4 py-2 text-xs font-semibold text-foreground">Retry</button>
      </div>
    </div>
  );
}