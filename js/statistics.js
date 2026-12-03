import { storyGraph} from "./story-validator.js"; 
import {el,navLink,row } from "./utilities.js";

export function storyMetrics(story) {
    const graph=storyGraph(story);
   const count=story.scenes.length;

   return {
      scenes:count,choices:story.scenes.reduce((sum,scene)=>sum+scene.choices.length,0),
      endings:graph.endings.length,branches:[...graph.out.values()].filter(ids=>new Set(ids).size>1).length,
      reachable:graph.reachable.size,unreachable:count-graph.reachable.size,
      depth:graph.validStart ? Math.max(...graph.reachable.values()) : null,
      reachableEndings:graph.endings.filter(scene=>graph.reachable.has(scene.id)).length,
   };
}

export function statisticsView(_ctx,story){
  const metrics=storyMetrics(story);
   const labels=[
      ["Scenes",metrics.scenes],["Choices",metrics.choices],["Endings",metrics.endings],
      ["Branching scenes",metrics.branches],["Reachable scenes",metrics.reachable],["Unreachable scenes",metrics.unreachable],
      ["Reachable endings",metrics.reachableEndings],["Maximum reachable depth",metrics.depth ?? "Set a starting scene"],
   ];
   return el("section",{},el("h1",{},"Statistics"),el("p",{class:"muted"},story.title),
     el("dl",{class:"metric-list"},labels.map(([label,value])=>[el("dt",{},label),el("dd",{},String(value))])),
       el("p",{class:"muted"},"Depth is the largest minimum number of choices needed to reach any scene from the start."),
      row(navLink("Validate story","validate",[story.id],"button"),navLink("Story Map","map",[story.id],"button")));
}