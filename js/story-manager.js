import {imageFields,readImage, renderImage } from "./media.js";
import { variablesView} from "./variables-editor.js";
import { sceneList, sceneView } from "./scene-manager.js";
import { action, area, blank, el,field,input,navLink, onSubmit,row,select, submit, textField} from "./utilities.js";


export const genres=["Mystery","Horror","Adventure","Science Fiction","Fantasy","Romance","Thriller","Interactive Fiction","Other"];
const choices=items=>items.map(item=>[item,item]);

export function makeStory(fields, id=crypto.randomUUID(), now=Date.now()) {

     return {...fields,id,createdAt:now,updatedAt:now,archived:false,favorite:false,scenes:[],startSceneId:"",revision:0,variables:[],cover:null};
}

export function duplicateStory(story){
   const copy=structuredClone(story);

   return {...copy,id:crypto.randomUUID(),title:copy.title.slice(0,93)+" (copy)",favorite:false,archived:false,
      createdAt:Date.now(),updatedAt:Date.now()};
}

export function storyForm(ctx,story) {
  const form=el("form",{},
     field("Story title", input("title",{value:story?.title,maxlength:100,required:true})), 
    field("Description",area("description",story?.description,{maxlength:4000})),
    el("div",{class:"fields"},field("Author",input("author",{value:story?.author,maxlength:80})),
      field("Genre",select("genre",choices(genres),story?.genre || "Other"))), 
     imageFields("cover","Cover image",story?.cover),
    field("Story status",select("status",[["draft","Draft"],["complete","Complete"]],story?.status || "draft")),
    row(submit("Save story"),navLink("My Stories","library")));
  onSubmit(ctx,form,async data=>{ 
    const genre=data.get("genre"),status=data.get("status");
    if(!genres.includes(genre) || !["draft","complete"].includes(status)) throw new Error("Choose a valid genre and status."); 
    const fields={title:textField(data,"title","a title",100),description:textField(data,"description","a description",4000,false),
      author:textField(data,"author","an author name",80,false),genre,status,cover:readImage(data,"cover",story?.cover)};
     const next=story ? {...story,...fields} : makeStory(fields);
    await ctx.save(next);
    ctx.go("editor",next.id);
    ctx.notify("Story saved.");
    ctx.draw();
  });

  return form; 
}

function card(ctx,story,refresh){
   const endings=story.scenes.filter(scene=>scene.type==="ending").length; 
   return el("li",{},
      el("strong",{},navLink(story.title,"editor",[story.id])),
       el("p",{class:"muted"},story.genre+" · "+(story.status==="complete" ? "Complete" : "Draft")+" · "+
          story.scenes.length+" scenes · "+endings+" endings · "+new Date(story.updatedAt).toLocaleDateString()),
      story.description && el("p",{class:"prose"},story.description),
      renderImage(ctx,story.cover,"Cover for "+story.title),
     row(navLink("Edit story","editor",[story.id],"button"),
         story.startSceneId && navLink("Play story","play",[story.id],"button"),
         action(ctx,story.favorite ? "Remove favorite" : "Favorite",async()=>{ 
            await ctx.save({...story,favorite:!story.favorite});
            refresh(); 
          }), 
         action(ctx,"Duplicate",async()=>{
            await ctx.save(duplicateStory(story)); 
           refresh();
            ctx.notify("Story duplicated.");
          }),
         action(ctx,story.archived ? "Restore" : "Archive",async()=>{
           await ctx.save({...story,archived:!story.archived});
            refresh();
         }),
         action(ctx,"Delete",async()=>{ 
            if (!confirm("Delete “"+story.title+"” from this browser?")) return;
            await ctx.remove(story.id);
            refresh();
         })));
}
export function libraryView(ctx) {
    const search=input("search",{type:"search",maxlength:100,placeholder:"Title, author or description"});
    const genre=select("genre",[["","All genres"],...choices(genres)],"");
    const status=select("collection",[["active","Active"],["favorite","Favorites"],["archived","Archived"],["all","All stories"]],"active");
    const sort=select("sort",[["recent","Recently edited"],["title","Title A–Z"],["created","Newest created"]],"recent");
    const results=el("div",{"aria-live":"polite"});
    const refresh=()=>{
        const term=search.value.trim().toLowerCase();
        const stories=ctx.stories.filter(story=>(!genre.value || story.genre===genre.value) &&
            (!term || (story.title+" "+story.author+" "+story.description).toLowerCase().includes(term)) &&
            (status.value==="all" || (status.value==="archived" ? story.archived :
                !story.archived && (status.value!=="favorite" || story.favorite))));
        stories.sort((a,b)=>sort.value==="title" ? a.title.localeCompare(b.title) :
            sort.value==="created" ? b.createdAt-a.createdAt : b.updatedAt-a.updatedAt);
        results.replaceChildren(el("p",{class:"muted"},stories.length+(stories.length===1 ? " story" : " stories")),
            stories.length ? el("ul",{class:"clean-list"},stories.map(story=>card(ctx,story,refresh))) :
                blank(ctx.stories.length ? "No stories match these filters." : "Create a story to begin."));
    };
    search.addEventListener("input",refresh);
    for(const control of [genre,status,sort]) control.addEventListener("change",refresh); 
    refresh();

    return el("section",{},row(el("h1",{},"My Stories"),navLink("New story","create",[],"button primary"),
            navLink("Import story","import",[],"button")),
        el("div",{class:"filter-grid"},field("Search stories",search),field("Genre filter",genre),
            field("Collection",status),field("Sort stories",sort)),results);
}

export const createView=ctx=>el("section",{},el("h1",{},"New story"),storyForm(ctx));
export function editorView(ctx,story,state) {
 return el("section",{},el("h1",{},"Story Editor"),
    row(el("p",{class:"muted"},story.title),navLink("Story details","editor",[story.id],"button"),
     navLink("Variables","editor",[story.id,"variables"],"button"),
      navLink("Preview story","play",[story.id,"preview"],"button"),navLink("Validate story","validate",[story.id],"button"), 
      action(ctx,"Export story JSON",()=>ctx.exportStory(story))), 
    el("div",{class:"editor-grid"},sceneList(story),
      state.tab==="scene" ? sceneView(ctx,story,state) : state.tab==="variables" ? variablesView(ctx,story) : el("section",{},el("h2",{},"Story details"),storyForm(ctx,story))));
}
