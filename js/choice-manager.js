import {rulesEditor} from "./variables-editor.js";
import { action , blank , el,field,input,navLink, onSubmit, row,select, submit, textField } from "./utilities.js"; 

export function choiceFrom(data,story,previous) {
  const destinationSceneId=data.get("destination");
  if (!story.scenes.some(scene=>scene.id===destinationSceneId)){
    throw new Error("Choose an existing destination scene."); 
  }
  return {conditions:[],consequences:[],...previous,id:previous?.id || crypto.randomUUID(),
    text:textField(data,"choiceText","choice text",160),destinationSceneId};
}
export function withChoice(scene,choice){
   return {...scene,choices:scene.choices.some(row=>row.id===choice.id) ?
      scene.choices.map(row=>row.id===choice.id ? choice : row) : [...scene.choices,choice]};
} 

export function choicePanel(ctx,story,scene,pick,saveScene){
    const options=story.scenes.map(item=>[item.id,item.title+(item.id===scene.id ? " (this scene)" : "")]);
  const titles=new Map(options);
   const choice=scene.choices.find(item=>item.id===pick);
   const adding=pick==="new-choice" && scene.type!=="ending";
   const base=[story.id,"scene",scene.id];
  const returnToScene=async next=>{ 
      await saveScene(next); 
      ctx.go("editor",...base);
      ctx.draw();
   };
   const list=scene.choices.length ? el("ul",{class:"clean-list"},scene.choices.map(item=>
      el("li",{},el("strong",{},item.text),el("span",{class:"muted"}," → "+(titles.get(item.destinationSceneId) || "Missing destination")+ 
         ((item.conditions?.length || item.consequences?.length) ? " · Rules" : "")),
         row(navLink("Edit choice","editor",[...base,item.id],"button"),
            action(ctx,"Delete choice",()=>returnToScene({...scene,choices:scene.choices.filter(row=>row.id!==item.id)}),
               {"aria-label":"Delete choice "+item.text}))))) : blank("No choices saved for this scene.");

   let form;
   if(choice || adding) {
      const selected=choice?.destinationSceneId || "";
      const destinations=[["","Choose a scene"],...options]; 
     if (selected && !titles.has(selected)) destinations.push([selected,"Missing destination"]);
      form=el("form",{},el("h3",{},adding ? "New choice" : "Edit choice"),
         field("Choice text",input("choiceText",{value:choice?.text,maxlength:160,required:true})),
         field("Choice destination",select("destination",destinations,selected,{required:true})), 
          row(submit("Save choice"),navLink("Cancel","editor",base)));
      onSubmit(ctx,form,async data=>{
         await returnToScene(withChoice(scene,choiceFrom(data,story,choice)));
         ctx.notify("Choice saved.");
      });
    }
   return el("section",{class:"choices-editor"},row(el("h2",{},"Choices"),
      scene.type!=="ending" && navLink("Add choice","editor",[...base,"new-choice"],"button")),
      scene.type==="ending" && scene.choices.length ?
          el("p",{class:"muted"},"The reader stops at this ending. Remove its outgoing choices or change the scene type.") : null,
      form,choice && rulesEditor(ctx,story,choice,async next=>{
         await saveScene(withChoice(scene,next));
          ctx.draw();
      }),list);
}