import { operations,parseValue, variableTypes } from "./variable-engine.js";
import {action,blank,el, field,input, onSubmit,row, select,submit, textField} from "./utilities.js";

export function variablesView(ctx,story) {
  const form=el("form",{},row(field("Variable name",input("name",{required:true,maxlength:50})), 
    field("Variable type",select("type",variableTypes.map(type=>[type,type]),"number")), 
    field("Initial value",input("initial",{maxlength:2000}))),submit("Add variable"));
  onSubmit(ctx,form,async data=>{
    if (story.variables.length>=60) throw new Error("This story has reached 60 variables.");
    const name=textField(data,"name","a variable name",50);
    const type=data.get("type");
    if( !variableTypes.includes(type) || story.variables.some(variable=>variable.name.toLowerCase()===name.toLowerCase())) {
      throw new Error("Choose a supported type and a unique name.");
     }
    const initial=parseValue(type,String(data.get("initial")),true);
    await ctx.save({...story,variables:[...story.variables,{id:crypto.randomUUID(),name,type,initial}]},true);
    ctx.draw();
    ctx.notify("Variable added.");
  });

  return el("section",{},el("h2",{},"Story variables"),
    el("p",{class:"muted"},"Use a number, true or false, or comma-separated inventory items. An empty inventory is allowed."),
    form,story.variables.length ? el("ul",{class:"clean-list"},story.variables.map(variable=>
      el("li",{},el("strong",{},variable.name),el("p",{},"Initial "+variable.type+" value · "+JSON.stringify(variable.initial)),
        action(ctx,"Delete variable",async()=>{
          if (!confirm("Delete “"+variable.name+"”? Choices using it will need to be repaired.")) return;
          await ctx.save({...story,variables:story.variables.filter(item=>item.id!==variable.id)},true);
          ctx.draw();
        },{"aria-label":"Delete variable "+variable.name})))) : blank("This story has no variables."));
}
export function rulesEditor(ctx,story,choice,commit) {
  const groups=[["conditions","Conditions","Add condition"],["consequences","Consequences","Add consequence"]];
  return el("div",{class:"rules-editor"},groups.map(([group,label,button])=>{ 
    const rules=choice[group] || [];
    const byId=new Map(story.variables.map(item=>[item.id,item]));
    const menu=select(group+"Variable",story.variables.map(item=>[item.id,item.name]),story.variables[0]?.id);
    const op=select(group+"Op",[],null),value=input(group+"Value",{required:true,maxlength:50});
     function configure(){
      const variable=byId.get(menu.value);
      if (!variable) return;
      op.replaceChildren(...operations[group][variable.type].map(([key,name])=>el("option",{value:key},name)));
       value.placeholder=variable.type==="boolean" ? "true or false" : variable.type==="inventory" ? "Item name" : "Number";
    }
    menu.addEventListener("change",configure);
    configure();
    const form=el("form",{},row(field(label+" variable",menu),field(label+" operation",op),
      field(label+" value",value)),submit(button));
    onSubmit(ctx,form,async data=>{
      if (rules.length>=30) throw new Error("A choice can have up to 30 "+group+".");
      const variable=byId.get(data.get(group+"Variable")), operation=data.get(group+"Op");
      if (!variable || !operations[group][variable.type].some(([key])=>key===operation)) { 
        throw new Error("Choose a variable and compatible operation.");
      }
       const next={variableId:variable.id,op:operation,value:parseValue(variable.type,String(data.get(group+"Value")))};
      await commit({...choice,[group]:[...rules,next]});
      ctx.notify(label+" updated.");
     }); 
    return el("section",{},el("h3",{},label),
      rules.length ? el("ul",{class:"clean-list"},rules.map((rule,i)=>
        el("li",{},(byId.get(rule.variableId)?.name || "Missing variable")+" · "+rule.op+" · "+rule.value,
          row(action(ctx,"Remove "+(group==="conditions" ? "condition" : "consequence"),
            ()=>commit({...choice,[group]:rules.filter((_,index)=>index!==i)})))))) : null, 
      story.variables.length ? form : blank("Create a story variable to add "+group+"."));
  }));
}
