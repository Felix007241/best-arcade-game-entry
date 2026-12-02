// NEON VOID — keyboard + mouse input. One object owns every listener so the
// game logic never touches the DOM directly; it just asks what is held down.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: CFG_WIDTH_HALF, y: 0, down: false, inside: false };
    this._pressed = new Set(); // keys pressed since the last frame was consumed
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.keys.add(e.code);
        this._pressed.add(e.code);
      }
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onBlur = () => { this.keys.clear(); this.mouse.down = false; };
    this._onMouseMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.inside = true;
    };
    this._onMouseDown = (e) => { this._onMouseMove(e); this.mouse.down = true; };
    this._onMouseUp = () => { this.mouse.down = false; };
    this._onContext = (e) => e.preventDefault();
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    this.canvas.addEventListener('contextmenu', this._onContext);
  }

  held(code) { return this.keys.has(code); }
  anyHeld(codes) { return codes.some((c) => this.keys.has(c)); }

  // True once per physical press; the game calls it every frame for menu keys.
  pressed(code) { return this._pressed.has(code); }
  endFrame() { this._pressed.clear(); }
}

// Logical canvas width/height, imported by Input for the mouse default position.
import { CFG } from './config.js';
const CFG_WIDTH_HALF = CFG.width / 2;
