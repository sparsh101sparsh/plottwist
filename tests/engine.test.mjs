import assert from "node:assert/strict";
import { test} from "node:test";
import {sampleStories } from "../js/samples.js";
import {alignProgress, availableChoices,beginStory, currentScene, followChoice, goBack } from "../js/progress-manager.js";
import { withScene, withoutScene} from "../js/scene-manager.js";
import { mapPositions} from "../js/story-map.js";
import { decodeStory, encodeStory } from "../js/story-transfer.js";
import {storyMetrics} from "../js/statistics.js";
import { validateStory } from "../js/story-validator.js";
import {apply, parseValue } from "../js/variable-engine.js";


const archive=()=>sampleStories()[0];
const choice=(story,state,id)=>followChoice(story,state,id);

test("the featured samples have valid graphs and reachable endings",()=>{
    for (const story of sampleStories()){
        assert.deepEqual(validateStory(story),[]);
        const metrics=storyMetrics(story);
        assert.equal(metrics.reachable,story.scenes.length);
         assert(metrics.reachableEndings>=2);
    }
});


test("conditional branches honor actual consequences, history and previous-scene state",()=>{
     const story=archive();
    const start=beginStory(story); 
    const map=choice(story,start,"go-in");
    const noToken=choice(story,map,"skip-note");
    assert(!availableChoices(story,noToken).some(item=>item.id==="open-cabinet"));
    assert.throws(()=>choice(story,noToken,"open-cabinet"),/playable/);
    const withToken=choice(story,map,"read-note");
    const end=choice(story,withToken,"open-cabinet");
    assert.equal(currentScene(story,end).id,"lanterns");
    assert.equal(availableChoices(story,end).length,0);
    assert.deepEqual(end.discovered,["lanterns-ending"]); 
    assert.deepEqual(map.trail.at(-1).values.pocket,[]);
    assert.equal(goBack(end).decisions,3);
    assert.equal(currentScene(story,goBack(end)).id,"desk");
    assert.deepEqual(goBack(goBack(end)).trail.at(-1).values.pocket,[]);
    assert.equal(beginStory(story,end.discovered).visited.length,1);
});


test("cycles with an exit terminate graph analysis, and deleting a target identifies the broken choice",()=>{
     const story=archive();
    assert.equal(storyMetrics(story).depth,3);
     const changed=withoutScene(story,"desk");
    assert(validateStory(changed).some(warning=>warning.parts.at(-1)==="skip-note" && warning.text.includes("missing destination")));
    assert(validateStory(changed).some(warning=>warning.text.includes("unreachable")));
    assert.equal(availableChoices(changed,choice(changed,beginStory(changed),"go-in")).length,0);
});


test("revision changes clear a stale path while keeping still-valid ending discoveries",()=>{
    const story=archive();
    const end=choice(story,beginStory(story),"stay-out");
    const changed=withScene({...story,revision:story.revision+1},{...story.scenes[0],content:"Updated"});
    const next=alignProgress(changed,end);
   assert.equal(currentScene(changed,next).id,"threshold");
    assert.deepEqual(next.discovered,["street-ending"]); 
    assert.equal(next.decisions,0);
});

test("number, Boolean and inventory values are typed rather than executable",()=>{
    const story=sampleStories()[1];
     assert.throws(()=>parseValue("number","1+2"),/Enter a number/);
     assert.throws(()=>parseValue("boolean","1"),/true or false/);
    const values={trust:999999};
    assert.deepEqual(apply(story,[{variableId:"trust",op:"add",value:10}],values),{trust:1000000});
     assert.equal(values.trust,999999);
     assert.throws(()=>apply(story,[{variableId:"missing",op:"set",value:true}],values),/invalid consequence/);
}); 


test("story transfer preserves art, positions and stable destinations and rejects duplicates",async()=>{
 const story=archive();
  story.cover={name:"cover.png",blob:new Blob([Uint8Array.from([137,80,78,71])],{type:"image/png"})};
  const text=await encodeStory(story);
  const copy=decodeStory(text);
  assert.equal(copy.cover.blob.type,"image/png");
  assert.deepEqual(new Uint8Array(await copy.cover.blob.arrayBuffer()),new Uint8Array([137,80,78,71]));
 assert.deepEqual(mapPositions(copy),mapPositions(story));
  assert.deepEqual(copy.scenes.map(scene=>scene.choices),story.scenes.map(scene=>scene.choices));
  const bad=JSON.parse(text);
  bad.story.scenes.push(bad.story.scenes[0]);
  assert.throws(()=>decodeStory(JSON.stringify(bad)),/duplicate scene ID/);
  assert.throws(()=>decodeStory("{"),/valid JSON/);
});
