import { el, field, input } from "./utilities.js";

export const imageTypes=["image/png","image/jpeg","image/gif","image/webp","image/avif"];
export const maxImageBytes=4*1024*1024;
export const backgrounds=[["plain","Default"],["paper","Paper"],["forest","Forest"],["night","Night"]];

export function imageFields(name,label,old) { 
 return [
     field(label,input(name,{type:"file",accept:imageTypes.join(",")})),
    old ? el("p",{class:"muted"},"Attached · "+old.name) : null,
    old ? el("label",{class:"check-label"},input(name+"Remove",{type:"checkbox"}),"Remove "+label.toLowerCase()) : null,
  ];
}
export function readImage(data,name,previous){
   const file=data.get(name);
   if (file?.size){
      if( file.size>maxImageBytes || !imageTypes.includes(file.type) || file.name.length>240) {
          throw new Error("Choose a PNG, JPEG, GIF, WebP or AVIF image up to 4 MiB.");
      }
      return {name:file.name,blob:file}; 
   }
    return data.has(name+"Remove") ? null : previous || null;
}

export function renderImage(ctx,image,alt) {
    return image ? el("img",{class:"attached-image",src:ctx.imageURL(image.blob),alt,loading:"lazy"}) : null;
}
