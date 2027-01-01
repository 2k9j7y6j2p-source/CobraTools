#!/usr/bin/env python3
"""Deploy the actual portal using the same API as the official ShardCloud CLI."""
import io
import difflib
from html.parser import HTMLParser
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
    "index.js", "index.html", "architect.html", "cobra-architect.user.js",
    "package.json", "package-lock.json", ".shardcloud",
    "copiador-de-quarto.user.js", "copiador-claude.user.js",
    "Cobra-Tool.user.js", "legacy/copiador-de-quarto.user.js", "scripts/sync-portal.cjs",
    "scripts/check-release.js", "tests/architect.test.cjs", "tests/architect-native.test.cjs", "tests/portal-tabs.test.cjs",
    "cobra-architect-native.js", "cobra-experience.js", "tests/experience.test.cjs", "cobra-decor-collector.js", "tests/decor-collector.test.cjs",
)

def api(key, app_id, method, suffix, body=None, content_type=None):
    endpoint = f"apps/{app_id}/{suffix}" if app_id else suffix
    headers = {"Authorization": "Bearer " + key, "Accept": "application/json"}
    if content_type:
        headers["Content-Type"] = content_type
    req = request.Request(f"{BASE}/{endpoint}", data=body,
                          headers=headers, method=method)
    try:
        with request.urlopen(req, timeout=90) as response:
            return response.read()
    except error.HTTPError as ex:
        content_kind = ex.headers.get_content_type()
        challenged = ex.headers.get("cf-mitigated", "") == "challenge"
        if ex.code in (401, 403):
            if challenged or content_kind == "text/html":
                hint = "Resposta HTML ou desafio de proteção da hospedagem; não confirma que a chave esteja inválida. Consulte o suporte ShardCloud sobre acesso à API pelo GitHub Actions."
            elif not app_id and suffix == "user/me":
                hint = "A autenticação da conta foi recusada. Verifique com a ShardCloud a validade e permissões da chave já cadastrada."
            else:
                hint = "Acesso ao recurso recusado. Confira a aplicação, conta e permissões na ShardCloud."
        else:
            hint = "Verifique o estado da aplicação e os registros no painel."
        raise RuntimeError(f"{method} {endpoint}: HTTP {ex.code} ({content_kind}). {hint}") from None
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

class PortalHTML(HTMLParser):
    """Compare visible content and navigation, not proxy-injected scripts."""
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.text = []
        self.links = []
        self.ids = set()
        self.ignored = None
        self.feed(source.decode("utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        if self.ignored:
            return
        if tag in ("script", "style"):
            self.ignored = tag
            return
        values = dict(attrs)
        if tag == "a" and "href" in values:
            self.links.append(values["href"])
        if values.get("id"):
            self.ids.add(values["id"])

    def handle_endtag(self, tag):
        if tag == self.ignored:
            self.ignored = None

    def handle_data(self, data):
        if not self.ignored:
            self.text.append(data)

    def visible_text(self):
        return " ".join(" ".join(self.text).split())


def verify_portal_html(expected, actual):
    reference = PortalHTML(expected)
    published = PortalHTML(actual)
    missing_ids = sorted(reference.ids - published.ids)
    missing_links = sorted(set(reference.links) - set(published.links))
    if missing_ids or missing_links:
        raise RuntimeError(f"HTML: se\u00e7\u00f5es ausentes={missing_ids}; links ausentes={missing_links}")
    if reference.visible_text() != published.visible_text():
        a = reference.visible_text().split()
        b = published.visible_text().split()
        op = next((item for item in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if item[0] != "equal"), None)
        if op:
            _, i, j, k, l = op
            raise RuntimeError(f"HTML: texto divergente; esperado={' '.join(a[i:min(j,i+12)])!r}; recebido={' '.join(b[k:min(l,k+12)])!r}; bytes={len(actual)}")
        raise RuntimeError("HTML: texto publicado diverge")
    if reference.links != published.links:
        raise RuntimeError("HTML: ordem ou quantidade de links divergente")



def health(expected, expected_html=None):
    if expected_html is None:
        expected_html = Path("index.html").read_bytes()

    def read_route(route):
        url = PORTAL + route + "?check=" + uuid.uuid4().hex
        req = request.Request(url, headers={"Cache-Control": "no-cache", "Accept-Encoding": "identity", "User-Agent": "CobraTools-Deploy/1.0"})
        with request.urlopen(req, timeout=15) as res:
            if res.status != 200:
                raise RuntimeError(f"{route}: HTTP {res.status}")
            return res.read()

    for attempt in range(18):
        try:
            if read_route("/health").strip() != b"OK":
                raise RuntimeError("/health: resposta inesperada")
            if read_route("/Cobra-Tool.user.js") != Path("Cobra-Tool.user.js").read_bytes():
                raise RuntimeError("Cobra Tool publicado diverge da distribuição")
            if read_route("/copiador-de-quarto.user.js") != expected:
                raise RuntimeError("Userscript publicado não corresponde ao commit")
            verify_portal_html(expected_html, read_route("/"))
            architect_source = Path("architect.html").read_bytes()
            architect_published = read_route("/architect.html")
            verify_portal_html(architect_source, architect_published)
            module = Path("cobra-architect.user.js").read_bytes()
            if module not in architect_published:
                raise RuntimeError("Editor Architect publicado não contém o módulo aprovado")
            if read_route("/cobra-architect.user.js") != module:
                raise RuntimeError("Módulo Architect publicado diverge do commit")
            print("Portal, Architect, versão do rodapé, texto, links, seções e userscripts conferidos.", flush=True)
            return
        except (error.URLError, TimeoutError, RuntimeError) as ex:
            print(f"Verificação {attempt + 1}/18: {ex}", flush=True)
        if attempt < 17:
            time.sleep(10)
    raise RuntimeError("Deploy solicitado, mas o portal não confirmou HTML e userscript. Consulte os diagnósticos acima.")

def main():
    key = os.environ["SHARDCLOUD_API_KEY"].strip()
    app_id = str(uuid.UUID(os.environ["SHARDCLOUD_APP_ID"]))
    if not key:
        raise RuntimeError("SHARDCLOUD_API_KEY está vazio.")
    script = Path("copiador-de-quarto.user.js").read_bytes()
    if b"// ==UserScript==" not in script[:200]:
        raise RuntimeError("Userscript inválido.")
    # Separate account authentication from access to the configured app.
    identity = json.loads(api(key, None, "GET", "user/me"))
    if not isinstance(identity, dict) or not identity.get("user"):
        raise RuntimeError("API não confirmou a identidade da conta.")
    print("Autenticação da conta: OK", flush=True)
    apps = json.loads(api(key, None, "GET", "apps?q=true"))
    if not isinstance(apps, list):
        raise RuntimeError("Formato inesperado na lista de aplicações.")
    entries = [item["app"] for item in apps if isinstance(item, dict) and isinstance(item.get("app"), dict)]
    app = next((item for item in entries if str(item.get("id")) == app_id), None)
    if app is None:
        matches = [item for item in entries if str(item.get("subdomain", "")).lower() == "cobratools"]
        if len(matches) == 1:
            candidate = str(uuid.UUID(str(matches[0]["id"])))
            raise RuntimeError("ID configurado não está acessível. O portal CobraTools aparece nesta conta com ID " + candidate + ". Confirme o ID antes de alterar o workflow.")
        raise RuntimeError("Chave autenticada, mas o ID da aplicação não está na lista acessível. Confira a conta/workspace e o ID no painel.")
    print("Aplicação configurada acessível: OK", flush=True)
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
