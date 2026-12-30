/**
 * The small brass badge beside a level's stars. An optional second way
 * to master each board. Assess the live run once, at the same time as
 * its regular stars. No frame work, no extra save, no changes to unlocks.
 */
export function medalGoal(id, level) {
  switch (id) {
    case 'pips-tower':
      return {
        label: 'Bone',
        goal: 'Find Biscuit’s bone and save Pip.',
        status: s => s.lock?.record?.full ? 'Bone found' : 'Bone missing',
        met: s => !!s.lock?.record?.full,
      };
    case 'pips-clockwork': {
      const n = level.clockwork.par;
      return {
        label: n+' turns',
        goal: 'Solve in '+n+' turns without undo.',
        status: s => s.pulled+'/'+n+' turns'+(s.rewinds ? ' · Undo used' : ''),
        met: s => s.pulled === n && s.rewinds === 0,
      };
    }
    case 'fern-rangers': {
      if (level.mode === 'sturmbastion') {
        return {
          label: '90% base',
          goal: 'Keep at least 90% of the base intact.',
          status: s => Math.floor(s.base / level.base * 100)+'% intact',
          met: s => s.base * 10 >= level.base * 9,
        };
      }
      const n = Math.ceil(level.stops.length / 2);
      return {
        label: n+' route'+(n>1?'s':''),
        goal: 'Win '+n+' of '+level.stops.length+' route challenges.',
        status: s => (s.convoy?.medals ?? 0)+'/'+n+' routes',
        met: s => s.convoy?.medals >= n,
      };
    }
    case 'momo-sunball': {
      const [label,goal,count]=level.first===1
        ? ['First touch','Win with your first shot.',s=>s.match.goals===1&&s.match.kicks===1]
        : level.formation==='pairs'||level.formation==='final'||level.formation==='attack'
        ? ['One-two','Complete a pass and win.',s=>s.match.passes>0]
        : level.formation==='duel'&&level.world>0
        ? ['Intercept','Steal the ball and win.',s=>s.match.steals>0]
        : ['Sunstrike','Score with a nature shot and win.',s=>s.match.powerGoals>0];
      return {label,goal,status:s=>count(s)?'Done':'In play',met:count};
    }
    case 'momo': {
      const n = level.goal === 'boss' || level.goal === 'elites' ? 1 : 1 + Math.min(level.world, 2);
      return {
        label: n+' trail'+(n>1?'s':''),
        goal: 'Finish '+n+' field task'+(n>1?'s':'')+' in a single run.',
        status: s => (s.trials?.work.won ?? 0)+'/'+n+' tasks',
        met: s => s.trials?.work.won >= n,
      };
    }
    case 'tanks-encore':
      return {
        label: level.encore.label, goal: level.encore.goal,
        status: s => s.encore.status(s),
        met: s => s.encore.earned(s),
      };
    case 'tanks':
    case 'tanks-trickshot': {
      // For races allow a few shots at gates. For a boss leave room for
      // armour hits and reinforcements. Mines do not use a shell.
      const rivals = level.enemies.length;
      const limit = { race:3, hold:6, salvo:7, banks:8 }[level.mode]
        ?? (2 * rivals + (level.boss ? 26 + 4 * level.world : id === 'tanks' ? 0 : 3));
      return {
        label: '≤ '+limit+' shots',
        goal: 'Clear in '+limit+' shots or fewer. Mines are free.',
        status: s => s.shots+'/'+limit+' shots',
        met: s => s.shots <= limit,
      };
    }
  }
}

/** The extra island has its own game id and award keys. */
export function levelMedal(profile, id, key, level) {
  const goal = medalGoal(id, level);
  if (!goal) return null;
  const earned = !!profile.games[key.gameId ?? id]?.medals?.[key.id];
  return { ...goal, earned };
}
