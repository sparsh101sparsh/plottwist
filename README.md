# PlotTwist
browser-based interactive fiction studio built with plain html, css, javascript modules, svg, and indexeddb

![PlotTwist story library](screenshots/library.png)
lets you write branching stories, inspect choice graphs on an svg map, attach scene artwork, and play endings locally without any backend or build step.
> if you just want to run the test suite or inspect a sample save envelope, jump to the end


# Motive
- wanted to see how far browser storage and plain dom modules can go before needing a framework or bundler
- keeps story drafts and reading progress local in indexeddb so nothing leaves your machine unless you export a json file
- avoids eval for branch rules by restricting conditions and consequences to typed number, boolean, and inventory checks


# How to Run/Test
## Run & Build locally
1. clone the repository and enter the folder
```
git clone https://github.com/sparsh101sparsh/plottwist.git
cd plottwist
```
2. start any static file server from the repo root (needed so es modules load properly)
```
python3 -m http.server 8000
```
3. open http://localhost:8000 in your browser
4. run the engine and transfer tests with node (tested on node v24)
```
node --test tests/engine.test.mjs
```
### Note
- opening index.html over `file://` fails because browsers block es module imports without http
- drafts, images, and read sessions live inside browser indexeddb under the `plottwist` database (version 2), while reader size and focus mode live in localstorage under `plottwist.reader`
> to wipe all local app state cleanly in chrome or devtools, clear site data for localhost or delete the `plottwist` indexeddb database
## Flow
1. click Load sample stories in My Stories to add The Lantern Archive (6 scenes, 3 endings) and The Evening Ferry (4 scenes, 2 endings)
![PlotTwist story editor](screenshots/editor.png)
2. open Story Editor or Story Map to edit scenes, add variable conditions, drag nodes on the svg canvas, or check validation warnings
![PlotTwist svg story map](screenshots/map.png)
3. click Play story or Preview story to walk through conditional branches, revisit earlier choices, and unlock endings
![PlotTwist story player](screenshots/player.png)


# Features
### Implementation of Story Studio
- Story Storage : indexeddb wrapper with two object stores (stories and progress) and cascade deletes across play sessions via the storyId index
- Router : hash-based navigation parsing `#page/id/tab/item/extra` into active editor, map, validation, stats, settings, or player views
- Story Validation : breadth-first reachability walks from startSceneId and backwards from endings to catch dead ends, missing targets, orphans, empty scenes, and broken variable rules
- Variable Engine : pure rule evaluator supporting number, boolean, and inventory state with safe min/max bounds (-1000000 to 1000000, max 50 items per inventory)
- Story Map : draggable svg node graph with curved choice arrows, self-loop arcs, conditional choice badges, zoom/pan controls, and persisted coordinates
- Progress Align : tracks choice trail (capped at 1500 entries) and activity log (300 entries); bumps story revision on structural edits so stale play trails reset while keeping discovered endings
- Story Transfer : single-file json export/import (`format: "plottwist", version: 1`) encoding uploaded png/jpeg/gif/webp/avif images (up to 4 MiB each, 64 MiB max file) as base64
## Variable Rules & Formats
- number : conditions equals, greater, less and consequences set, add, subtract
- boolean : condition equals and consequence set
- inventory : conditions has, lacks and consequences insert, remove
- endings : tagged as Good Ending, Bad Ending, Neutral Ending, Secret Ending, or Alternate Ending
## Routes
- `#library` -> filter, sort, search, archive, duplicate, delete, or load sample stories
- `#create` -> create a new story with title, author, genre, status, and optional cover image
- `#editor/<storyId>` -> edit story details, variables, scenes, and conditional choices
- `#map/<storyId>` -> pan/zoom svg graph, drag scene positions, and wire choices directly
- `#validate/<storyId>` -> list graph warnings with direct links back to each broken scene or choice
- `#statistics/<storyId>` -> view counts for scenes, choices, endings, branching scenes, reachable nodes, and minimum-choice depth
- `#play/<storyId>` or `#play/<storyId>/preview` -> read story interactively with background theme (plain, paper, forest, night), text size toggle, fullscreen mode, back button, and ending tracker
- `#import` -> validate a .plottwist.json file and save a separate copy if its story id already exists
- `#settings` -> toggle reading text size (standard or larger) and focus mode
## Project Files
- index.html -> shell markup linking the six stylesheets and js/app.js
- css/style.css, css/layout.css, css/components.css, css/editor.css, css/player.css, css/map.css -> base theme, sidebar shell, reader surfaces, and svg canvas styling
- js/app.js -> top-level state store, hash listener, object url cleanup, and view dispatcher
- js/router.js, js/utilities.js, js/storage.js -> hash routing, dom element helpers, and indexeddb transactions
- js/story-manager.js, js/scene-manager.js, js/choice-manager.js -> story library, scene pagination/reordering, and choice rules ui
- js/variable-engine.js, js/variables-editor.js, js/progress-manager.js -> variable state engine and immutable progress transitions
- js/story-map.js, js/story-validator.js, js/statistics.js -> svg node graph, structural graph checks, and depth metrics
- js/story-player.js, js/ending-manager.js, js/media.js, js/settings.js -> interactive reader, ending discovery grid, image validation, and localstorage preferences
- js/story-transfer.js, js/samples.js -> validated json import/export and built-in sample stories
- tests/engine.test.mjs -> 6 unit tests covering samples, branching state, cycles, revisions, typed variables, and base64 image transfer


# Future Versions
- interactive debug panel in preview mode so writers can override starting variable values manually
- markdown and standalone html export targets next to the current json format
- undo stack for dragged map positions and accidental scene deletions


## Resources
https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API
https://developer.mozilla.org/en-US/docs/Web/SVG
https://nodejs.org/api/test.html


# AI Use
- used to learn and simplify indexeddb transactions, svg quadratic curves, and bfs graph reachability checks
- used some code snippets here and there in code, mainly for base64 image chunk encoding in story-transfer.js and writing edge-case assertions in tests


# Some Example Data & Tests
```
{
  "format": "plottwist",
  "version": 1,
  "story": {
    "id": "demo-story",
    "title": "Demo",
    "description": "",
    "author": "",
    "genre": "Mystery",
    "status": "draft",
    "archived": false,
    "favorite": false,
    "createdAt": 1700000000000,
    "updatedAt": 1700000000000,
    "startSceneId": "start",
    "variables": [],
    "cover": null,
    "scenes": [
      {
        "id": "start",
        "title": "Opening",
        "content": "First scene text.",
        "type": "ending",
        "ending": { "id": "end-1", "title": "Opening", "kind": "Neutral Ending", "description": "" },
        "choices": [],
        "position": { "x": 120, "y": 92 },
        "background": "plain",
        "image": null
      }
    ]
  }
}
```

# Running tests cleanly
```
node --test tests/engine.test.mjs
# pass 6, fail 0
```
