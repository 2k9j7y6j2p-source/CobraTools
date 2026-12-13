import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / ".github/scripts/gerenciar_vip.py"


class VipManagerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        (self.root / "vip-users.json").write_text(
            json.dumps({"version": 1, "users": {"outra": {"status": "vip", "expires": None}}}),
            encoding="utf-8"
        )

    def run_action(self, action="conceder", nick="TesteUser", days="30"):
        return subprocess.run(
            [sys.executable, str(SCRIPT)],
            cwd=self.root,
            env={**os.environ, "VIP_ACAO": action, "VIP_NICK": nick, "VIP_DIAS": days},
            text=True,
            capture_output=True,
        )

    def users(self):
        return json.loads((self.root / "vip-users.json").read_text(encoding="utf-8"))["users"]

    def test_grant_and_renew(self):
        r = self.run_action()
        self.assertEqual(r.returncode, 0, r.stderr)
        first = self.users()["testeuser"]
        self.assertEqual(first["status"], "vip")
        self.assertIsNotNone(first["expires"])
        r = self.run_action(days="365")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertGreater(self.users()["testeuser"]["expires"], first["expires"])
        self.assertIn("outra", self.users())

    def test_permanent(self):
        r = self.run_action(nick="@TesteUser", days="0")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIsNone(self.users()["testeuser"]["expires"])

    def test_revoke(self):
        self.run_action()
        r = self.run_action(action="revogar", nick="TesteUser", days="30")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(self.users()["testeuser"]["status"], "revogado")

    def test_bad_values_do_not_change_file(self):
        for nick, days in [("../test", "30"), ("a", "30"), ("Test", "-1"), ("Test", "4000")]:
            before = self.users()
            r = self.run_action(nick=nick, days=days)
            self.assertNotEqual(r.returncode, 0)
            self.assertEqual(self.users(), before)


if __name__ == "__main__":
    unittest.main()
