#!/usr/bin/env python3
"""Gerencia a lista pública de VIP. Sem exigir chaves de acesso no userscript."""
import json
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

path = Path("vip-users.json")
data = json.loads(path.read_text(encoding="utf-8"))
if data.get("version") != 1 or not isinstance(data.get("users"), dict):
    raise ValueError("Formato vip-users.json inesperado")
nick = os.environ.get("VIP_NICK", "").strip().lower()
action = os.environ.get("VIP_ACAO", "")
if not re.fullmatch(r"@?[a-z0-9._-]{2,40}", nick):
    raise ValueError("Nick inválido: use 2 a 40 letras, números, pontos, _ ou - e @ opcional")
nick = nick.lstrip("@")
if action == "conceder":
    days_text = os.environ.get("VIP_DIAS", "")
    if not re.fullmatch(r"\d{1,4}", days_text):
        raise ValueError("Informe dias entre 0 e 3650")
    days = int(days_text)
    if days > 3650:
        raise ValueError("Duração máxima: 3650 dias")
    expire = (datetime.now(timezone.utc) + timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%SZ") if days else None
    data["users"][nick] = {"status": "vip", "expires": expire}
    print(f"VIP concedido a {nick} ({days} dias)")
elif action == "revogar":
    data["users"][nick] = {"status": "revogado", "expires": None}
    print(f"VIP revogado para {nick}")
else:
    raise ValueError("Ação desconhecida")
path.write_text(json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")
