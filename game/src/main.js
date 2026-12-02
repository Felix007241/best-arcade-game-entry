// NEON VOID — bootstrap: canvas setup, the frame loop, and the resize fit.
// The game logic lives in game.js; this file only owns time and the page.
import { CFG } from './config.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { Game } from './game.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
canvas.width = CFG.width;
canvas.height = CFG.height;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CFG.width, window.innerHeight / CFG.height);
  canvas.style.width = `${Math.floor(CFG.width * scale)}px`;
  canvas.style.height = `${Math.floor(CFG.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = new Input(canvas);
input.attach();
const sfx = new SoundFX();
const game = new Game(input, sfx);
const renderer = new Renderer(canvas);

// First gesture unlocks audio (browsers block sound until then).
const unlock = () => sfx.unlock();
window.addEventListener('keydown', unlock);
canvas.addEventListener('mousedown', unlock);

// Test hooks: the playtest harness drives the game through these.
window.__game = game;
window.__neonvoid = { game, input, sfx, version: '1.0.0' };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  renderer.draw(game);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
