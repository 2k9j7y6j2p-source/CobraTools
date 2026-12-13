#!/usr/bin/env python3
"""Publica um arquivo de versão no gerenciador de arquivos de uma aplicação Shard Cloud.

API documentada: POST https://shardcloud.app/api/apps/{app_id}/files
Autenticação: Authorization: Bearer <token>
Corpo: {"path": "nome-do-arquivo", "content": "conteúdo UTF-8"}
"""
import json
import os
from pathlib import Path
from urllib import error, request


def main():
    key = os.environ["SHARDCLOUD_API_KEY"]
    app_id = os.environ["SHARDCLOUD_APP_ID"]
    filename = os.environ["FILE_NAME"]
    # Caminho na raiz evita depender de subpastas que talvez ainda não existam na aplicação.
    if Path(filename).name != filename or not filename.endswith(".user.js"):
        raise ValueError("Nome de userscript inválido")
    content = Path(filename).read_text(encoding="utf-8")
    if "// ==UserScript==" not in content[:200]:
        raise ValueError("O arquivo não parece ser um userscript Tampermonkey")
    data = json.dumps({"path": filename, "content": content}, ensure_ascii=False).encode("utf-8")
    req = request.Request(
        f"https://shardcloud.app/api/apps/{app_id}/files",
        data=data,
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with request.urlopen(req, timeout=60) as response:
            if response.status != 201:
                raise RuntimeError(f"Shard Cloud retornou HTTP {response.status}")
            print(f"Publicado: {filename} (HTTP {response.status})")
    except error.HTTPError as ex:
        # Não imprimir Authorization, chave nem payload em logs.
        raise RuntimeError(
            f"Falha ao publicar no Shard Cloud: HTTP {ex.code}. "
            "Confira o secret, permissões e se o arquivo já existe."
        ) from None


if __name__ == "__main__":
    main()
