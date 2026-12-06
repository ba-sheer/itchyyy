export const median = (s) => {
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const tally = (games, keys) => {
  const o = {};
  games.forEach((g) => keys(g).forEach((k) => (o[k] = (o[k] || 0) + 1)));
  return Object.entries(o).map(([label, n]) => ({ label, n }));
};
const asc = (a, b) => a - b;

export function summarize(games, game) {
  const ratings = games.map((g) => g.ratings).sort(asc);
  const given = games.map((g) => g.votesGiven).sort(asc);
  const med = median(ratings);
  return {
    stats: {
      games: games.length,
      median: med,
      max: ratings.at(-1),
      medianVotesGiven: median(given),
    },
    you: {
      // rounded down, so 2nd of 9000 reads 99% and not 100%
      percentile: Math.floor(
        (ratings.filter((r) => r < game.ratings).length / ratings.length) * 100,
      ),
      // 1st = most ratings; ties share the better rank
      rank: ratings.filter((r) => r > game.ratings).length + 1,
      // karma formula as documented on itch.io's forums
      karma:
        Math.log(1 + game.votesGiven) -
        Math.log(1 + game.ratings) / Math.log(5),
      // itch scales scores down by sqrt(ratings / median) when below the median
      penalty: med ? 1 - Math.sqrt(Math.min(med, game.ratings) / med) : 0,
    },
    ratings,
    // cutoffs counted from the top: to be in the top p of games you need this many ratings or more
    ladder: [
      { label: "most ratings", n: ratings.at(-1) },
      ...[10, 25, 50, 75].map((p) => ({
        label: `top ${p}%`,
        n: ratings[
          Math.max(0, ratings.length - Math.ceil((p / 100) * ratings.length))
        ],
        more: true,
      })),
      { label: "fewest ratings", n: ratings[0] },
    ],
    platforms: tally(games, (g) => g.platforms).sort((a, b) => b.n - a.n),
    teams: tally(games, (g) => [g.team >= 5 ? "5+" : String(g.team)]).sort(
      (a, b) => a.label.localeCompare(b.label),
    ),
  };
}
