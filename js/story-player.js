import {renderImage} from "./media.js";
import { endingCollection} from "./ending-manager.js";
import {readerPreferences } from "./settings.js";
import {availableChoices, beginStory, currentScene, followChoice, goBack } from "./progress-manager.js";
import {action, blank,el,navLink, row} from "./utilities.js";

export function playerView(ctx,story,progress,save,mode){
   if(!story) return el("section",{},el("h1",{},"Story Player"),blank("This story is unavailable."));
   const scene=currentScene(story,progress);
    if (!scene) return el("section",{},el("h1",{},story.title),blank("This story needs a starting scene."),
      navLink("Return to My Stories","library"));
   const options=availableChoices(story,progress);
   const ending=scene.type==="ending" ? scene.ending : null;
   const titles=new Map(story.scenes.map(item=>[item.id,item.title]));
   const fullscreen=document.fullscreenEnabled ? action(ctx,document.fullscreenElement ? "Exit full screen" : "Full screen",
      ()=>document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()) : null;
   return el("article",{class:"reader "+(ctx.preferences.size==="larger" ? "reader-larger" : "")},
      el("p",{class:"muted"},story.title+(story.author ? " · "+story.author : "")+(mode==="preview" ? " · Preview" : "")),
      el("h1",{},scene.title),
      el("div",{class:"reading-scene background-"+(scene.background || "plain")},
         renderImage(ctx,scene.image || (progress.trail.length===1 ? story.cover : null),"Illustration for "+scene.title),
         el("p",{class:"narrative prose"},scene.content || "This scene has no narrative yet.")),
      ending ? el("section",{class:"ending"},el("p",{class:"muted"},ending.kind),
         ending.title!==scene.title ? el("h2",{},ending.title) : null,
          ending.description ? el("p",{class:"prose"},ending.description) : null,
         row(navLink("Return to My Stories","library",[],"button"))) :
        options.length ? el("div",{class:"reader-choices"},options.map(choice=>action(ctx,choice.text,()=>
            save(followChoice(story,progress,choice.id))))) : blank("No playable choices are available in this scene."),
      row(action(ctx,"Previous scene",()=>save(goBack(progress)),{disabled:progress.trail.length<2}),
         action(ctx,"Restart story",()=>save(beginStory(story,progress.discovered))),fullscreen,
         !ending && navLink("Exit to My Stories","library",[],"button")),
      el("p",{class:"muted"},progress.decisions+" choices made · "+progress.visited.length+" scenes visited"),
      progress.trail.length>1 ? el("details",{},el("summary",{},"Choice history"),
         el("ol",{},progress.trail.slice(-31).filter(item=>item.choiceId).map(item=>el("li",{},item.choiceText)))) : null,
      el("details",{},el("summary",{},"Local play-session statistics"),
         el("p",{},"Current scene · "+scene.title+(ending ? " · Ending reached" : "")),
         progress.activity.length ? el("ol",{},progress.activity.slice(-25).map(event=>el("li",{},
            (titles.get(event.sourceId) || "Removed scene")+" → "+(titles.get(event.destinationId) || "Removed scene")+
            " · "+event.text))) : blank("No decisions recorded in this run.")),
      endingCollection(story,progress),
      el("details",{},el("summary",{},"Reader settings"),readerPreferences(ctx))); 
} 
