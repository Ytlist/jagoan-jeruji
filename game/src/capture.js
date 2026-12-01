// JAGOAN JERUJI — capture.js
// Staging screenshot deterministik ala starter shots.js: tiap shot memainkan
// aturan asli maju dari world baru dengan autopilot sederhana, seed tetap
// memberi frame yang sama. ?shot=start|play|risk|end&seed=1
//   start — layar title, 5 detik animasi latar.
//   play  — autopilot hati-hati, mulai Wave 7, 14 detik (cover tersibuk).
//   risk  — Wave 10, 1 nyawa, kombo x5, rebut telur berlian, 6 detik.
//   end   — autopilot ceroboh (tak pernah lompat) sampai game over.
import { FIELD, STEP, WAVE_LEN } from './config.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 16;
const RISK_SECONDS = 4;
const END_LIMIT_SECONDS = 300;

// Autopilot: kejar telur yang TERKEJAR (waktu lari < waktu jatuh ke
// ketinggian tangkap), lompat saat rubah mendekat. Rubah mendekat bila
// arah larinya menuju Jago: fox.dir === -sign(dx).
function autopilot(game, careful) {
  const r = game.rooster;
  let egg = null;
  let bestCost = Infinity;
  for (const e of game.eggs) {
    if (e.state !== 'falling') continue;
    const timeToCatchHeight = Math.max(0, (r.y - e.y) / e.vy);
    const timeToRun = Math.abs(e.centreX - r.centreX) / 430;
    if (timeToRun > timeToCatchHeight + 0.35) continue;
    const cost = timeToCatchHeight + timeToRun * 0.5;
    if (cost < bestCost) {
      bestCost = cost;
      egg = e;
    }
  }
  const target = egg === null ? FIELD.width / 2 : egg.centreX;
  const centre = r.centreX;
  let move = 0;
  const dead = careful ? 10 : 40;
  if (target > centre + dead) move = 1;
  else if (target < centre - dead) move = -1;

  // Arah lompat dikunci selama di udara: Jago melompat lurus melewati rubah
  // dan mendarat di seberangnya, bukan berbelok di udara ke atas rubah.
  if (!r.onGround) {
    move = game._airMove ?? move;
  } else {
    game._airMove = move;
  }

  let jump = false;
  if (careful) {
    for (const fox of game.foxes) {
      const dx = fox.centreX - centre;
      // Mendekat: rubah di kanan (dx>0) bergerak kiri (dir -1), atau sebaliknya.
      const approaching = fox.dir === -Math.sign(dx) || Math.abs(dx) < 40;
      if (r.onGround && approaching && Math.abs(dx) < 170) {
        jump = true;
      }
      // Rubah sudah di depan hidung: menghindar + lompat.
      if (r.onGround && Math.abs(dx) < 55) {
        move = dx > 0 ? -1 : 1;
        jump = true;
      }
    }
  }
  return { move, jump };
}

function startStaged(game, seed) {
  game.reset(seed);
  game.state = 'play';
}

export function stageShot(name, game) {
  const seed = 1;
  if (name === 'play') {
    startStaged(game, seed);
    game.setWave(7);
    game.spawnFox('walker', -1);
    game.spawnFox('walker', 1);
    for (let t = 0; t < PLAY_SECONDS; t += STEP) {
      if (game.state !== 'play') break;
      game.step(STEP, autopilot(game, true));
    }
    return { screen: game.state === 'over' ? 'over' : 'play' };
  }
  if (name === 'risk') {
    startStaged(game, seed);
    game.setWave(10);
    game.forceLives(1);
    game.forceCombo(12);
    // Rubah TIDAK di-spawn di muka: spawner alami memasukkan mereka satu
    // per satu dari tepi, jadi Jago tidak dikeroyok tiga arah di detik 0.
    // Telur berlian tepat di atas Jago: langsung dikejar dan ditangkap.
    const diamond = game.spawnEgg('diamond');
    diamond.x = game.rooster.centreX - 15;
    diamond.y = 120;
    for (let t = 0; t < RISK_SECONDS; t += STEP) {
      if (game.state !== 'play') break;
      game.step(STEP, autopilot(game, true));
    }
    // Satu telur berlian lagi, masih di udara saat frame diambil.
    if (game.state === 'play') {
      const late = game.spawnEgg('diamond');
      late.x = Math.max(60, Math.min(FIELD.width - 90, game.rooster.centreX + 220));
      late.y = 90;
    }
    return { screen: game.state === 'over' ? 'over' : 'play' };
  }
  if (name === 'end') {
    startStaged(game, seed);
    for (let t = 0; t < END_LIMIT_SECONDS; t += STEP) {
      if (game.state !== 'play') break;
      game.step(STEP, autopilot(game, false));
    }
    return { screen: game.state === 'over' ? 'over' : 'play' };
  }
  // start (dan nama lain): title.
  game.reset(seed);
  game.state = 'title';
  for (let t = 0; t < START_SECONDS; t += STEP) game.ambientStep(STEP);
  return { screen: 'title' };
}
