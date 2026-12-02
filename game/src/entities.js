// NEON VOID — every moving thing in the game: the player ship, bullets,
// five enemy kinds, particles and power-ups. Each one knows how to move,
// and render.js knows how to draw it.
import { CFG } from './config.js';

export class Player {
  constructor() { this.reset(); }
  reset() {
    this.x = CFG.width / 2;
    this.y = CFG.height - 90;
    this.vx = 0;
    this.vy = 0;
    this.fireTimer = 0;
    this.spread = 1;          // 1 = single shot, 3 = triple
    this.spreadTimer = 0;
    this.rapidTimer = 0;
    this.shieldTimer = 0;
    this.invuln = 0;
    this.alive = true;
  }
  get radius() { return CFG.playerRadius; }

  update(dt, input) {
    const accel = 2600;
    const max = CFG.playerSpeed;
    let ax = 0, ay = 0;
    if (input.anyHeld(['ArrowLeft', 'KeyA'])) ax -= 1;
    if (input.anyHeld(['ArrowRight', 'KeyD'])) ax += 1;
    if (input.anyHeld(['ArrowUp', 'KeyW'])) ay -= 1;
    if (input.anyHeld(['ArrowDown', 'KeyS'])) ay += 1;
    // Mouse steers too: the ship chases the pointer when the mouse is down.
    if (input.mouse.down && input.mouse.inside) {
      const dx = input.mouse.x - this.x;
      const dy = input.mouse.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) { ax = dx / d; ay = dy / d; }
    }
    const len = Math.hypot(ax, ay) || 1;
    this.vx += (ax / len) * accel * dt;
    this.vy += (ay / len) * accel * dt;
    // Drag keeps the ship from sliding forever.
    this.vx *= Math.pow(0.0001, dt);
    this.vy *= Math.pow(0.0001, dt);
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > max) { this.vx = (this.vx / sp) * max; this.vy = (this.vy / sp) * max; }
    this.x = Math.min(CFG.width - 20, Math.max(20, this.x + this.vx * dt));
    this.y = Math.min(CFG.height - 20, Math.max(CFG.height * 0.35, this.y + this.vy * dt));
    this.fireTimer -= dt;
    this.spreadTimer = Math.max(0, this.spreadTimer - dt);
    this.rapidTimer = Math.max(0, this.rapidTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    if (this.spreadTimer === 0) this.spread = 1;
  }

  wantsToFire(input) {
    return input.anyHeld(['Space', 'KeyZ', 'KeyJ']) || input.mouse.down;
  }
  fireInterval() { return this.rapidTimer > 0 ? CFG.playerFireInterval * 0.55 : CFG.playerFireInterval; }
}

export class Bullet {
  constructor(x, y, vx, vy, friendly, radius = CFG.bulletRadius) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.friendly = friendly; this.radius = radius; this.dead = false;
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y < -20 || this.y > CFG.height + 20 || this.x < -20 || this.x > CFG.width + 20) this.dead = true;
  }
}

// Enemy kinds, each with its own movement pattern and look.
// drifter: slow sine drift. weaver: fast zig-zag. rusher: pauses, then dives
// at the player. shooter: holds distance and fires aimed shots.
// cruiser: the wave-5 mini-boss, big, slow, radial bullet rings.
export class Enemy {
  constructor(kind, x, y, wave) {
    this.kind = kind;
    this.x = x; this.y = y;
    this.t = Math.random() * Math.PI * 2;
    this.hpBonus = 1 + (wave - 1) * CFG.enemyHpBonusPerWave;
    this.fireTimer = 1.2 + Math.random();
    this.dead = false;
    this.score = 0;
    switch (kind) {
      case 'drifter': this.hp = 1; this.radius = 16; this.speed = 70; this.score = CFG.scoreDrifter; break;
      case 'weaver': this.hp = 2; this.radius = 15; this.speed = 150; this.score = CFG.scoreWeaver; break;
      case 'rusher': this.hp = 2; this.radius = 14; this.speed = 90; this.score = CFG.scoreRusher; break;
      case 'shooter': this.hp = 3; this.radius = 17; this.speed = 60; this.score = CFG.scoreShooter; break;
      case 'cruiser': this.hp = CFG.cruiserHp; this.radius = CFG.cruiserRadius; this.speed = 34; this.score = CFG.scoreCruiser; break;
      default: this.hp = 1; this.radius = 15; this.speed = 80; this.score = 100;
    }
    this.hp = Math.max(1, Math.round(this.hp * this.hpBonus));
    this.maxHp = this.hp;
  }

  update(dt, player) {
    this.t += dt;
    switch (this.kind) {
      case 'drifter':
        this.y += this.speed * dt;
        this.x += Math.sin(this.t * 2.2) * 55 * dt;
        break;
      case 'weaver':
        this.y += this.speed * dt;
        this.x += Math.sin(this.t * 5) * 190 * dt;
        break;
      case 'rusher': {
        // Drift down slowly, then lock on and dive at the player.
        if (this.t < 1.4) { this.y += this.speed * dt; }
        else {
          const dx = player.x - this.x, dy = player.y - this.y;
          const d = Math.hypot(dx, dy) || 1;
          this.x += (dx / d) * 330 * dt;
          this.y += (dy / d) * 330 * dt;
        }
        break;
      }
      case 'shooter':
        this.y += this.speed * dt;
        if (this.y > 150) this.y = 150 + Math.sin(this.t * 1.4) * 40;
        break;
      case 'cruiser':
        this.y += this.speed * dt;
        // Hover below the HUD so the hull never covers the score readout.
        if (this.y > 140) this.y = 140;
        this.x += Math.sin(this.t * 0.8) * 60 * dt;
        break;
    }
    if (this.y > CFG.height + 60) this.dead = true;
  }
}

export class Particle {
  constructor(x, y, vx, vy, life, color, size) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life; this.color = color; this.size = size;
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= Math.pow(0.05, dt);
    this.vy *= Math.pow(0.05, dt);
    this.life -= dt;
  }
  get dead() { return this.life <= 0; }
}

export function burst(particles, x, y, color, count, speed = 260) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    particles.push(new Particle(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.4 + Math.random() * 0.5, color, 1.5 + Math.random() * 2.5));
  }
}

// Power-up kinds: S spread shot, R rapid fire, H shield, B +1 bomb, L +1 life.
export class PowerUp {
  constructor(x, y, kind) {
    this.x = x; this.y = y; this.kind = kind;
    this.t = 0;
    this.radius = 13;
    this.dead = false;
  }
  update(dt) {
    this.t += dt;
    this.y += CFG.powerUpFallSpeed * dt;
    this.x += Math.sin(this.t * 3) * 30 * dt;
    if (this.y > CFG.height + 20) this.dead = true;
  }
}

export function rollPowerUp(x, y) {
  if (Math.random() > CFG.powerUpDropChance) return null;
  const roll = Math.random();
  const kind = roll < 0.3 ? 'S' : roll < 0.55 ? 'R' : roll < 0.78 ? 'H' : roll < 0.93 ? 'B' : 'L';
  return new PowerUp(x, y, kind);
}
