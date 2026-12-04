import {backgrounds, imageFields, readImage, renderImage} from "./media.js";
import { choicePanel} from "./choice-manager.js";
import { action,area, blank,el, field, input,navLink,onSubmit , row,select, submit, textField } from "./utilities.js";
export const sceneTypes=[["normal","Normal scene"],["decision","Decision scene"],["ending","Ending scene"]]; 
export const endingKinds=["Good Ending","Bad Ending","Neutral Ending","Secret Ending","Alternate Ending"];
export const sceneLimit=1000;

export function withScene(story,scene){
    const previous=story.scenes.some(item=>item.id===scene.id);
    const scenes=previous ? story.scenes.map(item=>item.id===scene.id ? scene : item) : [...story.scenes,scene];

    return {...story,scenes,startSceneId:story.scenes.length ? story.startSceneId : scene.id};
}

export function withoutScene(story,id){
   return {...story,scenes:story.scenes.filter(scene=>scene.id!==id),
      startSceneId:story.startSceneId===id ? "" : story.startSceneId};
}

function move(story,id,direction){
  const scenes=story.scenes.slice();
   const index=scenes.findIndex(item=>item.id===id);
   const position=index+direction;
   if (position<0 || position>=scenes.length) return story;
   [scenes[index],scenes[position]]=[scenes[position],scenes[index]];

    return {...story,scenes};
}

export function sceneList(story){
    const search=input("scene-filter",{type:"search",placeholder:"Find a scene"});
   const result=el("div"), newScene=navLink("Add scene","editor",[story.id,"scene","new"],"button");
   let page=0;
   function refresh(){ 
      const term=search.value.trim().toLowerCase(); 
      const visible=story.scenes.filter(item=>item.title.toLowerCase().includes(term));
      const previous=el("button",{type:"button",disabled:page===0},"Previous");
       const next=el("button",{type:"button",disabled:(page+1)*25>=visible.length},"Next");
      previous.addEventListener("click",()=>{page--;refresh();}); 
      next.addEventListener("click",()=>{page++;refresh();});
      result.replaceChildren(visible.length ? el("ul",{class:"clean-list"},visible.slice(page*25,(page+1)*25).map(item=>
         el("li",{},navLink(item.title,"editor",[story.id,"scene",item.id]),el("small",{}," · "+
            (item.id===story.startSceneId ? "Start · " : "")+sceneTypes.find(([id])=>id===item.type)[1])))) :
         blank("No matching scenes."),
         visible.length>25 ? row(previous,el("small",{},(page*25+1)+"–"+Math.min((page+1)*25,visible.length)+" of "+visible.length),next) : null);
    }
   search.addEventListener("input",()=>{page=0;refresh();});
   refresh();
   return el("section",{},row(el("h2",{},"Scenes"),newScene),field("Filter scenes",search),result);
}

export function sceneView(ctx,story,state){
   const scene=story.scenes.find(item=>item.id===state.item);
   const adding=state.item==="new";
   if (!scene && !adding) return blank("This scene is missing. Choose another scene from the list."); 
   const type=select("type",sceneTypes,scene?.type || "normal");
   const endingFields=el("div",{class:"fields"},
      field("Ending title",input("endingTitle",{value:scene?.ending?.title,maxlength:100})), 
      field("Ending category",select("endingKind",endingKinds.map(kind=>[kind,kind]),scene?.ending?.kind || "Neutral Ending")),
      field("Ending description",area("endingDescription",scene?.ending?.description,{maxlength:2000})));
   const update=()=>{endingFields.hidden=type.value!=="ending";};
  type.addEventListener("change",update); 
   update();
   const form=el("form",{},field("Scene title",input("title",{value:scene?.title,required:true,maxlength:100})),
      field("Narrative",area("content",scene?.content,{maxlength:16000,rows:9})),
      field("Scene type",type),endingFields,
     field("Scene background",select("background",backgrounds,scene?.background || "plain")),
       imageFields("sceneImage","Scene image",scene?.image),renderImage(ctx,scene?.image,"Illustration for "+scene?.title),
      row(submit("Save scene")));
   onSubmit(ctx,form,async data=>{
      if(adding && story.scenes.length>=sceneLimit) throw new Error("This story has reached 1,000 scenes.");
      const title=textField(data,"title","a scene title",100), kind=data.get("type"),background=data.get("background");
       if (!backgrounds.some(([key])=>key===background)) throw new Error("Choose a valid scene background.");
      if( !sceneTypes.some(([id])=>id===kind)) throw new Error("Choose a scene type.");
       let ending=null;
      if(kind==="ending") {
         const label=data.get("endingKind"); 
         if (!endingKinds.includes(label)) throw new Error("Choose an ending category.");
         ending={id:scene?.ending?.id || crypto.randomUUID(),title:textField(data,"endingTitle","an ending title",100,false) || title,
            kind:label,description:textField(data,"endingDescription","an ending description",2000,false)};
      }
       const next={...scene,id:scene?.id || crypto.randomUUID(),title,
         content:textField(data,"content","narrative",16000,false),type:kind,ending,background,image:readImage(data,"sceneImage",scene?.image),choices:scene?.choices || [],position:scene?.position || null}; 
      await ctx.save(withScene(story,next),true);
       ctx.go("editor",story.id,"scene",next.id);
     ctx.draw();
      ctx.notify("Scene saved.");
   });

   const index=story.scenes.indexOf(scene);
   const change=async (next,affectsReading=false)=>{await ctx.save(next,affectsReading);ctx.draw();}; 
   const saveScene=next=>ctx.save(withScene(story,next),true); 
   return el("section",{},el("h2",{},adding ? "New scene" : "Edit scene"),form,
      scene && row(
        action(ctx,"Set as start",()=>change({...story,startSceneId:scene.id},true),{disabled:story.startSceneId===scene.id}),
          action(ctx,"Move earlier",()=>change(move(story,scene.id,-1)),{disabled:index===0}),
         action(ctx,"Move later",()=>change(move(story,scene.id,1)),{disabled:index===story.scenes.length-1}),
         action(ctx,"Duplicate scene",async()=>{
            if (story.scenes.length>=sceneLimit) throw new Error("This story has reached 1,000 scenes.");
            const copy={...structuredClone(scene),id:crypto.randomUUID(),title:scene.title.slice(0,93)+" (copy)",position:null};
            if (copy.ending) copy.ending.id=crypto.randomUUID();
            copy.choices=copy.choices.map(choice=>({...choice,id:crypto.randomUUID(),
               destinationSceneId:choice.destinationSceneId===scene.id ? copy.id : choice.destinationSceneId}));
            await ctx.save(withScene(story,copy),true);
            ctx.go("editor",story.id,"scene",copy.id);
             ctx.draw();
         }),
         action(ctx,"Delete scene",async()=>{
           if (!confirm("Delete “"+scene.title+"”? Existing choices to this scene will need a new destination.")) return;
             await ctx.save(withoutScene(story,scene.id),true);
            ctx.go("editor",story.id);
            ctx.draw();
          })),scene && choicePanel(ctx,story,scene,state.extra,saveScene));
}

