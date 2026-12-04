import { makeStory } from "./story-manager.js";

const edge=(id,text,destinationSceneId,conditions=[],consequences=[])=>
  ({id,text,destinationSceneId,conditions,consequences});
const scene=(id,title,content,choices,position)=>({
   id,title,content,choices,position,background:"plain",image:null,ending:null,
   type:choices.length>1 ? "decision" : "normal",
});
const ending=(id,title,content,kind,description,position)=>({
   ...scene(id,title,content,[],position),type:"ending",ending:{id:id+"-ending",title,kind,description},
});
const point=(x,y)=>({x,y});


function archive() {
    const story=makeStory({title:"The Lantern Archive",genre:"Mystery",author:"PlotTwist", 
        description:"A sealed lending archive contains a lantern that may remember an old town's missing street names.",
        status:"complete"},"sample-lantern-archive");
    story.variables=[{id:"pocket",name:"Pocket",type:"inventory",initial:[]}];
    story.startSceneId="threshold";
     story.scenes=[
        scene("threshold","After closing",
            "Rain runs from the eaves. The archive door stands open just far enough to admit the smell of lamp oil.",[
                edge("go-in","Enter the archive","maproom"),edge("stay-out","Walk back to the station","street"),
            ],point(100,215)),
        scene("maproom","The map room",
             "Someone has flattened a damp map under a brass weight. A small ivory token holds down one corner.",[
                edge("read-note","Read the note and pocket the token","desk",[],[{variableId:"pocket",op:"insert",value:"ivory token"}]),
                edge("skip-note","Follow the index downstairs","desk"),
            ],point(290,155)),
       scene("desk","The keeper’s desk",
             "The keeper sets a copy of the map beside a cabinet with a narrow ivory slot. She says the street names are there for anyone who can find them.",[
                edge("open-cabinet","Try the ivory token","lanterns",[{variableId:"pocket",op:"has",value:"ivory token"}]),
                edge("back-map","Return upstairs for another look","maproom"),
                edge("keep-copy","Leave with the map copy","copy"),
            ],point(520,220)),
        ending("street","The empty platform","The last train waits with its lights on. You keep the rain-stained archive address.",
            "Neutral Ending","The archive remains unread tonight.",point(285,345)),
        ending("copy","Names on paper","The map copy contains the name of the road your grandmother used to describe.", 
             "Good Ending","You recover one street name and leave the lantern undisturbed.",point(720,320)),
         ending("lanterns","Light under glass","The token turns. One lantern reveals a row of streets where the maps show only water.",
            "Secret Ending","You discover the archive's hidden record.",point(725,106)),
    ];
    return story;
}
function ferry() { 
    const story=makeStory({title:"The Evening Ferry",genre:"Adventure",author:"PlotTwist",
        description:"A harbor cook asks you to carry a parcel across the river before the tide turns.",
         status:"complete"},"sample-evening-ferry");
     story.variables=[{id:"trust",name:"Trust",type:"number",initial:0}];
    story.startSceneId="pier";
    story.scenes=[
        scene("pier","The closed pier","At low tide, the harbor cook has a parcel to deliver and a loose line to secure.",[
            edge("help","Secure the line for the cook","ramp",[],[{variableId:"trust",op:"add",value:1}]),
            edge("wait","Wait at the boarding ramp","ramp"),
        ],point(110,205)),
        scene("ramp","The boarding ramp","The cook can make one more crossing. She looks down at the neat coil by the bollard.",[
            edge("cross","Accept the crossing","far-shore",[{variableId:"trust",op:"greater",value:0}]),
            edge("bell","Leave the parcel with the harbor bell","bell"),
       ],point(315,204)),
        ending("far-shore","Across the river","You step onto the far shore and hand the parcel to a waiting baker.",
             "Good Ending","The parcel arrives before the tide turns.",point(540,113)),
        ending("bell","The next departure","The bell rings once. You leave the parcel with the harbor clerk, who writes a note for the morning boat.",
            "Alternate Ending","Delivery will wait for another tide.",point(545,302)),
    ];
     return story;
}

export function sampleStories() {

    return [archive(),ferry()];
}
