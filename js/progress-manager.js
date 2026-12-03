import {apply,initialValues, matches} from "./variable-engine.js";
export function currentScene(story,progress) {
  const id=progress?.trail.at(-1)?.sceneId;
  return story.scenes.find(scene=>scene.id===id);
}


export function beginStory(story,known=[]) {
     const first=story.scenes.find(scene=>scene.id===story.startSceneId);
    if(!first) return null;
    const discovered=[...new Set([...known,...(first.ending ? [first.ending.id] : [])])];
    return {storyId:story.id,revision:story.revision,trail:[{sceneId:first.id,choiceId:"",choiceText:"",values:initialValues(story)}],discovered,visited:[first.id],decisions:0,activity:[]};
}


export function alignProgress(story,progress) {
    if (progress && progress.revision===story.revision && currentScene(story,progress)) return progress;
    const ids=new Set(story.scenes.filter(scene=>scene.ending).map(scene=>scene.ending.id));
    return beginStory(story,(progress?.discovered || []).filter(id=>ids.has(id)));
}
export function availableChoices(story,progress){
   const scene=currentScene(story,progress);
   if(!scene || scene.type==="ending") return [];
   const valid=new Set(story.scenes.map(item=>item.id));
   return scene.choices.filter(choice=>valid.has(choice.destinationSceneId) &&
      matches(story,choice.conditions || [],progress.trail.at(-1).values));
}
export function followChoice(story,progress,choiceId){
    const choice=availableChoices(story,progress).find(item=>item.id===choiceId); 
   if (!choice) throw new Error("This choice no longer leads to a playable scene.");
    const next=story.scenes.find(item=>item.id===choice.destinationSceneId);
   const values=apply(story,choice.consequences || [],progress.trail.at(-1).values);
   const trail=[...progress.trail.slice(-1499),{sceneId:next.id,choiceId:choice.id,choiceText:choice.text,values}]; 
   const event={sourceId:progress.trail.at(-1).sceneId,destinationId:next.id,choiceId:choice.id,text:choice.text};
   const visited=progress.visited.includes(next.id) ? progress.visited : [...progress.visited,next.id];
   return {...progress,trail,visited,decisions:progress.decisions+1,activity:[...progress.activity.slice(-299),event],
       discovered:next.ending ?
      [...new Set([...progress.discovered,next.ending.id])] : progress.discovered};
}


export function goBack(progress)  {
 return progress.trail.length>1 ? {...progress,trail:progress.trail.slice(0,-1)} : progress;
}
