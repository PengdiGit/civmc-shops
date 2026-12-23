#!/usr/bin/env python3
"""Register the guild slash command /courier-make without removing other commands."""

import json
import os
import urllib.error
import urllib.request

APP_ID = "1582385994705928345"
GUILD_ID = "1547194944253460501"
COMMAND = {
    "name": "courier-make",
    "description": "Make the CivShops account linked to a Discord user a courier",
    "type": 1,
    "dm_permission": False,
    "options": [
        {
            "type": 6,
            "name": "user",
            "description": "Discord user whose linked CivShops account becomes a courier",
            "required": True,
        }
    ],
}


def request(method: str, path: str, body: dict | None = None):
    token = os.environ["DISCORD_BOT_TOKEN"]
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        "https://discord.com/api/v10" + path,
        data=data,
        method=method,
        headers={
            "Authorization": "Bot " + token,
            "Content-Type": "application/json",
            "User-Agent": "CivShops",
        },
    )
    try:
        with urllib.request.urlopen(req) as resp:
            raw = resp.read().decode()
            return resp.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as err:
        raise SystemExit(f"{method} {path} failed: {err.code} {err.read().decode()[:300]}")


def main() -> None:
    _, commands = request("GET", f"/applications/{APP_ID}/guilds/{GUILD_ID}/commands")
    existing = next((cmd for cmd in commands or [] if cmd.get("name") == COMMAND["name"]), None)
    if existing:
        status, saved = request(
            "PATCH",
            f"/applications/{APP_ID}/guilds/{GUILD_ID}/commands/{existing['id']}",
            COMMAND,
        )
    else:
        status, saved = request(
            "POST",
            f"/applications/{APP_ID}/guilds/{GUILD_ID}/commands",
            COMMAND,
        )
    print(status, saved.get("name"), saved.get("id"))


if __name__ == "__main__":
    main()
