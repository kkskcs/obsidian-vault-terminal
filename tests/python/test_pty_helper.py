import base64
import json
import os
import select
import subprocess
import sys
import time
import types
import unittest
from unittest.mock import MagicMock


REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PYTHON_DIR = os.path.join(REPO_ROOT, "python")


class PosixPtyHelperTest(unittest.TestCase):
    @unittest.skipIf(os.name == "nt", "POSIX only")
    def test_spawn_write_and_exit_code(self):
        helper = os.path.join(PYTHON_DIR, "pty_helper.py")
        proc = subprocess.Popen(
            [sys.executable, helper],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
        )
        assert proc.stdin is not None
        assert proc.stdout is not None

        try:
            init_msg = {
                "type": "init",
                "shell": "/bin/sh",
                "args": [],
                "cwd": REPO_ROOT,
                "cols": 80,
                "rows": 24,
                "env": {"TERM": "xterm-256color"},
            }
            # Send init + write together to verify pipelined stdin handling
            proc.stdin.write(json.dumps(init_msg) + "\n")
            proc.stdin.write(
                json.dumps(
                    {
                        "type": "write",
                        "data": base64.b64encode(b"echo VT_OK\nexit 7\n").decode("ascii"),
                    }
                )
                + "\n"
            )
            proc.stdin.flush()

            outputs = []
            exit_code = None
            deadline = time.monotonic() + 5.0
            while time.monotonic() < deadline:
                remaining = max(0.05, deadline - time.monotonic())
                ready, _, _ = select.select([proc.stdout], [], [], remaining)
                if not ready:
                    continue
                line = proc.stdout.readline()
                if not line:
                    break
                msg = json.loads(line)
                if msg["type"] == "data":
                    outputs.append(base64.b64decode(msg["data"]).decode("utf-8", errors="replace"))
                elif msg["type"] == "exit":
                    exit_code = msg["exitCode"]
                    break

            self.assertIsNotNone(exit_code, "Timed out waiting for pty_helper exit event")
            proc.wait(timeout=2)
            self.assertIn("VT_OK", "".join(outputs))
            self.assertEqual(exit_code, 7)
        finally:
            if proc.poll() is None:
                proc.kill()
                proc.wait(timeout=2)


class WinptyBackendUnitTest(unittest.TestCase):
    def test_winpty_handles_data_write_and_eof_without_spinning(self):
        fake_winpty = types.ModuleType("winpty")
        fake_proc = MagicMock()
        fake_proc.isalive.side_effect = [True, False]
        fake_proc.read.side_effect = ["hello", EOFError()]
        fake_proc.exitstatus = 0
        fake_winpty.PtyProcess = MagicMock()
        fake_winpty.PtyProcess.spawn.return_value = fake_proc

        sys.path.insert(0, PYTHON_DIR)
        old_winpty = sys.modules.get("winpty")
        sys.modules["winpty"] = fake_winpty
        try:
            from backends.winpty_backend import run

            sent = []
            commands = iter(
                [
                    {"type": "write", "data": base64.b64encode(b"ls\n").decode("ascii")},
                    None,
                ]
            )
            run(
                {"shell": "powershell", "args": [], "cwd": REPO_ROOT, "cols": 80, "rows": 24},
                sent.append,
                lambda: next(commands, None),
            )
            types_sent = [m["type"] for m in sent]
            self.assertIn("exit", types_sent)
        finally:
            if old_winpty is not None:
                sys.modules["winpty"] = old_winpty
            else:
                sys.modules.pop("winpty", None)


if __name__ == "__main__":
    unittest.main()
