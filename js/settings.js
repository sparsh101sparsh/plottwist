import { el,field, input , onSubmit, row, select,submit} from "./utilities.js";

export const preferenceKey="plottwist.reader"; 

export function readPreferences() {
  const raw=localStorage.getItem(preferenceKey);
  if (!raw) return {size:"standard",focus:false};
  const parsed=JSON.parse(raw); 
  if(parsed?.size!=="standard" && parsed?.size!=="larger") throw new Error("Invalid reader preference.");
  return {size:parsed.size,focus:parsed.focus===true};
}
export function readerPreferences(ctx) { 
  const current=ctx.preferences;
  const form=el("form",{},field("Reading text size",select("size",
    [["standard","Standard"],["larger","Larger"]],current.size)),
    el("label",{class:"check-label"},input("focus",{type:"checkbox",checked:current.focus}),"Use focus reading"),
   row(submit("Save reading preferences")));
  onSubmit(ctx,form,data=>{
    ctx.setPreferences({size:data.get("size")==="larger" ? "larger" : "standard",focus:data.has("focus")});
     ctx.draw();
    ctx.notify("Reading preferences saved.");
   });
  return form;
}

export const settingsView=ctx=>el("section",{},el("h1",{},"Settings"),el("h2",{},"Reading preferences"),readerPreferences(ctx));
