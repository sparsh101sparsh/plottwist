import {backgrounds,imageTypes, maxImageBytes} from "./media.js";
import {endingKinds,sceneLimit, sceneTypes } from "./scene-manager.js";
import {genres} from "./story-manager.js";
import { operations,validInitial, validRule , variableTypes} from "./variable-engine.js";
import { action, el,field, input,navLink,onSubmit,row, submit} from "./utilities.js";

const version=1; 
const maxFileBytes=64*1024*1024;
function requireThat(valid,name){
  if (!valid) throw new Error("Invalid "+name+" in this PlotTwist file.");
}
function object(value,name)  {
   requireThat(value && typeof value==="object" && !Array.isArray(value),name);
    return value;
}
function text(value,max,name,optional=false){ 
    requireThat(typeof value==="string" && value.length<=max && (optional || value.trim()),name);
     return value;
}
function id(value,name,allowEmpty=false) {
   requireThat((allowEmpty && value==="") || (typeof value==="string" && /^[A-Za-z0-9_-]{1,80}$/.test(value) &&
      !Object.hasOwn(Object.prototype,value) && !["new","new-choice"].includes(value)),name);
  return value;
}
function list(value,max,name){ 
   requireThat(Array.isArray(value) && value.length<=max,name); 
   return value; 
}
function unique(values,name){
  requireThat(new Set(values).size===values.length,name);
}
function flag(value,name){
    requireThat(typeof value==="boolean",name);
   return value;
}
function int(value,name) {
   requireThat(Number.isSafeInteger(value) && value>=0,name);
  return value; 
}
function decodeImage(raw) {
  if (raw===null) return null;
  object(raw,"image");
  const name=text(raw.name,240,"image name");
  requireThat(imageTypes.includes(raw.type) && typeof raw.data==="string" && raw.data.length<=5592408,"image encoding");
  let bytes;
  try {bytes=atob(raw.data); } 
  catch {throw new Error("Invalid base64 image in this PlotTwist file."); }
  requireThat(bytes.length>0 && bytes.length<=maxImageBytes,"image size");
 return {name,blob:new Blob([Uint8Array.from(bytes,char=>char.charCodeAt(0))],{type:raw.type})};
}


async function encodeImage(image){
   if (!image) return null;
  const bytes=new Uint8Array(await image.blob.arrayBuffer());
  let binary="";
  for(let i=0;i<bytes.length;i+=32768) binary+=String.fromCharCode(...bytes.subarray(i,i+32768));

  return {name:image.name,type:image.blob.type,data:btoa(binary)};
}

