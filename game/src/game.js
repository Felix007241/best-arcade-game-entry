// NEON VOID — the game itself: states, waves, collisions, scoring and the
// combo chain. render.js draws what this class decides; main.js just ticks it.
import { CFG } from './config.js';
import { Player, Bullet, Enemy, Particle, burst, rollPowerUp } from './entities.js';

export const STATES = { TITLE: 'title', PLAYING: 'playing', PAUSED: 'paused', OVER: 'over' };

export class Game {
  constructor(input, sfx) {
    this.input = input;
    this.sfx = sfx;
    this.state = STATES.TITLE;
    this.best = 0;
    try { this.best = Number(localStorage.getItem('neonvoid-best') || 0) || 0; } catch { this.best = 0; }
    this.reset();
    // Starfield: three parallax layers of drifting stars.
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      this.stars.push({ x: Math.random() * CFG.width, y: Math.random() * CFG.height, z: 0.3 + Math.random() * 0.7, s: 0.6 + Math.random() * 1.8 });
    }
    this.shake = 0;
    this.time = 0;
    this.flash = 0; // white flash timer after a bomb
  }

  reset() {
    this.player = new Player();
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.particles = [];
    this.powerUps = [];
    this.score = 0;
    this.lives = CFG.playerMaxLives;
    this.bombs = CFG.startBombs;
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.spawnLeft = 0;
    this.spawnTimer = 0;
    this.waveBanner = 0; // seconds left to show "WAVE n"
    this.kills = 0;
    this.shake = 0;
    this.flash = 0;
  }

  get multiplier() { return Math.min(CFG.maxMultiplier, 1 + Math.floor(this.combo / CFG.comboStep)); }

  startGame() {
    this.reset();
    this.state = STATES.PLAYING;
    this.beginWave(1);
    this.sfx.unlock();
  }

  beginWave(n) {
    this.wave = n;
    this.spawnLeft = CFG.waveBaseCount + CFG.wavePerLevel * n;
    this.spawnTimer = 0.6;
    this.waveBanner = 2.2;
    if (n % 5 === 0) {
      // A cruiser leads every fifth wave.
      this.enemies.push(new Enemy('cruiser', CFG.width / 2, -60, n));
      this.spawnLeft -= 2;
    }
  }

  spawnOne() {
    const wave = this.wave;
    const roll = Math.random();
    let kind = 'drifter';
    if (wave >= 2 && roll < 0.3) kind = 'weaver';
    else if (wave >= 3 && roll < 0.5) kind = 'rusher';
    else if (wave >= 4 && roll < 0.68) kind = 'shooter';
    else if (roll < 0.85) kind = 'drifter';
    else kind = 'weaver';
    const x = 40 + Math.random() * (CFG.width - 80);
    this.enemies.push(new Enemy(kind, x, -30, wave));
  }

  spawnGap() {
    return Math.max(CFG.spawnGapMin, CFG.spawnGapStart - (this.wave - 1) * CFG.spawnGapStep);
  }

  addScore(base) {
    const gained = base * this.multiplier;
    this.score += gained;
    return gained;
  }

  killEnemy(enemy) {
    this.kills++;
    this.combo++;
    this.comboTimer = CFG.comboWindow;
    this.addScore(enemy.score);
    burst(this.particles, enemy.x, enemy.y, enemy.kind === 'cruiser' ? '#ff5d8f' : '#ffcf4d', enemy.kind === 'cruiser' ? 60 : 18, enemy.kind === 'cruiser' ? 380 : 260);
    this.sfx.explode(enemy.kind === 'cruiser');
    this.shake = Math.max(this.shake, enemy.kind === 'cruiser' ? CFG.shakeOnDeath : CFG.shakeOnHit);
    const drop = rollPowerUp(enemy.x, enemy.y);
    if (drop) this.powerUps.push(drop);
  }

  damagePlayer() {
    const p = this.player;
    if (p.invuln > 0 || p.shieldTimer > 0) {
      if (p.shieldTimer > 0) {
        p.shieldTimer = 0;
        burst(this.particles, p.x, p.y, '#4dd7ff', 24, 300);
        this.sfx.hit();
        this.shake = Math.max(this.shake, CFG.shakeOnHit);
      }
      return;
    }
    this.lives--;
    this.combo = 0;
    burst(this.particles, p.x, p.y, '#4dd7ff', 42, 340);
    this.shake = CFG.shakeOnDeath;
    if (this.lives <= 0) {
      p.alive = false;
      this.sfx.playerDown();
      this.gameOver();
    } else {
      this.sfx.playerDown();
      p.invuln = CFG.playerRespawnInvuln;
      p.x = CFG.width / 2;
      p.y = CFG.height - 90;
      p.vx = 0; p.vy = 0;
    }
  }

  gameOver() {
    this.state = STATES.OVER;
    this.sfx.gameOver();
    if (this.score > this.best) {
      this.best = this.score;
      try { localStorage.setItem('neonvoid-best', String(this.best)); } catch { /* private mode */ }
    }
  }

  useBomb() {
    if (this.bombs <= 0 || this.state !== STATES.PLAYING) return;
    this.bombs--;
    this.flash = 0.35;
    this.sfx.bomb();
    this.shake = CFG.shakeOnDeath;
    for (const e of this.enemies) {
      e.hp -= 6;
      burst(this.particles, e.x, e.y, '#ffffff', 6, 200);
      if (e.hp <= 0 && !e.dead) { e.dead = true; this.killEnemy(e); }
    }
    this.enemyBullets = [];
  }

  applyPowerUp(kind) {
    const p = this.player;
    switch (kind) {
      case 'S': p.spread = 3; p.spreadTimer = CFG.spreadDuration; break;
      case 'R': p.rapidTimer = CFG.rapidDuration; break;
      case 'H': p.shieldTimer = CFG.shieldDuration; break;
      case 'B': this.bombs = Math.min(CFG.maxBombs, this.bombs + 1); break;
      case 'L': this.lives = Math.min(5, this.lives + 1); break;
    }
    this.sfx.powerUp();
  }

  firePlayer() {
    const p = this.player;
    const speed = CFG.bulletSpeed;
    const mk = (vx) => this.bullets.push(new Bullet(p.x, p.y - 18, vx, -speed, true));
    if (p.spread >= 3) { mk(-140); mk(0); mk(140); }
    else mk(0);
    this.sfx.shoot();
  }

  update(dt) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.shake = Math.max(0, this.shake - CFG.shakeDecay * dt);
    for (const s of this.stars) {
      s.y += (12 + s.z * 46) * dt;
      if (s.y > CFG.height) { s.y = -2; s.x = Math.random() * CFG.width; }
    }
    for (const pt of this.particles) pt.update(dt);
    this.particles = this.particles.filter((pt) => !pt.dead);

    if (this.state === STATES.TITLE) {
      if (this.input.pressed('Enter') || this.input.pressed('Space') || this.input.mouse.down) this.startGame();
      return;
    }
    if (this.state === STATES.OVER) {
      if (this.input.pressed('Enter') || this.input.pressed('KeyR') || this.input.mouse.down) this.startGame();
      return;
    }
    if (this.state === STATES.PAUSED) {
      if (this.input.pressed('KeyP') || this.input.pressed('Escape')) this.state = STATES.PLAYING;
      return;
    }

    // Playing.
    if (this.input.pressed('KeyP') || this.input.pressed('Escape')) { this.state = STATES.PAUSED; return; }
    if (this.input.pressed('KeyM')) this.sfx.toggleMute();
    if (this.input.pressed('KeyX') || this.input.pressed('ShiftLeft') || this.input.pressed('ShiftRight')) this.useBomb();

    this.sfx.musicTick(dt);
    this.waveBanner = Math.max(0, this.waveBanner - dt);
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) this.combo = 0;

    const p = this.player;
    if (p.alive) {
      p.update(dt, this.input);
      if (p.wantsToFire(this.input) && p.fireTimer <= 0) {
        this.firePlayer();
        p.fireTimer = p.fireInterval();
      }
    }

    // Spawning.
    if (this.spawnLeft > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnOne();
        this.spawnLeft--;
        this.spawnTimer = this.spawnGap();
      }
    } else if (this.enemies.length === 0 && this.state === STATES.PLAYING) {
      // Wave cleared: bonus, then the next wave.
      this.addScore(100 * this.wave);
      this.sfx.waveClear();
      this.beginWave(this.wave + 1);
    }

    // Enemies move and shooters fire.
    for (const e of this.enemies) {
      e.update(dt, p);
      if (e.kind === 'shooter' && e.y > 0 && e.y < 200) {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = 1.6 + Math.random() * 0.8;
          const dx = p.x - e.x, dy = p.y - e.y;
          const d = Math.hypot(dx, dy) || 1;
          this.enemyBullets.push(new Bullet(e.x, e.y + 14, (dx / d) * CFG.enemyBulletSpeed, (dy / d) * CFG.enemyBulletSpeed, false, CFG.enemyBulletRadius));
          this.sfx.enemyShoot();
        }
      }
      if (e.kind === 'cruiser' && e.y > 0) {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = 1.9;
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 + this.time;
            this.enemyBullets.push(new Bullet(e.x, e.y + 20, Math.cos(a) * 190, Math.sin(a) * 190 + 60, false, CFG.enemyBulletRadius));
          }
          this.sfx.enemyShoot();
        }
      }
    }

    for (const b of this.bullets) b.update(dt);
    for (const b of this.enemyBullets) b.update(dt);
    for (const pu of this.powerUps) pu.update(dt);

    this.collide();
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemyBullets = this.enemyBullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.powerUps = this.powerUps.filter((pu) => !pu.dead);
  }

  collide() {
    const p = this.player;
    // Player bullets vs enemies.
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = b.x - e.x, dy = b.y - e.y;
        const r = b.radius + e.radius;
        if (dx * dx + dy * dy < r * r) {
          b.dead = true;
          e.hp -= 1;
          burst(this.particles, b.x, b.y, '#ffe66d', 4, 160);
          this.sfx.hit();
          if (e.hp <= 0) { e.dead = true; this.killEnemy(e); }
          break;
        }
      }
    }
    // Enemy bullets vs player.
    if (p.alive && p.invuln <= 0) {
      for (const b of this.enemyBullets) {
        if (b.dead) continue;
        const dx = b.x - p.x, dy = b.y - p.y;
        const r = b.radius + p.radius * 0.8;
        if (dx * dx + dy * dy < r * r) { b.dead = true; this.damagePlayer(); break; }
      }
    }
    // Enemies vs player (ramming).
    if (p.alive && p.invuln <= 0) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = e.x - p.x, dy = e.y - p.y;
        const r = e.radius + p.radius * 0.8;
        if (dx * dx + dy * dy < r * r) {
          e.dead = true;
          this.killEnemy(e);
          this.damagePlayer();
          break;
        }
      }
    }
    // Power-ups vs player.
    if (p.alive) {
      for (const pu of this.powerUps) {
        if (pu.dead) continue;
        const dx = pu.x - p.x, dy = pu.y - p.y;
        const r = pu.radius + p.radius;
        if (dx * dx + dy * dy < r * r) { pu.dead = true; this.applyPowerUp(pu.kind); }
      }
    }
  }
}
