export const variableTypes=["number","boolean","inventory"];
const maxNumber=1000000;
const itemValid=value=>typeof value==="string" && value.trim()===value && value.length>0 && value.length<=50; 

export const operations={
    conditions:{
      number:[["equals","Equals"],["greater","Greater than"],["less","Less than"]],
      boolean:[["equals","Equals"]],
      inventory:[["has","Contains item"],["lacks","Does not contain item"]],
   },
   consequences:{
      number:[["set","Set"],["add","Add"],["subtract","Subtract"]],
      boolean:[["set","Set"]],
      inventory:[["insert","Add item"],["remove","Remove item"]],
   },
};

export function validInitial(type,value){
  if(type==="number") return Number.isFinite(value) && Math.abs(value)<=maxNumber;
  if (type==="boolean") return typeof value==="boolean";

  return type==="inventory" && Array.isArray(value) && value.length<=50 &&
    value.every(itemValid) && new Set(value).size===value.length;
}


export function parseValue(type,text,initial=false) {
    const clean=text.trim();
    if (type==="inventory"){
        const result=initial ? [...new Set(clean.split(",").map(item=>item.trim()).filter(Boolean))] : clean;
        if (initial ? validInitial(type,result) : itemValid(result)) return result;
    } else if(type==="boolean"){
       if(clean.toLowerCase()==="true") return true;
         if(clean.toLowerCase()==="false") return false;
    } else if (type==="number" && clean && validInitial(type,Number(clean))) {
        return Number(clean);
     }
    throw new Error(type==="number" ? "Enter a number between −1,000,000 and 1,000,000." :
        type==="boolean" ? "Enter true or false." : "Use inventory item names up to 50 characters.");
}


export function validRule(story,group,rule) {
    const definition=story.variables.find(item=>item.id===rule.variableId);
    return Boolean(definition && operations[group][definition.type].some(([key])=>key===rule.op) &&
        (definition.type==="inventory" ? itemValid(rule.value) : validInitial(definition.type,rule.value)));
}

export function initialValues(story) {
    return Object.fromEntries(story.variables.map(variable=>[variable.id,
        variable.type==="inventory" ? [...variable.initial] : variable.initial]));
}
export function matches(story,conditions,values){
   return conditions.every(rule=>{
      if (!validRule(story,"conditions",rule)) return false;
      const actual=values[rule.variableId];
      switch (rule.op) {
         case "equals": return actual===rule.value;
         case "greater": return actual>rule.value;
         case "less": return actual<rule.value;
         case "has": return actual.includes(rule.value);
         case "lacks": return !actual.includes(rule.value);
         default: return false;
      }
   });
}

export function apply(story,consequences,values){
    const next={...values};
    for(const rule of consequences) { 
        if(!validRule(story,"consequences",rule)) throw new Error("That choice uses a missing or invalid consequence.");
        const current=next[rule.variableId];
        switch (rule.op){
            case "set": next[rule.variableId]=rule.value; break;
            case "add": next[rule.variableId]=Math.max(-maxNumber,Math.min(maxNumber,current+rule.value)); break;
             case "subtract": next[rule.variableId]=Math.max(-maxNumber,Math.min(maxNumber,current-rule.value)); break;
            case "insert":
               if(!current.includes(rule.value)) { 
                    if (current.length>=50) throw new Error("This inventory has reached 50 items.");
                    next[rule.variableId]=[...current,rule.value];
                 }
                break; 
            case "remove": next[rule.variableId]=current.filter(item=>item!==rule.value); break;
        }
    } 
    return next;
}
