export function el(tag , attrs ={},...children) {
  const node =document.createElement(tag);
  for(const [name,value] of Object.entries(attrs)) {
     if(value != null && value !== false) node.setAttribute(name, value === true ? "" : value);
   }
  for(const child of children.flat(Infinity)) {
    if (child != null && child !== false) node.append(child);
   }
  return node;
}

export const field=(label, control)=>el("label",{} , label, control);
export const input=(name,attrs= {}) => el("input",{name,...attrs});
export const area =  (name,value , attrs = {}) => el("textarea",{ name, rows: 4,...attrs },value); 
export const link= (label,href,kind) => el("a", {href,class:kind},label);
export const blank =message => el("p", { class:"empty" }, message);
export const trimmed = (data,name)=>String(data.get(name) ?? "").trim();
export function select(name, options, value, attrs={})  {
  const box =el("select",{name, ...attrs},options.map(([key,title]) =>
    el("option", {value: key },title)));
  if (value != null) box.value=value;
  return box;
}
export function action(ctx, label,task, attrs = {}){
  const button =el("button",{ type:"button", ...attrs }, label);
  button.addEventListener("click", () => ctx.run(button,task));
  return button;
}

export function onSubmit(ctx, form, task){ 
  form.addEventListener("submit",event => {
    event.preventDefault();
    const data=new FormData(form);
    ctx.run(event.submitter, ()=> task(data));
  });
}


export function navLink(label, section, parts = [], kind) {
    return link(label, "#" + [section,...parts].map(encodeURIComponent).join("/"),kind); 
}

export const submit= label=>el("button", {type:"submit",class:"primary"},label);
export const row =(...items) => el("div",{class:"row"},items);

export function textField(data,key, label, maximum,required =true) {
    const value=trimmed(data,key); 
    if ((required && !value) || value.length>maximum){
        throw new Error("Enter "+label+" of up to "+maximum+" characters."); 
    }

    return value; 
}
