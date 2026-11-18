export default function CineFilePicker({ groups, groupId, fileIndex, onGroup, onFile }) {
  const selected = groups.find(group => group.id === groupId) || groups[0];
  if (!selected) return <p className="px-4 pb-4 text-sm text-muted-foreground">The original source has not published files for this title.</p>;
  const input = "mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-base text-foreground";
  return (
    <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
      <label className="text-xs text-muted-foreground">Movie / season and episode
        <select value={selected.id} onChange={event => onGroup(event.target.value)} className={input}>
          {groups.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
        </select>
      </label>
      <label className="text-xs text-muted-foreground">File quality and size
        <select value={fileIndex} onChange={event => onFile(Number(event.target.value))} className={input}>
          {selected.files.map(file => <option key={file.index} value={file.index}>{file.quality}{file.size ? ` · ${file.size}` : ""} · {file.label}</option>)}
        </select>
      </label>
    </div>
  );
}