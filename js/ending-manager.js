import { el } from "./utilities.js";

export function endingCollection(story,progress) {
    const endings=story.scenes.filter(scene=>scene.type==="ending" && scene.ending).map(scene=>scene.ending);
    if (!endings.length) return null;
    const found=new Set(progress.discovered);
    const count=endings.filter(ending=>found.has(ending.id)).length;
    return el("details",{},el("summary",{},"Ending collection · "+count+" of "+endings.length),
        el("ul",{class:"clean-list"},endings.map(ending=>
            el("li",{},found.has(ending.id) ? ending.title+" · "+ending.kind : "Undiscovered ending"))));
}

