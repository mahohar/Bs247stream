import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Copy, Check, Upload, ExternalLink } from "lucide-react";

export default function AdminImport() {
  const [info, setInfo] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.functions.invoke("setupBot", {});
        setInfo(res.data);
      } catch (e) {}
    })();
  }, []);

  const appUrl = info?.app_url || "https://YOUR-APP-URL";
  const importKey = info?.import_key || "YOUR-IMPORT-KEY";

  const script = `import asyncio
import requests
from telethon import TelegramClient

# ==== PUT YOUR VALUES HERE ====
API_ID = 123456                     # from my.telegram.org "api development tools"
API_HASH = "your_api_hash"          # from the same page
# List all your 7/8 channels here (username or -100... id) — any channel left out will not send its files
CHANNELS = [
    "@channel1",
    "@channel2",
    "-1001234567890",
]
APP_URL = "${appUrl}"
IMPORT_KEY = "${importKey}"
BATCH_SIZE = 400
# ================================

client = TelegramClient("import_session", API_ID, API_HASH)

def send_batch(files):
    r = requests.post(f"{APP_URL}/functions/bulkImport", json={"key": IMPORT_KEY, "files": files}, timeout=180)
    r.raise_for_status()
    data = r.json()
    print("batch ok:", data)
    return data.get("inserted", 0)

async def main():
    await client.start()
    grand_total = 0
    for ch in CHANNELS:
        chat = await client.get_entity(ch)
        batch, total = [], 0
        print(f"=== {ch} history scan shuru... ===")
        async for msg in client.iter_messages(chat):
            media = (getattr(msg, "document", None) or getattr(msg, "video", None)
                     or getattr(msg, "audio", None) or getattr(msg, "animation", None))
            name = getattr(media, "file_name", None) if media else None
            if name:
                batch.append({"file_name": name, "chat_id": str(msg.chat_id),
                              "message_id": msg.id, "media_type": getattr(media, "mime_type", "") or "video"})
                if len(batch) >= BATCH_SIZE:
                    total += send_batch(batch)
                    batch = []
                    print(f"{ch} — total so far: {total}")
        if batch:
            total += send_batch(batch)
        print(f"=== {ch} DONE: {total} ===")
        grand_total += total
    print("ALL CHANNELS DONE! Total imported:", grand_total)

asyncio.run(main())`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {}
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base"><Upload className="w-4 h-4 shrink-0 text-sky-400" /> One-time bulk import (1M+ old files)</h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          You need to run the Telethon script once from your own computer — it scans the channel&apos;s full history
          and imports the files here. Steps:
        </p>
        <ol className="text-sm text-slate-400 space-y-1.5 list-decimal list-inside">
          <li>Install Python, then in the terminal run: <code className="text-sky-300 font-mono text-xs">pip install telethon requests</code></li>
          <li><a href="https://my.telegram.org" target="_blank" rel="noopener noreferrer" className="text-sky-300 underline inline-flex items-center gap-1">my.telegram.org <ExternalLink className="w-3 h-3" /></a> to get the <b>api_id</b> and <b>api_hash</b></li>
          <li>Copy the script below, fill in the values and save it (e.g. <code className="font-mono text-xs text-sky-300">import.py</code>)</li>
          <li>Run it: <code className="text-sky-300 font-mono text-xs">python import.py</code> — it asks for your phone number + code once (your Telegram login)</li>
          <li>The script keeps running — a million files can take hours, do not stop it. If it stops midway, run it again (duplicates are skipped automatically).</li>
        </ol>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold">Telethon Import Script</h3>
          <button
            onClick={copy}
            className="inline-flex items-center gap-1.5 text-xs text-sky-300 border border-sky-500/30 rounded-full px-3 py-1.5 hover:bg-sky-500/10"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copied!" : "Copy script"}
          </button>
        </div>
        <pre className="bg-slate-950 border border-slate-800 rounded-xl p-3 sm:p-4 text-[10px] sm:text-[11px] leading-relaxed text-slate-300 font-mono overflow-x-auto whitespace-pre max-h-80 sm:max-h-96 overflow-y-auto">
          {script}
        </pre>
        <p className="text-[11px] text-slate-600 mt-3">
          APP_URL and IMPORT_KEY are already filled in the script — you only fill API_ID, API_HASH and CHANNELS (all your 7/8 channels).
        </p>
      </div>
    </div>
  );
}