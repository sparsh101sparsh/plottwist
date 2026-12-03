import {choiceFrom, withChoice } from "./choice-manager.js";
import {withScene } from "./scene-manager.js";
import {action, blank, el, field, input, navLink,onSubmit, row, select, submit} from "./utilities.js";

const ns="http://www.w3.org/2000/svg";
const width=820,height=465;
const cardWidth=154,cardHeight=58;
function svg(tag,attrs={},text) {
   const node=document.createElementNS(ns,tag);
   for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
   if(text!=null) node.textContent=text;
   return node;
}

export function mapPositions(story) {
   const columns=Math.max(1,Math.ceil(Math.sqrt(story.scenes.length))); 

    return new Map(story.scenes.map((scene,i)=>[scene.id,scene.position ? {...scene.position} :
      {x:120+(i%columns)*202,y:92+Math.floor(i/columns)*120}]));
}

function curve(a,b,index,same){
   if (same) {
      const r=84+index*16;
     return "M "+(a.x+34)+" "+(a.y-29)+" C "+(a.x+r)+" "+(a.y-r)+
         " "+(a.x-r)+" "+(a.y-r)+" "+(a.x-34)+" "+(a.y-29);
   }
   const dx=b.x-a.x,dy=b.y-a.y;
   const horizontal=Math.abs(dx)>=Math.abs(dy)*1.15;
   const offset=horizontal ? Math.sign(dx || 1)*cardWidth/2 : Math.sign(dy || 1)*cardHeight/2;
   const x1=a.x+(horizontal ? offset : 0),x2=b.x-(horizontal ? offset : 0);
    const y1=a.y+(horizontal ? 0 : offset),y2=b.y-(horizontal ? 0 : offset); 
   const bend=18+index*12;
   const mx=(x1+x2)/2+(horizontal ? 0 : bend),my=(y1+y2)/2+(horizontal ? bend : 0); 

   return "M "+x1+" "+y1+" Q "+mx+" "+my+" "+x2+" "+y2;
}

function connectForm(ctx,story,selection) {
    const origins=story.scenes.filter(scene=>scene.type!=="ending").map(scene=>[scene.id,scene.title]); 
   if(!origins.length) return null;
     const destinations=story.scenes.map(scene=>[scene.id,scene.title]);
    const form=el("form",{},row(field("From scene",select("source",origins,
         origins.some(([id])=>id===selection) ? selection : origins[0][0])),
        field("Choice destination",select("destination",destinations,destinations[0][0]))),
        field("Choice text",input("choiceText",{maxlength:160,required:true})),submit("Connect scenes"));
    onSubmit(ctx,form,async data=>{
        const current=ctx.story(story.id);
        const origin=current.scenes.find(scene=>scene.id===data.get("source") && scene.type!=="ending");
        if( !origin) throw new Error("Choose a scene that can have choices.");
        await ctx.save(withScene(current,withChoice(origin,choiceFrom(data,current))),true);
        ctx.draw();
        ctx.notify("Scenes connected.");
    });
    return el("details",{},el("summary",{},"Connect two existing scenes"),form);
}

