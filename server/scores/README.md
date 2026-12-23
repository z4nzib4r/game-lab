# Arcade score server

One Cloudflare Worker (`worker.js`) and one D1 table (`schema.sql`) that hold the shared high scores. Pushing to `main` does not deploy it; run the commands below from this folder.

## First-time setup

You need Node and a free Cloudflare account.

1. `npx wrangler login`
2. `npx wrangler d1 create arcade-scores`, then paste the `database_id` it prints into `wrangler.toml` (it is not a secret; commit it).
3. `npx wrangler d1 execute arcade-scores --remote --file schema.sql`
4. `npx wrangler deploy`, which prints the Worker's address.
5. Put that address, with `/scores` on the end, in `SCORES_URL` in `games/volt-ronin/index.html`.

After changing `worker.js`, only step 4 is needed.

## Run it locally

```sh
npx wrangler d1 execute arcade-scores --local --file schema.sql
npx wrangler dev --var ORIGIN:http://localhost:8000
```

Then set `SCORES_URL` to `http://localhost:8787/scores` while you test. The live Worker only answers pages on the arcade's own address, so a local copy of the game can't add to the real board.

## What it checks

Scores are worked out in the player's browser, so someone determined can fake one. The Worker turns away the easy cases: bad initials, impossible scores, boards for other weeks, posts from other sites, and more than about five posts a minute from one address. Offensive initials (the `BLOCKED` list in `worker.js`) show as AAA on every board, including scores saved before a word was added.

To remove a score by hand:

```sh
npx wrangler d1 execute arcade-scores --remote --command "SELECT * FROM scores ORDER BY id DESC LIMIT 20"
npx wrangler d1 execute arcade-scores --remote --command "DELETE FROM scores WHERE id = 123"
```

## Adding a game

Add it to `GAMES` in `worker.js` with its highest believable score and a check for its board names, deploy, and copy `syncScores()` from Volt Rōnin.
