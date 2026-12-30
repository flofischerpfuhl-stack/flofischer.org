/** Presentation-only totals; the Sturmbastion profile remains separately stored. */
export function hubProgress(gameId, campaign, bonus) {
 const profiles=gameId==='fern-rangers'?[campaign,bonus]:[campaign];
 const stars=profiles.flatMap(profile=>Object.values(profile?.stars??{}));
 const levels=gameId==='fern-rangers'?55:44;
 return {stars:stars.reduce((sum,value)=>sum+value,0),cleared:stars.filter(value=>value>0).length,levels,maxStars:levels*3};
}

/** Each course has a separate save, even when the cabinet sums them. */
export function tournamentProgress(first, second, id='tanks', ...extra) {
  const total = hubProgress(id, first);
  for (const entry of [second,...extra]) {
    const row=hubProgress(id,entry);
    total.stars+=row.stars; total.cleared+=row.cleared;
    total.levels+=row.levels; total.maxStars+=row.maxStars;
  }
  return total;
}
