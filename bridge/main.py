# Telegram file -> direct stream / download link bridge.
#
# Isme mahohar/file2link (DxStreamerBot) ka proven range-streaming logic use hua hai,
# lekin isme bot ke chat ke bajaye ek chhota HTTP API hai jo website call karti hai:
#
#   GET  /health                -> { "ok": true, "account": "@username" }
#   POST /stream                -> body { chat_id, message_id, file_name }
#                                  reply { "url": "https://.../v/<token>" }
#   GET  /v/<token>             -> file bytes (HTTP Range support ke saath)
#
# Dono POST/GET API calls me header X-Bridge-Key aana chahiye (wahi key app ke
# Admin -> Bridge panel me daalni hai).
#
# Env vars (host par set karo, app me nahi):
#   API_ID, API_HASH     -> my.telegram.org se
#   SESSION_STRING       -> optional: user account (private channels ke liye best)
#   BOT_TOKEN            -> bot token (bot ko channels me admin banana padega)
#   BRIDGE_KEY           -> koi lamba random string
#   PORT                 -> host deta hai, default 8080

import asyncio
import hashlib
import hmac
import logging
import math
import os
import secrets
import time

from aiohttp import web
from pyrogram import Client, raw
from pyrogram.errors import AuthBytesInvalid
from pyrogram.file_id import FileId, FileType
from pyrogram.session import Auth, Session

API_ID = int(os.environ.get("API_ID") or 0)
API_HASH = os.environ.get("API_HASH") or ""
BOT_TOKEN = os.environ.get("BOT_TOKEN") or ""
SESSION_STRING = os.environ.get("SESSION_STRING") or ""
BRIDGE_KEY = os.environ.get("BRIDGE_KEY") or ""
PORT = int(os.environ.get("PORT") or 8080)

CHUNK = 1024 * 1024
TOKEN_TTL = 6 * 3600
FILE_CACHE_TTL = 30 * 60

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("bridge")


def build_client():
    if SESSION_STRING:
        return Client("bridge", api_id=API_ID, api_hash=API_HASH, session_string=SESSION_STRING, in_memory=True)
    return Client("bridge", api_id=API_ID, api_hash=API_HASH, bot_token=BOT_TOKEN, in_memory=True)


tg = build_client()

tokens = {}   # token -> { key, exp }
files = {}    # (chat_id, message_id) -> { file_id, name, mime, size, at }


def pick_media(message):
    for attr in ("document", "video", "audio", "voice", "video_note", "animation", "photo"):
        media = getattr(message, attr, None)
        if media is not None:
            return media
    return None


async def resolve(chat_id, message_id):
    key = (str(chat_id), int(message_id))
    cached = files.get(key)
    if cached and time.time() - cached["at"] < FILE_CACHE_TTL:
        return cached

    message = await tg.get_messages(int(chat_id), int(message_id))
    media = pick_media(message) if message else None
    if media is None or not getattr(media, "file_id", None):
        raise web.HTTPNotFound(text="media not found in this message")

    info = {
        "file_id": FileId.decode(media.file_id),
        "name": getattr(media, "file_name", None) or "",
        "mime": getattr(media, "mime_type", None) or "application/octet-stream",
        "size": int(getattr(media, "file_size", 0) or 0),
        "at": time.time(),
    }
    files[key] = info
    return info


async def ensure_media_session(client, file_id):
    session = client.media_sessions.get(file_id.dc_id)
    if session is not None:
        return session

    if file_id.dc_id != await client.storage.dc_id():
        session = Session(
            client,
            file_id.dc_id,
            await Auth(client, file_id.dc_id, await client.storage.test_mode()).create(),
            await client.storage.test_mode(),
            is_media=True,
        )
        await session.start()
        for _ in range(6):
            exported = await client.invoke(raw.functions.auth.ExportAuthorization(dc_id=file_id.dc_id))
            try:
                await session.send(raw.functions.auth.ImportAuthorization(id=exported.id, bytes=exported.bytes))
                break
            except AuthBytesInvalid:
                continue
        else:
            await session.stop()
            raise AuthBytesInvalid
    else:
        session = Session(
            client,
            file_id.dc_id,
            await client.storage.auth_key(),
            await client.storage.test_mode(),
            is_media=True,
        )
        await session.start()

    client.media_sessions[file_id.dc_id] = session
    return session


def build_location(file_id):
    if file_id.file_type == FileType.PHOTO:
        return raw.types.InputPhotoFileLocation(
            id=file_id.media_id,
            access_hash=file_id.access_hash,
            file_reference=file_id.file_reference,
            thumb_size=file_id.thumbnail_size,
        )
    return raw.types.InputDocumentFileLocation(
        id=file_id.media_id,
        access_hash=file_id.access_hash,
        file_reference=file_id.file_reference,
        thumb_size=file_id.thumbnail_size,
    )


async def yield_file(file_id, offset, first_cut, last_cut, part_count):
    session = await ensure_media_session(tg, file_id)
    location = build_location(file_id)
    current = 1

    result = await session.send(raw.functions.upload.GetFile(location=location, offset=offset, limit=CHUNK))
    if not isinstance(result, raw.types.upload.File):
        return

    while True:
        chunk = result.bytes
        if not chunk:
            break
        if part_count == 1:
            yield chunk[first_cut:last_cut]
        elif current == 1:
            yield chunk[first_cut:]
        elif current == part_count:
            yield chunk[:last_cut]
        else:
            yield chunk

        current += 1
        offset += CHUNK
        if current > part_count:
            break

        result = await session.send(raw.functions.upload.GetFile(location=location, offset=offset, limit=CHUNK))


