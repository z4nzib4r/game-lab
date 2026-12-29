// Shared high scores for the arcade. See README.md in this folder.
//   GET  /scores?game=<slug>&board=<board>            -> { scores: [{ t, ini, score }] }   top ten, t is the row id
//   POST /scores  { game, board, ini, score } as JSON -> the same, plus me: the new row's id

const WEEK = 6048e5, HOUR = 36e5, EPOCH = Date.UTC(2024, 0, 7);

// Games start their week at local midnight on Sunday, so somewhere it can already be next week or still be last week.
// The lower bound has an extra hour for runs that were under way at midnight.
function weekIsOpen(week, now = Date.now()) {
  const at = t => Math.floor((t - EPOCH) / WEEK);
  return week >= at(now - 13 * HOUR) && week <= at(now + 14 * HOUR);
}

// One entry per game: `max` is a score nobody could reach, `board` checks a board name before anything is saved to it.
const GAMES = {
  // 500,000 m is over half an hour at top speed
  'volt-ronin': { max: 500000, board: b => { const m = /^dist\d{1,2}\.w(\d{1,4})$/.exec(b); return !!m && weekIsOpen(+m[1]); } },
};

// Offensive initials show up as AAA on every board. Scores are stored as typed and cleaned when read, so adding to this list also fixes old scores.
// Digits that pass for letters are read as those letters first, so F4G counts as FAG: list letters only.
const BLOCKED = new Set(`
  KKK NAZ NZI JEW KYS RPE
  NIG NGR NGA NGG FAG FGT FGG DYK KYK KIK GUK GOK JAP WOP PKI SPC RTD
  FUK FUC FCK FUQ FUX FKU SHT ASS AZZ BCH CNT CUN KNT SLT WHR HOE
  CUM KUM JIZ DIK DCK DIC COK COC KOK CUK CUC TIT VAG PUS PNS TWT SEX PIS
`.trim().split(/\s+/));
const LOOKS_LIKE = { 0: 'O', 1: 'I', 2: 'Z', 3: 'E', 4: 'A', 5: 'S', 6: 'G', 7: 'T', 8: 'B', 9: 'G' };
const clean = ini => BLOCKED.has(ini.replace(/\d/g, d => LOOKS_LIKE[d] || d)) ? 'AAA' : ini;

export default {
  async fetch(req, env) {
    const reply = (body, status = 200) => Response.json(body, {
      status, headers: { 'Access-Control-Allow-Origin': env.ORIGIN, 'Cache-Control': 'no-store' },
    });
    const top = async (game, board) => (await env.DB.prepare(
      'SELECT id AS t, ini, score FROM scores WHERE game = ? AND board = ? ORDER BY score DESC, id LIMIT 10',
    ).bind(game, board).all()).results.map(row => ({ ...row, ini: clean(row.ini) }));

    const url = new URL(req.url);
    if (url.pathname !== '/scores') return reply({ error: 'not found' }, 404);

    if (req.method === 'GET') {
      return reply({ scores: await top(url.searchParams.get('game') || '', url.searchParams.get('board') || '') });
    }
    if (req.method !== 'POST') return reply({ error: 'method not allowed' }, 405);
    if (req.headers.get('Origin') !== env.ORIGIN) return reply({ error: 'wrong origin' }, 403);

    const { success } = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || '' });
    if (!success) return reply({ error: 'too many scores, wait a minute' }, 429);

    const { game, board, ini, score } = (await req.json().catch(() => null)) || {};
    const rules = Object.hasOwn(GAMES, game) && GAMES[game];
    if (!rules || typeof board !== 'string' || !rules.board(board) || typeof ini !== 'string' || !/^[A-Z0-9]{3}$/.test(ini)
      || !Number.isInteger(score) || score < 1 || score > rules.max) return reply({ error: 'bad score' }, 400);

    const row = await env.DB.prepare('INSERT INTO scores (game, board, ini, score) VALUES (?, ?, ?, ?) RETURNING id')
      .bind(game, board, ini, score).first();
    return reply({ me: row.id, scores: await top(game, board) });
  },
};
