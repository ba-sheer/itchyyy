import { n, ord } from "./format";

export function explain(d) {
  const { stats: s, you, game: g } = d;
  const below = you.penalty > 0;
  return {
    verdict:below ? `heads up: ${n(g.ratings)} ratings is less than the middle game's ${n(s.median)}, so itch lowers your score a bit. rating more games is the fix.`
      : `nice! you have at least as many ratings as the middle game (${n(s.median)}), so your score is not lowered.`,

      cards:[
        {
          color:'var(--c1)',
          title:'your ratings',
          value:n(g.ratings),
          text: `${n(g.ratings)} people rated your game,which ranks ${ord(you.rank)} of ${n(s.games)} for most rating (1st = most). the middle game in this jam got ${n(s.median)}. more ratings make your score more trustworthy`
        },
        {
          color:'var(--c2)',
          title:'score penality (estimate)',
          value:below ? '-'+n(you.penalty * 100,1)+'%':'none',
          text: `itch lowers the score of games with fewer ratings than the median game,which is the one exactly in the middle when everyone is lined up ${below ?'you are below it':'you are above it'}`
        },
        {
          color:'var(--c3)',
          title:'votes you gave',
          value:n(g.votesGiven),
          text: `you rated ${n(g.votesGiven)} other games. the median authors rated ${n(s.medianVotesGiven)}`
        },
        {
        color: 'var(--c4)',
        title: 'karma',
        value: n(you.karma, 2),
        text: 'karma is itch\'s fairness score. it goes up when you rate many games and down when you receive many ratings. higher karma gets your game a boost in the rating queue.'
      },
      {
        color: 'var(--c5)',
        title: 'popularity rank',
        value: `${ord(g.popularityRank)} of ${n(s.games)}`,
        text: 'itch sorts entries by popularity. this is your spot in that list. smaller is better.'
      }

      ]
  };
}
