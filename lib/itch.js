import { summarize } from "./stats.js";

const ttl = (v) => (v.results?.length ? 6 * 3600e3 : 5 * 60e3);
const jams = new Map();
const failed = new Map(); // slug -> { t, e }: a jam that just failed is not asked again for a minute
const pending = new Map(); // key -> promise, so people asking for the same thing at once share one fetch
const shared = (key, make) => {
  if (!pending.has(key))
    pending.set(
      key,
      make().finally(() => pending.delete(key)),
    );
  return pending.get(key);
};
const remember = (map, key, val, max) => {
  // drop the oldest entry when full
  if (map.size > max) map.delete(map.keys().next().value);
  map.set(key, val);
};
const safeItchUrl = (href) => {
  try {
    const u = new URL(href);
    return u.protocol === "https:" &&
      (u.hostname === "itch.io" || u.hostname.endsWith(".itch.io"))
      ? u.href
      : null;
  } catch {
    return null;
  }
};
const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"');

async function get(url, json) {
  const r = await fetch(url, {
    headers: { "user-agent": "itch-analytics/2.0" },
    signal: AbortSignal.timeout(15000),
  });
  if (r.status === 404)
    throw new Error("itch.io couldn't find that jam or game. check your link.");
  if (!r.ok)
    throw new Error(`itch.io answered ${r.status}. try again in a minute.`);
  const body = await r.text();
  if (!json) return body;
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(
      "itch.io sent a web page instead of data (it may be rate limiting us). wait a minute and try again.",
    );
  }
}

async function loadJam(slug) {
  const hit = jams.get(slug);
  if (hit && Date.now() - hit.t < ttl(hit.v)) return hit.v;
  const bad = failed.get(slug);
  if (bad && Date.now() - bad.t < 60e3) throw bad.e;
  return shared(`jam:${slug}`, () =>
    readJam(slug).catch((e) => {
      remember(failed, slug, { t: Date.now(), e }, 200);
      throw e;
    }),
  );
}

async function readJam(slug) {
  const html = await get(`https://itch.io/jam/${slug}/entries`);
  // match the numeric entries.json path (not "unrated_entries_url", which is an html page)
  const m = /\/jam\/\d+\/entries\.json/.exec(html.replaceAll("\\/", "/"));
  if (!m) throw new Error("Could not find the entries list for this jam.");
  const entries = "https://itch.io" + m[0];

  const title =
    /class="jam_title_header"[^>]*>\s*<a[^>]*>([^<]+)/.exec(html)?.[1].trim() ??
    slug;
  const color =
    /--itchio_button_color:\s*(#[0-9a-f]{3,8})/i.exec(html)?.[1] ?? "#fa5c5c";
  const { jam_games } = await get(entries, true);
  // results.json only exists once the jam has ended
  const results = await get(
    entries.replace("entries.json", "results.json"),
    true,
  ).then(
    (r) => r.results,
    () => null,
  );

  const v = {
    title: decode(title),
    color,
    results,
    fetchedAt: Date.now(),
    games: jam_games.map((g) => ({
      title: g.game.title,
      url: g.url,
      page: g.game.url,
      ratings: g.rating_count,
      votesGiven: g.coolness,
      team: g.contributors?.length || 1,
      platforms: g.game.platforms || [],
    })),
  };
  remember(jams, slug, { t: Date.now(), v }, 50);
  return v;
}

const pages = new Map();
const num = (s) => Number(String(s).replace(/,/g, ""));

async function getRatePage(slug, id) {
  const key = `${slug}/${id}`,
    hit = pages.get(key);
  if (hit && Date.now() - hit.t < hit.ttl) return hit.v;
  return shared(`rate:${key}`, async () => {
    let v = null;
    try {
      const html = await get(`https://itch.io/jam/${slug}/rate/${id}`);
      const text = html
        .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ");
      const out = { criteria: [], ratings: null, distribution: null };

      const head = /criteria rank score\*? raw score/i.exec(text);
      if (head) {
        const rest = text.slice(head.index + head[0].length);
        const end = rest.search(/ranked from/i);
        const table = end >= 0 ? rest.slice(0, end) : rest.slice(0, 1500);
        for (const m of table.matchAll(
          /(.+?) #(\d[\d,]*) (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)(?= |$)/g,
        ))
          out.criteria.push({
            name: decode(m[1].trim()),
            rank: num(m[2]),
            score: Number(m[3]),
            rawScore: Number(m[4]),
          });
      }
      const rc = /ranked from (\d[\d,]*) ratings?/i.exec(text);
      if (rc) out.ratings = num(rc[1]);

      const d = text.search(/rating distribution/i);
      if (d >= 0) {
        const found = {};
        for (const m of text
          .slice(d, d + 800)
          .matchAll(/([1-5]) stars? (\d+(?:\.\d+)?) ?%/gi))
          found[m[1]] ??= Number(m[2]);
        if (Object.keys(found).length === 5)
          out.distribution = [5, 4, 3, 2, 1].map((s) => ({
            label: `${s} star`,
            n: found[s],
          }));
      }
      if (out.criteria.length || out.ratings || out.distribution) v = out;
    } catch {
      /* leave null */
    }
    remember(
      pages,
      key,
      { t: Date.now(), ttl: v?.criteria.length ? 6 * 3600e3 : 10 * 60e3, v },
      200,
    );
    return v;
  });
}

const norm = (t) =>
  String(t ?? "")
    .trim()
    .toLowerCase();

export async function analyze(slug, id) {
  const jam = await loadJam(slug);
  const i = jam.games.findIndex((g) => g.url === `/jam/${slug}/rate/${id}`);
  if (i < 0)
    throw new Error("That game isn't listed in this jam's submissions.");
  const game = jam.games[i];

  const rated = new RegExp(`/rate/${id}(?!\\d)`); // id is digits only (parseLink); (?!\d) stops 2913 matching 29135
  const raw =
    jam.results?.find(
      (x) => x.url && (rated.test(x.url) || x.url === game.page),
    ) ?? jam.results?.find((x) => norm(x.title) === norm(game.title));
  const page = await getRatePage(slug, id);

  const criteria = page?.criteria.length
    ? page.criteria
    : raw?.criteria
        ?.map((c) => ({
          name: c.name,
          rank: c.rank,
          score: c.score,
          rawScore: c.raw_score,
        }))
        .sort((a, b) => a.rank - b.rank);
  const result = criteria?.length
    ? {
        rank: raw?.rank ?? null,
        score: raw?.score ?? null,
        rawScore: raw?.raw_score ?? null,
        ratings: page?.ratings ?? raw?.rating_count ?? game.ratings,
        criteria,
      }
    : null;

  return {
    jam: {
      title: jam.title,
      color: jam.color,
      resultsReady: !!jam.results?.length || !!result,
      fetchedAt: jam.fetchedAt,
      nextRefreshAt: jam.fetchedAt + ttl(jam),
    },
    links: {
      game: safeItchUrl(game.page),
      rate: `https://itch.io/jam/${slug}/rate/${id}`,
      submissions: `https://itch.io/jam/${slug}/entries`,
      results: `https://itch.io/jam/${slug}/results`,
    },
    game: { ...game, popularityRank: i + 1 },
    result,
    distribution: page?.distribution ?? null,
    ...summarize(jam.games, game),
  };
}