def check_key(request):
    if not BRIDGE_KEY or request.headers.get("X-Bridge-Key") != BRIDGE_KEY:
        raise web.HTTPUnauthorized(text="invalid bridge key")


async def health(request):
    check_key(request)
    me = await tg.get_me()
    account = f"@{me.username}" if getattr(me, "username", None) else str(me.id)
    return web.json_response({"ok": True, "account": account})


async def create_stream(request):
    check_key(request)
    try:
        body = await request.json()
    except Exception:
        raise web.HTTPBadRequest(text="json body required")

    chat_id = body.get("chat_id")
    message_id = body.get("message_id")
    if not chat_id or not message_id:
        raise web.HTTPBadRequest(text="chat_id and message_id required")

    info = await resolve(chat_id, message_id)
    token = secrets.token_urlsafe(18)
    tokens[token] = {"key": (str(chat_id), int(message_id)), "exp": time.time() + TOKEN_TTL}

    return web.json_response({
        "url": f"{request.url.origin()}/v/{token}",
        "name": info["name"] or body.get("file_name") or "",
        "mime": info["mime"],
        "size": info["size"],
    })


async def serve_file(request):
    token = request.match_info["token"]
    entry = tokens.get(token)
    if not entry or entry["exp"] < time.time():
        raise web.HTTPNotFound(text="link expired")

    chat_id, message_id = entry["key"]
    info = await resolve(chat_id, message_id)
    file_id = info["file_id"]
    size = info["size"]
    if not size:
        raise web.HTTPNotFound(text="empty media")

    rng = request.http_range
    if rng.start is None and rng.stop is None:
        start, end = 0, size - 1
    else:
        start = rng.start or 0
        if start < 0:
            start = max(0, size + start)
        end = min(rng.stop - 1, size - 1) if rng.stop is not None else size - 1

    if start < 0 or start >= size or end < start:
        return web.Response(
            status=416,
            body=b"416: range not satisfiable",
            headers={"Content-Range": f"bytes */{size}"},
        )

    offset = start - (start % CHUNK)
    first_cut = start - offset
    last_cut = end % CHUNK + 1
    length = end - start + 1
    part_count = end // CHUNK - offset // CHUNK + 1
    ranged = request.headers.get("Range") is not None

    name = (info["name"] or f"{message_id}.bin").replace('"', "")
    headers = {
        "Content-Type": info["mime"],
        "Content-Length": str(length),
        "Accept-Ranges": "bytes",
        "Content-Disposition": f'attachment; filename="{name}"',
        "Cache-Control": "private, max-age=0",
    }

    if ranged:
        headers["Content-Range"] = f"bytes {start}-{end}/{size}"

    if request.method == "HEAD":
        return web.Response(status=206 if ranged else 200, headers=headers)

    return web.Response(
        status=206 if ranged else 200,
        body=yield_file(file_id, offset, first_cut, last_cut, part_count),
        headers=headers,
    )


def thumb_signature(chat_id, message_id):
    return hmac.new(
        BRIDGE_KEY.encode(),
        f"{chat_id}:{message_id}".encode(),
        hashlib.sha256,
    ).hexdigest()[:32]


async def serve_thumb(request):
    chat_id = request.query.get("chat_id", "")
    message_id = request.query.get("message_id", "")
    sig = request.query.get("sig", "")
    if not chat_id or not message_id or not sig:
        raise web.HTTPBadRequest(text="chat_id, message_id and sig required")
    if not hmac.compare_digest(sig, thumb_signature(chat_id, message_id)):
        raise web.HTTPUnauthorized(text="bad signature")

    message = await tg.get_messages(int(chat_id), int(message_id))
    media = pick_media(message) if message else None
    thumbs = getattr(media, "thumbs", None) if media else None
    if not thumbs:
        raise web.HTTPNotFound(text="no thumbnail in this message")

    best = max(thumbs, key=lambda t: (getattr(t, "width", 0) or 0) * (getattr(t, "height", 0) or 0))
    data = await tg.download_media(best.file_id, in_memory=True)
    if not data:
        raise web.HTTPNotFound(text="thumbnail unavailable")
    payload = data.getvalue() if hasattr(data, "getvalue") else bytes(data)
    return web.Response(
        body=payload,
        content_type="image/jpeg",
        headers={"Cache-Control": "public, max-age=86400"},
    )


async def on_startup(_app):
    await tg.start()
    me = await tg.get_me()
    log.info("bridge ready as %s", getattr(me, "username", None) or me.id)


async def on_cleanup(_app):
    await tg.stop()


def main():
    missing = [k for k, v in {
        "API_ID": API_ID,
        "API_HASH": API_HASH,
        "BOT_TOKEN or SESSION_STRING": BOT_TOKEN or SESSION_STRING,
        "BRIDGE_KEY": BRIDGE_KEY,
    }.items() if not v]
    if missing:
        raise SystemExit("missing env: " + ", ".join(missing))

    server = web.Application(client_max_size=1024 ** 2)
    server.router.add_get("/health", health)
    server.router.add_post("/stream", create_stream)
    # aiohttp add_get already registers HEAD; adding it again crashes startup.
    server.router.add_get("/v/{token}", serve_file)
    server.router.add_get("/thumb", serve_thumb)
    server.on_startup.append(on_startup)
    server.on_cleanup.append(on_cleanup)

    log.info("starting on port %s", PORT)
    web.run_app(server, host="0.0.0.0", port=PORT)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass