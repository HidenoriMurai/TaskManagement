"""Claude Code がコマンドを実行する前に、Git の運用ルール (CLAUDE.md) を確認する。

うっかりした違反を防ぐためのもので、すべての書き方は検出できない。
main の最終的な守りは GitHub の Ruleset が担う。
"""

import json
import re
import shlex
import subprocess
import sys

BRANCH_NAME = re.compile(r"(feature|fix|docs|chore)/\d+-[a-z0-9]+(-[a-z0-9]+)*")
SEPARATORS = set("();<>|&\n")


def decide(decision, reason):
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": decision,
        "permissionDecisionReason": reason,
    }}, ensure_ascii=False))
    sys.exit(0)


def split_commands(line):
    """コマンドの行を、&& や ; などの区切りで 1 つずつに分ける。"""
    lexer = shlex.shlex(line, posix=True, punctuation_chars="();<>|&\n")
    lexer.whitespace = " \t\r"
    lexer.whitespace_split = True
    lexer.commenters = ""
    words = []
    for token in lexer:
        if set(token) <= SEPARATORS:
            yield words
            words = []
        else:
            words.append(token)
    yield words


def current_branch(cwd):
    result = subprocess.run(["git", "-C", cwd, "branch", "--show-current"],
                            capture_output=True, text=True)
    return result.stdout.strip()


def new_branch_name(sub, args):
    """ブランチを作る、または改名するコマンドなら、新しい名前を返す。"""
    flags = {"switch": ("-c", "-C", "--create", "--force-create"),
             "checkout": ("-b", "-B")}.get(sub, ())
    for i, arg in enumerate(args[:-1]):
        if arg in flags:
            return args[i + 1]
    if sub == "branch" and args:
        if args[0] in ("-m", "-M", "--move"):
            return args[-1]
        if not args[0].startswith("-"):
            return args[0]
    return None


def check_push(args, branch):
    if {"--all", "--mirror"} & set(args):
        decide("deny", "main も送られるため、--all と --mirror は使えません。")
    positional = [a for a in args if not a.startswith("-")]
    refspecs = positional[1:] or ["HEAD"]  # 先頭は origin などの送り先
    for refspec in refspecs:
        target = refspec.lstrip("+").split(":")[-1].removeprefix("refs/heads/")
        if target == "HEAD":
            target = branch
        if target == "main":
            decide("deny", "main への直接プッシュは禁止です。Issue 用のブランチから PR を作ってください。")


def main():
    data = json.load(sys.stdin)
    line = data.get("tool_input", {}).get("command", "")
    cwd = data.get("cwd") or "."
    branch = None  # 同じ行の中でブランチを切り替える場合に備えて覚えておく

    try:
        commands = list(split_commands(line))
    except ValueError:  # 引用符の対応が取れず、解析できない
        return

    merges_pr = False

    for words in commands:
        if words[:3] == ["gh", "pr", "merge"]:
            merges_pr = True  # 後ろのコマンドに違反があれば禁止を優先する
        if "git" not in words:
            continue
        args = words[words.index("git") + 1:]
        repo = cwd
        while args and args[0].startswith("-"):  # git -C <場所> などを読み飛ばす
            if args[0] == "-C" and len(args) > 1:
                repo = args[1]
            args = args[2:] if args[0] in ("-C", "-c") else args[1:]
        if not args:
            continue
        sub, args = args[0], args[1:]
        if branch is None:
            branch = current_branch(repo)

        name = new_branch_name(sub, args)
        if name and not BRANCH_NAME.fullmatch(name):
            decide("deny", f"ブランチ名 '{name}' は形式に合いません。"
                           "「種類/Issue番号-内容」(例: feature/12-board-api) にしてください。")

        if sub in ("switch", "checkout"):
            if name:
                branch = name
            elif args and not args[0].startswith("-"):
                branch = args[0]
        elif sub in ("commit", "cherry-pick", "revert") and branch == "main":
            decide("deny", "main への直接コミットは禁止です。先に Issue とブランチを作ってください。")
        elif sub == "push":
            check_push(args, branch)

    if merges_pr:
        decide("ask", "PR のマージは、利用者がはっきり指示したときだけ行います。")


if __name__ == "__main__":
    main()
