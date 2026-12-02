// NEON VOID — tuning constants. One place for every number the game balances on,
// so difficulty, speed and scoring can be retuned without touching the logic.
export const CFG = {
  width: 960,
  height: 720,

  // Player ship
  playerSpeed: 460,
  playerRadius: 14,
  playerFireInterval: 0.16,
  playerMaxLives: 3,
  playerRespawnInvuln: 2.0,
  startBombs: 2,
  maxBombs: 4,

  // Bullets
  bulletSpeed: 720,
  bulletRadius: 4,
  enemyBulletSpeed: 260,
  enemyBulletRadius: 5,

  // Waves: wave n spawns (6 + 3n) enemies; spawn gap shrinks, enemy hp grows.
  waveBaseCount: 6,
  wavePerLevel: 3,
  spawnGapStart: 0.95,
  spawnGapMin: 0.34,
  spawnGapStep: 0.055,
  enemyHpBonusPerWave: 0.12,

  // Scoring
  scoreDrifter: 100,
  scoreWeaver: 150,
  scoreRusher: 200,
  scoreShooter: 250,
  scoreCruiser: 1200,
  comboStep: 8,          // every 8 chained kills raises the multiplier by 1
  comboWindow: 3.0,      // seconds a kill chain may go quiet before it resets
  maxMultiplier: 8,

  // Power-ups
  powerUpDropChance: 0.14,
  powerUpFallSpeed: 110,
  spreadDuration: 12,
  shieldDuration: 8,
  rapidDuration: 10,

  // Cruiser (mini-boss, every 5th wave)
  cruiserHp: 60,
  cruiserRadius: 46,
  cruiserScore: 1200,

  // Feel
  shakeOnHit: 7,
  shakeOnDeath: 16,
  shakeDecay: 26,
};
