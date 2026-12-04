import {sampleStories} from "./samples.js"; 
import { exportStory, importView } from "./story-transfer.js";
import {preferenceKey , readPreferences,settingsView } from "./settings.js";
import { statisticsView} from "./statistics.js"; 
import {validationView} from "./story-validator.js";
import {storyMapView} from "./story-map.js";
import { alignProgress } from "./progress-manager.js";
import { playerView } from "./story-player.js";
import {createView, editorView, libraryView} from "./story-manager.js";
import { deleteStory,getSessions, getStories , putSession,putStory} from "./storage.js";
import {go, route} from "./router.js";
import {blank, navLink} from "./utilities.js";
const nav=document.querySelector("#nav"); 
const main=document.querySelector("#view");
const notice=document.querySelector("#notice");
let stories=[];
const imageURLs=new Map();
let selected="";
let busy=false;
const sessions=new Map();
let preferences={size:"standard",focus:false};
const modeLabel=document.querySelector("#mode");


const ctx={
   get stories() { return stories; },
   exportStory,
    imageURL(blob) {
       if(!imageURLs.has(blob)) imageURLs.set(blob,URL.createObjectURL(blob));
      return imageURLs.get(blob);
    },
   get busy() { return busy; },
   get preferences() {return preferences; }, 
    setPreferences(next) { 
      localStorage.setItem(preferenceKey,JSON.stringify(next));
      preferences=next;
   },
   story(id) { return stories.find(story=>story.id===id); },
   notify(message="") {
      notice.textContent=message;
      notice.hidden=!message;
   },
   async run(control,task) {
      if( busy) return;
      busy=true;
      if (control) control.disabled=true;
      ctx.notify();
      try { await task(); }
      catch (error) {ctx.notify(error.message || "PlotTwist could not complete this action."); }
      finally { if(control) control.disabled=false; busy=false; }
   },
   async save(story,affectsReading=false) {
      const revision=(story.revision || 0)+(affectsReading ? 1 : 0);
      const next={variables:[],...story,revision,updatedAt:Date.now()};
      await putStory(next);
      stories=[...stories.filter(item=>item.id!==next.id),next];
   },
   async loadSamples(){
      let added=0;
      for(const story of sampleStories()) {
         if (ctx.story(story.id)) continue;
          await ctx.save(story);
         added++;
      }
      ctx.draw();
      ctx.notify(added ? added+" sample "+(added===1 ? "story added." : "stories added.") :
         "Both sample stories are already saved.");
   },
    async remove(id){
      await deleteStory(id);
      stories=stories.filter(item=>item.id!==id);
      for (const key of [id+":read",id+":preview"]) sessions.delete(key);
   },
   go,draw, 
};

function navigation(entries,current) {
    nav.replaceChildren(...entries.map(([title,page,parts])=>{ 
       const item=navLink(title,page,parts);
        if(page===current) item.setAttribute("aria-current","page");
        return item;
    }));
}

function draw() {
  for(const url of imageURLs.values()) URL.revokeObjectURL(url);
  imageURLs.clear(); 
  const state=route();
  const story=ctx.story(state.id);
  if (story) selected=story.id;
  if (!ctx.story(selected)) selected=stories[0]?.id || "";
  document.body.classList.toggle("reader-focus",state.page==="play" && preferences.focus);
  if (state.page==="play") {
    const mode=state.tab==="preview" ? "preview" : "read";
    modeLabel.textContent=mode==="preview" ? "Story Player · Preview" : "Story Player";
    navigation([["My Stories","library",[]]],"");
     const key=state.id+":"+mode;
    const progress=story ? alignProgress(story,sessions.get(key)) : null;
    main.replaceChildren(playerView(ctx,story,progress,async next=>{
      const saved={...next,id:key};
      if(mode==="read") await putSession(saved);
     sessions.set(key,saved);
      draw();
    },mode));

    return;
  }
  modeLabel.textContent="Story Editor";
  const entries=[["My Stories","library",[]]];
  if (selected) entries.push(["Story Editor","editor",[selected]],["Story Map","map",[selected]],["Statistics","statistics",[selected]]);
  entries.push(["Settings","settings",[]]);
  navigation(entries,state.page); 
  main.replaceChildren(state.page==="create" ? createView(ctx) : 
    state.page==="editor" ? story ? editorView(ctx,story,state) : blank("This story is unavailable.") :
    state.page==="map" ? story ? storyMapView(ctx,story,state) : blank("This story is unavailable.") :
     state.page==="validate" && story ? validationView(ctx,story) :
    state.page==="statistics" && story ? statisticsView(ctx,story) :
    state.page==="import" ? importView(ctx) : state.page==="settings" ? settingsView(ctx) : libraryView(ctx));
}
window.addEventListener("hashchange",draw);
document.addEventListener("fullscreenchange",()=>{if (route().page==="play") draw();});
ctx.run(null,async()=>{
  const [saved,progress]=await Promise.all([getStories(),getSessions()]);
  stories=saved.map(story=>({variables:[],revision:0,...story}));
  for(const entry of progress) sessions.set(entry.id,entry);
 try {preferences=readPreferences(); }
   catch (error) {ctx.notify("Saved reader settings could not be read. "+error.message); }
  draw();
}).finally(()=>{if (!main.firstChild) draw();});

