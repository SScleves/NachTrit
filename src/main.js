// The game's entry and hub (PLAN.md phase 2). index.html loads this module; it holds no code. It imports and re-exports the
// game's modules in the order their code ran when the game was one script in index.html. That order is the run order: the
// random draws, the scene objects and their ids are made in it, which keeps a seeded ride the same. A module imports what an
// earlier module defines from that module, and what a later module defines from here, and it also imports the module before
// it, so the modules with top-level await (engine, render, loop) still run in turn. A new module goes in at the point where
// its code should run. The pure rules (tasks, reading, lamp, forks, voice) are shared with the unit tests in qa/test.
// HANDOVER.md section 10 has the map and the rules.
export * from './engine.js?v=45';
export * from './render-nodes.js?v=45';
export * from './render.js?v=45';
export * from './sky.js?v=45';
export * from './materials.js?v=45';
export * from './road.js?v=45';
export * from './props.js?v=45';
export * from './kit.js?v=45';
export * from './furniture.js?v=45';
export * from './houses.js?v=45';
export * from './backdrop.js?v=45';
export * from './scenery.js?v=45';
export * from './models.js?v=45';
export * from './rider.js?v=45';
export * from './signs.js?v=45';
export * from './cast.js?v=45';
export * from './zombies.js?v=45';
export * from './state.js?v=45';
export * from './plan.js?v=45';
export * from './words.js?v=45';
export * from './dawn.js?v=45';
export * from './hud.js?v=45';
export * from './audio.js?v=45';
export * from './speech.js?v=45';
export * from './input.js?v=45';
export * from './writeui.js?v=45';
export * from './intro.js?v=45';
export * from './cine.js?v=45';
export * from './map.js?v=45';
export * from './flow.js?v=45';
export * from './wallet.js?v=45';
export * from './book.js?v=45';
export * from './debug.js?v=45';
export * from './loop.js?v=45';
