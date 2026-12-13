#!/usr/bin/env python3
"""Deploy the actual portal using the same API as the official ShardCloud CLI."""
import io
import json
import os
import time
import uuid
import zipfile
from pathlib import Path
from urllib import error, request

BASE = "https://shardcloud.app/api"
PORTAL = "https://cobratools.shardweb.app"
FILES = (
    "index.js", "index.html", "package.json", ".shardcloud",
    "copiador-de-quarto.user.js", "copiador-claude.user.js",
)

def api(key, app_id, method, suffix, body=None, content_type=None):
    headers = {"Authorization": "Bearer " + key, "Accept": "application/json"}
    if content_type:
        headers["Content-Type"] = content_type
    req = request.Request(f"{BASE}/apps/{app_id}/{suffix}", data=body,
                          headers=headers, method=method)
    try:
        with request.urlopen(req, timeout=90) as response:
            return response.read()
    except error.HTTPError as ex:
        if ex.code in (401, 403):
            hint = "Renove SHARDCLOUD_API_KEY no GitHub e verifique a permissão nesta aplicação. Acesso negado não deve ser repetido automaticamente."
        else:
            hint = "Verifique o estado da aplicação e os registros no painel."
        raise RuntimeError(f"{method} {suffix}: HTTP {ex.code}. {hint}") from None
    except (error.URLError, TimeoutError) as ex:
        raise RuntimeError(f"{method} {suffix}: falha de conexão com ShardCloud. Verifique a rede e o painel antes de repetir.") from None

def archive():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name in FILES:
            z.write(name, name)
        for folder in ("assets",):
            for file in sorted(Path(folder).rglob("*")):
                if file.is_file() and not file.is_symlink():
                    z.write(file, file.as_posix())
    return buf.getvalue()

def multipart(payload):
    boundary = "CobraTools-" + uuid.uuid4().hex
    start = (f"--{boundary}\r\n"
             'Content-Disposition: form-data; name="project"; filename="app.zip"\r\n'
             "Content-Type: application/zip\r\n\r\n").encode()
    return start + payload + f"\r\n--{boundary}--\r\n".encode(), "multipart/form-data; boundary=" + boundary

def health(expected):
    for attempt in range(12):
        try:
            with request.urlopen(PORTAL + "/health", timeout=10) as res:
                if res.status != 200 or res.read().strip() != b"OK":
                    raise RuntimeError("health check failed")
            url = PORTAL + "/copiador-de-quarto.user.js?check=" + uuid.uuid4().hex
            with request.urlopen(url, timeout=15) as res:
                if res.read() == expected:
                    print("Portal respondeu e o userscript publicado corresponde ao GitHub.")
                    return
        except (error.URLError, TimeoutError, RuntimeError):
            pass
        if attempt < 11:
            time.sleep(10)
    raise RuntimeError("Deploy solicitado, mas o portal não confirmou a versão. Consulte os logs da aplicação.")

def main():
    key = os.environ["SHARDCLOUD_API_KEY"].strip()
    app_id = str(uuid.UUID(os.environ["SHARDCLOUD_APP_ID"]))
    if not key:
        raise RuntimeError("SHARDCLOUD_API_KEY está vazio.")
    script = Path("copiador-de-quarto.user.js").read_bytes()
    if b"// ==UserScript==" not in script[:200]:
        raise RuntimeError("Userscript inválido.")
    # Permission check before making changes.
    raw = api(key, app_id, "GET", "status")
    status = json.loads(raw).get("status")
    print("Estado inicial:", status)
    if status not in ("running", "stopped"):
        raise RuntimeError("Aplicação não está pronta para publicar. Confira o painel.")
    body, kind = multipart(archive())
    api(key, app_id, "PUT", "file", body, kind)
    print("Arquivos do portal enviados.")
    current = json.loads(api(key, app_id, "GET", "status")).get("status")
    if current == "pending":
        for _ in range(18):
            time.sleep(5)
            current = json.loads(api(key, app_id, "GET", "status")).get("status")
            if current != "pending":
                break
    if current not in ("running", "stopped"):
        raise RuntimeError("Aplicação não está pronta após o envio; consulte o painel.")
    action = "run" if current == "stopped" else "restart"
    api(key, app_id, "POST", "status", json.dumps({"status": action}).encode(), "application/json")
    health(script)

if __name__ == "__main__":
    main()
