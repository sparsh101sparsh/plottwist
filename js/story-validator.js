import {validRule } from "./variable-engine.js";
import { blank, el, navLink, row } from "./utilities.js";

function walk(initial,edges) {
   const distance=new Map(initial.map(id=>[id,0]));
   const queue=[...initial];
   for(const id of queue){
      for(const next of edges.get(id) || []){
         if(distance.has(next)) continue;
         distance.set(next,distance.get(id)+1);
         queue.push(next);
      }
    }

   return distance;
}

export function storyGraph(story) {
    const byId=new Map(story.scenes.map(scene=>[scene.id,scene]));
    const out=new Map(story.scenes.map(scene=>[scene.id,[]]));
    const incoming=new Map(story.scenes.map(scene=>[scene.id,[]]));
    const endings=story.scenes.filter(scene=>scene.type==="ending");
    for(const scene of story.scenes){
        if(scene.type==="ending") continue;
        for (const choice of scene.choices) {
             if (!byId.has(choice.destinationSceneId)) continue;
            out.get(scene.id).push(choice.destinationSceneId);
            incoming.get(choice.destinationSceneId).push(scene.id);
        }
    }
    const validStart=byId.has(story.startSceneId); 
    const reachable=walk(validStart ? [story.startSceneId] : [],out);
     const canEnd=walk(endings.map(scene=>scene.id),incoming);

    return {byId,out,incoming,endings,validStart,reachable,canEnd};
}
export function validateStory(story) {
  const graph=storyGraph(story);
   const warnings=[];
  const issue=(text,scene,choice)=>warnings.push({
    text, parts:scene ? [story.id,"scene",scene.id,...(choice ? [choice.id] : [])] : [story.id],
  });
  if (!graph.validStart) issue("Set a valid starting scene.");
  if(!graph.endings.length) issue("Add at least one ending scene.");
  for(const scene of story.scenes) {
    if (!scene.content.trim()) issue("“"+scene.title+"” has no narrative content.",scene);
     if (scene.id!==story.startSceneId && !graph.incoming.get(scene.id).length) {
      issue("“"+scene.title+"” has no incoming choice.",scene);
    }
    if(graph.validStart && !graph.reachable.has(scene.id)) issue("“"+scene.title+"” is unreachable from the start.",scene);
    if (scene.type==="ending" && scene.choices.length) issue("Ending “"+scene.title+"” has outgoing choices.",scene);
    if(scene.type!=="ending" && !scene.choices.length) issue("“"+scene.title+"” has no outgoing choices.",scene);
   if(scene.type!=="ending" && !graph.canEnd.has(scene.id)) issue("“"+scene.title+"” has no path to an ending.",scene);
     for (const choice of scene.choices) {
      if (!graph.byId.has(choice.destinationSceneId)){ 
        issue("Choice “"+choice.text+"” in “"+scene.title+"” has a missing destination.",scene,choice);
      }
       for (const group of ["conditions","consequences"])  {
        if ((choice[group] || []).some(rule=>!validRule(story,group,rule))) {
          issue("Choice “"+choice.text+"” has invalid "+group+".",scene,choice);
        }
      }
   }
  }
  return warnings;
}
export function validationView(_ctx,story) {
  const warnings=validateStory(story);
  return el("section",{},el("h1",{},"Story Validation"),el("p",{class:"muted"},story.title),
   el("p",{class:"muted"},"Structural checks follow all valid links. Preview the story to test variable-dependent paths."),
    warnings.length ? el("ul",{class:"clean-list"},warnings.map(warning=>
      el("li",{},navLink(warning.text,"editor",warning.parts)))) :
       blank("No structural issues found."),
     row(navLink("Back to Story Editor","editor",[story.id],"button")));
}
