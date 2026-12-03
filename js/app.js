import { statisticsView} from "./statistics.js";
import {validationView} from "./story-validator.js";
import {storyMapView} from "./story-map.js";
import { alignProgress} from "./progress-manager.js";
import { playerView} from "./story-player.js";
import { createView, editorView, libraryView } from "./story-manager.js";
import {deleteStory, getStories, putStory} from "./storage.js";
import { go, route } from "./router.js";
import {blank, navLink } from "./utilities.js";


const nav=document.querySelector("#nav");
const main=document.querySelector("#view");
const notice=document.querySelector("#notice");
let stories=[];
let selected="";
let busy=false;
const sessions=new Map();
const modeLabel=document.querySelector("#mode");

const ctx={
  get stories(){return stories; },
  get busy() { return busy; },
  story(id) {return stories.find(story=>story.id===id); },
  notify(message="") { 
    notice.textContent=message;
   notice.hidden=!message;
  },
  async run(control,task){
    if (busy) return; 
    busy=true;
    if(control) control.disabled=true;
    ctx.notify();
    try { await task(); }
    catch(error){ctx.notify(error.message || "PlotTwist could not complete this action."); }
    finally { if (control) control.disabled=false; busy=false; }
 },
  async save(story,affectsReading=false) {
    const revision=(story.revision || 0)+(affectsReading ? 1 : 0); 
    const next={variables:[],...story,revision,updatedAt:Date.now()};
    await putStory(next);
    stories=[...stories.filter(item=>item.id!==next.id),next];
  },
  async remove(id)  {
    await deleteStory(id);
   stories=stories.filter(item=>item.id!==id);
  },
  go,draw,
};
function navigation(entries,current) {
     nav.replaceChildren(...entries.map(([title,page,parts])=>{
        const item=navLink(title,page,parts);
        if( page===current) item.setAttribute("aria-current","page");
        return item;
    }));
}

function draw() {
    const state=route();
    const story=ctx.story(state.id);
    if( story) selected=story.id;
    if (!ctx.story(selected)) selected=stories[0]?.id || "";
    if (state.page==="play") {
       const mode=state.tab==="preview" ? "preview" : "read";
        modeLabel.textContent=mode==="preview" ? "Story Player · Preview" : "Story Player";
        navigation([["My Stories","library",[]]],"");
        const key=state.id+":"+mode;
        const progress=story ? alignProgress(story,sessions.get(key)) : null;
        main.replaceChildren(playerView(ctx,story,progress,next=>{
            sessions.set(key,next);
            draw();
        },mode));
        return;
    }
    modeLabel.textContent="Story Editor";
    const entries=[["My Stories","library",[]]];
    if(selected) entries.push(["Story Editor","editor",[selected]],["Story Map","map",[selected]],["Statistics","statistics",[selected]]);
    navigation(entries,state.page);
    main.replaceChildren(state.page==="create" ? createView(ctx) :
        state.page==="editor" ? story ? editorView(ctx,story,state) : blank("This story is unavailable.") :
        state.page==="map" ? story ? storyMapView(ctx,story,state) : blank("This story is unavailable.") :
        state.page==="validate" && story ? validationView(ctx,story) :
         state.page==="statistics" && story ? statisticsView(ctx,story) :
        libraryView(ctx));
}


window.addEventListener("hashchange",draw);
ctx.run(null,async()=>{stories=(await getStories()).map(story=>({variables:[],revision:0,...story}));draw();}).finally(()=>{if (!main.firstChild) draw();});