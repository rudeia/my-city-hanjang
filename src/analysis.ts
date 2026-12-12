import { COLS, coordinate, facilityNames, roadEdges, type Layout } from "./model";

export const destinations = ["service","park","work"] as const;
export type Destination = typeof destinations[number];

// Treat each occupied road segment as one step. Cells can enter only along a side.
export function analyze(layout: Layout) {
  const active = new Set(layout.roads);
  const edges = roadEdges.filter(e=>active.has(e.id));
  const neighbors = edges.map(e=>edges.flatMap((f,i)=>
    [e.from,e.to].some(([r,c])=>[f.from,f.to].some(([y,x])=>y===r && x===c)) ? [i]:[]));
  const sides = layout.cells.map((_,i)=>{
    const y=Math.floor(i/COLS), x=i%COLS;
    return edges.flatMap((e,j)=>(e.orientation==="h"
      ? e.col===x && (e.row===y || e.row===y+1)
      : e.row===y && (e.col===x || e.col===x+1)) ? [j]:[]);
  });
  const sites = (key:string)=>layout.cells.flatMap((cell,i)=>cell.type===key ? [i]:[]);
  const homes = sites("home");
  const isolated = layout.cells.flatMap((cell,i)=>cell.type && !sides[i].length ? [coordinate(i)+" "+facilityNames[cell.type]]:[]);
  const counts = Object.entries(facilityNames).map(([key,name])=>({name,count:sites(key).length}));
  const unseen=new Set(edges.keys());
  let groups=0;
  for (const start of unseen) {
    groups++;
    const queue=[start];
    unseen.delete(start);
    for(const node of queue) for(const next of neighbors[node]) if(unseen.delete(next)) queue.push(next);
  }
  function access(type:Destination) {
    const targets=sites(type);
    const queue=[...new Set(targets.flatMap(i=>sides[i]))];
    const dist=edges.map((_,i)=>queue.includes(i)?1:Infinity);
    for (const node of queue) for(const next of neighbors[node]) {
      if(dist[next]!==Infinity) continue;
      dist[next]=dist[node]+1;
      queue.push(next);
    }
    const rows=homes.map(i=>({i,steps:Math.min(...sides[i].map(j=>dist[j]))}));
    const reachable=rows.filter(r=>isFinite(r.steps)).map(r=>r.steps);
    const gap=reachable.length>=2 ? Math.max(...reachable)-Math.min(...reachable):null;
    return {targets,rows,gap};
  }
  return {homes,isolated,counts,groups,access};
}
