export function currentScene(story,progress) {
    const id=progress?.trail.at(-1)?.sceneId;
    return story.scenes.find(scene=>scene.id===id);
}

export function beginStory(story,known=[]){
    const first=story.scenes.find(scene=>scene.id===story.startSceneId);
    if (!first) return null;
    const discovered=[...new Set([...known,...(first.ending ? [first.ending.id] : [])])];
    return {storyId:story.id,trail:[{sceneId:first.id,choiceId:"",choiceText:""}],discovered};
}
export function availableChoices(story,progress){
    const scene=currentScene(story,progress);
    if (!scene || scene.type==="ending") return [];
    const valid=new Set(story.scenes.map(item=>item.id));
    return scene.choices.filter(choice=>valid.has(choice.destinationSceneId));
}

export function followChoice(story,progress,choiceId) {
  const choice=availableChoices(story,progress).find(item=>item.id===choiceId);
  if(!choice) throw new Error("This choice no longer leads to a playable scene.");
  const next=story.scenes.find(item=>item.id===choice.destinationSceneId);
  const trail=[...progress.trail,{sceneId:next.id,choiceId:choice.id,choiceText:choice.text}];
  return {...progress,trail,discovered:next.ending ? 
    [...new Set([...progress.discovered,next.ending.id])] : progress.discovered};
}


export function goBack(progress){

  return progress.trail.length>1 ? {...progress,trail:progress.trail.slice(0,-1)} : progress;
}