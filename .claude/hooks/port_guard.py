"""開発サーバーを、必ず指定のポートで起動するための仕組み (CLAUDE.md)。

フックとして呼ばれたとき: サーバーを起動する直前に、指定のポートを使っているプログラムを止める。
別のポートを指定した起動は禁止する。
手で使うとき: python3 -I .claude/hooks/port_guard.py backend frontend
"""

import json
import os
import signal
import subprocess
import sys
import time

sys.dont_write_bytecode = True  # __pycache__ を残さない
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from git_guard import decide, split_commands  # noqa: E402

PORTS = {"backend": 8080, "frontend": 5173}
PORT_OPTIONS = ("--port", "server.port", "SERVER_PORT=")


def output_of(*command):
    return subprocess.run(command, capture_output=True, text=True).stdout.split("\n")


def listeners(port):
    """ポートで待ち受けているプログラムの番号。接続しているだけのブラウザなどは含めない。"""
    lines = output_of("lsof", "-nP", "-t", f"-iTCP:{port}", "-sTCP:LISTEN")
    return [int(line) for line in lines if line]


def wait_until_free(port, seconds):
    deadline = time.time() + seconds
    while listeners(port):
        if time.time() > deadline:
            return False
        time.sleep(0.2)
    return True


def free(port):
    """ポートを空けて、止めたものの説明を返す。空けられなければ RuntimeError。"""
    stopped = []
    for pid in listeners(port):
        name = output_of("ps", "-p", str(pid), "-o", "comm=")[0]
        if "docker" in name.lower():
            # Docker 本体を止めるとデータベースまで止まるので、ポートを使うコンテナだけを止める
            for container in output_of("docker", "ps", "--filter", f"publish={port}",
                                       "--format", "{{.Names}}"):
                if container:
                    subprocess.run(["docker", "stop", container], capture_output=True)
                    stopped.append(f"コンテナ {container}")
            continue
        try:
            os.kill(pid, signal.SIGTERM)
        except ProcessLookupError:
            continue
        except PermissionError:
            raise RuntimeError(f"ポート {port} を使う {name} (PID {pid}) を止める権限がありません。")
        stopped.append(f"{os.path.basename(name)} (PID {pid})")

    if not wait_until_free(port, 5):
        for pid in listeners(port):  # 終了の依頼に応じない場合は、強制終了する
            if "docker" not in output_of("ps", "-p", str(pid), "-o", "comm=")[0].lower():
                os.kill(pid, signal.SIGKILL)
        if not wait_until_free(port, 3):
            raise RuntimeError(f"ポート {port} を空けられませんでした。")

    return f"ポート {port} を空けるため、{'、'.join(stopped)} を止めました。" if stopped else None


def servers_started_by(line):
    """コマンドの行が起動するサーバーの名前を返す。"""
    names = set()
    for words in split_commands(line):
        while words and "=" in words[0] and not words[0].startswith("-"):
            words = words[1:]  # 先頭の「名前=値」を読み飛ばす
        if not words:
            continue
        program, args = os.path.basename(words[0]), words[1:]
        if program in ("gradlew", "gradle") and any(a.endswith("bootRun") for a in args):
            names.add("backend")
        elif program == "npm" and "dev" in args:
            names.add("frontend")
        elif (program == "vite" or (program == "npx" and args[:1] == ["vite"])) \
                and "build" not in args:
            names.add("frontend")
    return names


def check(data):
    tool_input = data.get("tool_input", {})
    if data.get("tool_name") == "Bash":
        line = tool_input.get("command", "")
        try:
            names = servers_started_by(line)
            words = [word for command in split_commands(line) for word in command]
        except ValueError:  # 引用符の対応が取れず、解析できない
            return
        if names and any(option in word for word in words for option in PORT_OPTIONS):
            decide("deny", "ポートは変更できません。バックエンドは 8080、フロントエンドは 5173 で"
                           "起動してください。使用中のポートは、起動の前に自動で空きます。")
    else:  # アプリ内ブラウザの preview_start
        names = {tool_input.get("name")} & set(PORTS)

    try:
        messages = [message for name in sorted(names) if (message := free(PORTS[name]))]
    except RuntimeError as error:
        decide("deny", str(error))
    if messages:
        text = "".join(messages)
        print(json.dumps({"systemMessage": text, "hookSpecificOutput": {
            "hookEventName": "PreToolUse", "additionalContext": text}}, ensure_ascii=False))


def main():
    if len(sys.argv) > 1:
        for name in sys.argv[1:]:
            if name not in PORTS:
                sys.exit(f"指定できる名前は {', '.join(PORTS)} です。")
            print(free(PORTS[name]) or f"ポート {PORTS[name]} は空いています。")
    else:
        check(json.load(sys.stdin))


if __name__ == "__main__":
    main()