function readRules(raw,story,group){
    const allowed=new Set(Object.values(operations[group]).flat().map(([key])=>key));

    return list(raw,30,group).map(row=>{
        object(row,"choice rule");
        const rule={variableId:id(row.variableId,"rule variable ID"),op:row.op,value:row.value};
        requireThat(allowed.has(rule.op) && (typeof rule.value==="boolean" ||
             (typeof rule.value==="string" && rule.value.length>0 && rule.value.length<=50) ||
            validInitial("number",rule.value)),"rule operation or value");
        if(story.variables.some(variable=>variable.id===rule.variableId)) requireThat(validRule(story,group,rule),"typed rule");

        return rule;
     }); 
}
function readScene(raw,story) {
    object(raw,"scene");
    const type=raw.type;
    requireThat(sceneTypes.some(([key])=>key===type),"scene type");
    let ending=null;
     if (type==="ending"){
        const data=object(raw.ending,"ending");
        requireThat(endingKinds.includes(data.kind),"ending category");
        ending={id:id(data.id,"ending ID"),title:text(data.title,100,"ending title"),
             kind:data.kind,description:text(data.description,2000,"ending description",true)};
    } else requireThat(raw.ending===null,"ending attached to a non-ending scene");
    const position=raw.position===null ? null : object(raw.position,"scene position"); 
    if(position) requireThat([position.x,position.y].every(v=>Number.isFinite(v) && Math.abs(v)<=1e7),"scene coordinates");
    requireThat(backgrounds.some(([key])=>key===raw.background),"scene background");
    const choices=list(raw.choices,10000,"choice list").map(row=>{
        object(row,"choice");
        return {id:id(row.id,"choice ID"),text:text(row.text,160,"choice text"),
            destinationSceneId:id(row.destinationSceneId,"destination ID",true),
            conditions:readRules(row.conditions,story,"conditions"),
            consequences:readRules(row.consequences,story,"consequences")};
    }); 
    return {id:id(raw.id,"scene ID"),title:text(raw.title,100,"scene title"),
        content:text(raw.content,16000,"scene narrative",true),type,ending,choices,
         position:position ? {x:position.x,y:position.y} : null,background:raw.background,image:decodeImage(raw.image)}; 
}
export function decodeStory(source) {
   let envelope;
  try { envelope=JSON.parse(source); }
  catch(error) {
    if(!(error instanceof SyntaxError)) throw error;
     throw new Error("Choose a valid JSON file.");
  }
   object(envelope,"file");
  requireThat(envelope.format==="plottwist" && envelope.version===version,"format version");
  const raw=object(envelope.story,"story");
 requireThat(genres.includes(raw.genre) && ["draft","complete"].includes(raw.status),"story genre or status");
  const variables=list(raw.variables,60,"variables").map(item=>{
    object(item,"variable");
    requireThat(variableTypes.includes(item.type) && validInitial(item.type,item.initial),"initial variable value");

    return {id:id(item.id,"variable ID"),name:text(item.name,50,"variable name"),type:item.type,initial:item.initial};
  });
  unique(variables.map(item=>item.id),"duplicate variable ID");
  unique(variables.map(item=>item.name.toLowerCase()),"duplicate variable name");
  const story={id:id(raw.id,"story ID"),title:text(raw.title,100,"story title"),
    description:text(raw.description,4000,"description",true),author:text(raw.author,80,"author",true),
    genre:raw.genre,status:raw.status,archived:flag(raw.archived,"archive status"),favorite:flag(raw.favorite,"favorite"),
    createdAt:int(raw.createdAt,"creation date"),updatedAt:int(raw.updatedAt,"modified date"),
    startSceneId:id(raw.startSceneId,"starting scene ID",true),revision:0,variables,cover:decodeImage(raw.cover)};
  requireThat(story.createdAt<=8640000000000000 && story.updatedAt<=8640000000000000,"date range");
  story.scenes=list(raw.scenes,sceneLimit,"scenes").map(scene=>readScene(scene,story));
  unique(story.scenes.map(scene=>scene.id),"duplicate scene ID");
  unique(story.scenes.flatMap(scene=>scene.choices.map(choice=>choice.id)),"duplicate choice ID");
  unique(story.scenes.flatMap(scene=>scene.ending ? [scene.ending.id] : []),"duplicate ending ID");
  return story;
}

export async function encodeStory(story){
    const scenes=[];
    for(const scene of story.scenes) scenes.push({...scene,background:scene.background || "plain",image:await encodeImage(scene.image),
        choices:scene.choices.map(choice=>({conditions:[],consequences:[],...choice}))});

    return JSON.stringify({format:"plottwist",version,story:{...story,cover:await encodeImage(story.cover),scenes}},null,2);
}
export async function exportStory(story) {
  const file=new Blob([await encodeStory(story)],{type:"application/json"});
  if (file.size>maxFileBytes) throw new Error("This story is too large for a single 64 MiB JSON file."); 
  const url=URL.createObjectURL(file);
  const name=story.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "story";
  el("a",{href:url,download:name+".plottwist.json"}).click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}


export function importView(ctx) {
  const file=input("import-file",{type:"file",accept:".json,application/json",required:true});
  const preview=el("div",{"aria-live":"polite"});
  const form=el("form",{},field("PlotTwist JSON file",file),submit("Preview import"));
  file.addEventListener("change",()=>preview.replaceChildren());
  onSubmit(ctx,form,async()=>{
    preview.replaceChildren();
     const picked=file.files[0]; 
    if (picked.size>maxFileBytes) throw new Error("Choose a PlotTwist JSON file up to 64 MiB.");
    const story=decodeStory(await picked.text());
    if(picked!==file.files[0]) return;
    const duplicate=Boolean(ctx.story(story.id));
     preview.replaceChildren(el("h2",{},story.title),el("p",{},story.genre+" · "+story.scenes.length+" scenes"),
     duplicate && el("p",{},"This story ID already exists. Importing creates a separate copy."),
      action(ctx,"Save imported story",async()=>{
        const next={...story,id:crypto.randomUUID(),title:duplicate ? story.title.slice(0,93)+" (copy)" : story.title};
        await ctx.save(next);
        ctx.go("editor",next.id); 
        ctx.draw();
        ctx.notify("Story imported.");
      },{class:"primary"}));
  });
   return el("section",{},el("h1",{},"Import story"),form,preview,
    row(navLink("Back to My Stories","library",[],"button")));
}

