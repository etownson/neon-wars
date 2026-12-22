# Neon Wars — Agent Instructions

## Starting the Local Dev Server

When asked to start the dev/test server, run this command directly as a background daemon without inspecting project files first:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

- Serves `index.html` at `http://127.0.0.1:8000/` (matches `.claude/launch.json`).
- Once it prints `Serving HTTP on 127.0.0.1 port 8000`, it is ready—no extra status check needed.

## Leaderboard Note

`index.html` sends leaderboard requests to the deployed Cloudflare Worker (`https://neon-wars.arturopius.workers.dev/api/leaderboard`). Because `worker.mjs` restricts CORS and `Origin` to `https://neon-wars.lamest.games`, leaderboard reads/posts will fail with `403` when running locally on `127.0.0.1` / `localhost`.