export function storyMapView(ctx,story,state) {
   const heading=el("h1",{},"Story Map");
    const add=navLink("Add scene","editor",[story.id,"scene","new"],"button");
   if(!story.scenes.length) return el("section",{},heading,blank("Add a scene to start the map."),add);


   const points=mapPositions(story);
   const byId=new Map(story.scenes.map(scene=>[scene.id,scene]));
   const canvas=svg("svg",{viewBox:"0 0 "+width+" "+height,class:"story-map","aria-label":"Story scene connections"}); 
   const marker=svg("marker",{id:"arrowhead",viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:7,markerHeight:7,orient:"auto"});
   marker.append(svg("path",{d:"M 0 0 L 10 5 L 0 10 z",class:"arrow-head"}));
   const definitions=svg("defs");
   definitions.append(marker);
    const pan=svg("g"), lines=svg("g"),nodes=svg("g");
   pan.append(lines,nodes);
   canvas.append(definitions,pan);
   const camera={x:0,y:0,z:1};
   const marks=new Map(),edges=[],adjacent=new Map();
   const pairCounts=new Map();
   let selected=byId.has(state.tab) ? state.tab : byId.has(story.startSceneId) ? story.startSceneId : story.scenes[0].id;
   const inspector=el("section",{class:"map-inspector"});
   const picker=select("map-scene",story.scenes.map(scene=>[scene.id,scene.title]),selected);
   let pointer , saving=false;

    for(const scene of story.scenes) adjacent.set(scene.id,[]); 
   for (const scene of story.scenes) {
      for(const choice of scene.choices){
          if(!points.has(choice.destinationSceneId)) continue;
         const pair=scene.id+"|"+choice.destinationSceneId;
         const index=pairCounts.get(pair) || 0;
         pairCounts.set(pair,index+1);
         const line=svg("path",{class:"map-edge","marker-end":"url(#arrowhead)"});
         line.append(svg("title",{},choice.text));
        const edge={a:scene.id,b:choice.destinationSceneId,index,line};
         edges.push(edge);
          adjacent.get(edge.a).push(edge);
         if(edge.a!==edge.b) adjacent.get(edge.b).push(edge);
         lines.append(line); 
      }
   }

   function positionEdge(edge) {
      edge.line.setAttribute("d",curve(points.get(edge.a),points.get(edge.b),edge.index,edge.a===edge.b));
   }
   function positionNode(id){
      const at=points.get(id);
      marks.get(id).setAttribute("transform","translate("+at.x+" "+at.y+")");
   }
   function view() { pan.setAttribute("transform","translate("+camera.x+" "+camera.y+") scale("+camera.z+")"); }


   function inspect(id) {
      selected=id;
      picker.value=id;
     const scene=byId.get(id);
      for (const [key,node] of marks) node.setAttribute("aria-pressed",String(key===id));
      for (const edge of edges) edge.line.classList.toggle("related-edge",edge.a===id || edge.b===id); 
      inspector.replaceChildren(row(el("h2",{},scene.title),navLink("Edit selected scene","editor",[story.id,"scene",id],"button")),
         scene.choices.length ? el("ul",{class:"clean-list"},scene.choices.map(choice=>
            el("li",{},choice.text+" → ",byId.has(choice.destinationSceneId) ?
               action(ctx,byId.get(choice.destinationSceneId).title,()=>inspect(choice.destinationSceneId)) : "Missing scene"))) :
            blank("This scene has no outgoing choices."));
   }


   for(const scene of story.scenes){
      const node=svg("g",{class:"map-node "+(scene.type==="ending" ? "map-ending" : ""),
         role:"button",tabindex:0,"data-id":scene.id,"aria-label":scene.title});
      node.append(svg("rect",{x:-cardWidth/2,y:-cardHeight/2,width:cardWidth,height:cardHeight,rx:3}),
         svg("text",{x:0,y:-3,"text-anchor":"middle"},scene.title.length>20 ? scene.title.slice(0,19)+"…" : scene.title),
         svg("text",{x:0,y:16,"text-anchor":"middle",class:"map-caption"},
            (story.startSceneId===scene.id ? "Start · " : "")+(scene.type==="ending" ? "Ending" : scene.type==="decision" ? "Decision" : "Scene")));
      node.addEventListener("keydown",event=>{ 
          if (event.key==="Enter" || event.key===" ") { event.preventDefault(); inspect(scene.id); }
       });
      node.addEventListener("dblclick",()=>ctx.go("editor",story.id,"scene",scene.id));
      nodes.append(node);
       marks.set(scene.id,node);
      positionNode(scene.id);
   }
   edges.forEach(positionEdge);

   function resetView() {
      const live=[...points.values()];
      const loX=Math.min(...live.map(p=>p.x))-100,hiX=Math.max(...live.map(p=>p.x))+100;
      const loY=Math.min(...live.map(p=>p.y))-65,hiY=Math.max(...live.map(p=>p.y))+65; 
      const scale=Math.min(1,(width-42)/(hiX-loX),(height-42)/(hiY-loY));
      camera.z=Math.max(.25,scale);
      const center=scale<.25 ? points.get(selected) : {x:(loX+hiX)/2,y:(loY+hiY)/2}; 
      camera.x=width/2-center.x*camera.z;
      camera.y=height/2-center.y*camera.z;
      view();
   } 
   function zoom(factor){
      const next=Math.min(3,Math.max(.2,camera.z*factor)); 
      camera.x=width/2-(width/2-camera.x)*next/camera.z;
      camera.y=height/2-(height/2-camera.y)*next/camera.z;
      camera.z=next;
      view();
   }
   function screen(event){

      return new DOMPoint(event.clientX,event.clientY).matrixTransform(canvas.getScreenCTM().inverse());
   }
   canvas.addEventListener("pointerdown",event=>{ 
      if(event.button!==0 || pointer || saving || ctx.busy) return;
      const id=event.target.closest("[data-id]")?.dataset.id;
      if( id) inspect(id);
       pointer={id,key:event.pointerId,start:screen(event),origin:id ? {...points.get(id)} : {...camera},moved:false};
      canvas.setPointerCapture(event.pointerId);
   });
   canvas.addEventListener("pointermove",event=>{
      if (!pointer || pointer.key!==event.pointerId) return;
      const point=screen(event),dx=point.x-pointer.start.x,dy=point.y-pointer.start.y;
      if(!pointer.moved && dx*dx+dy*dy<9) return; 
      pointer.moved=true;
      if(pointer.id) {
         points.set(pointer.id,{x:pointer.origin.x+dx/camera.z,y:pointer.origin.y+dy/camera.z});
         positionNode(pointer.id);
         adjacent.get(pointer.id).forEach(positionEdge);
      } else {
         camera.x=pointer.origin.x+dx;camera.y=pointer.origin.y+dy;view();
      }
   });
   canvas.addEventListener("pointerup",event=>{
      if(!pointer || event.pointerId!==pointer.key) return; 
      const {id,origin,moved}=pointer;
      pointer=null;
      if (id && moved) ctx.run(null,async()=>{
         saving=true;
         const current=ctx.story(story.id);
         try {await ctx.save(withScene(current,{...current.scenes.find(scene=>scene.id===id),position:points.get(id)})); }
         catch (error){ points.set(id,origin);positionNode(id);adjacent.get(id).forEach(positionEdge);throw error; } 
         finally {saving=false; }
      });
   });
   canvas.addEventListener("lostpointercapture",()=>{
      if (pointer?.id && pointer.moved) {
         points.set(pointer.id,pointer.origin);
         positionNode(pointer.id); 
         adjacent.get(pointer.id).forEach(positionEdge);
      }
      pointer=null;
   });
   picker.addEventListener("change",()=>{inspect(picker.value);resetView();});
   inspect(selected);
    resetView();
   return el("section",{},heading,row(add,action(ctx,"Zoom in",()=>zoom(1.25)),action(ctx,"Zoom out",()=>zoom(.8)),
      action(ctx,"Reset view",resetView)),
      el("p",{class:"muted"},"Drag a scene to save its position. Drag empty space to pan. Double-click a scene to edit it."),
      field("Map scene",picker),canvas,inspector,connectForm(ctx,story,selected));
}

