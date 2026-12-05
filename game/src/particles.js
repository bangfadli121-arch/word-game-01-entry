// particles.js — sharp Canvas particle system (devicePixelRatio-aware):
// gold embers, fire bursts on valid words, and a screen-shake helper.
// No images: every particle is drawn in code.
const canvas = document.getElementById('fx');
const ctx = canvas.getContext('2d');
let particles = [];
let dpr = 1;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
}
resize();
window.addEventListener('resize', resize);

const GOLD = ['#ffd76a', '#f5a524', '#ffcf3f', '#fff1b8', '#ff9d2e'];
const FIRE = ['#ff7847', '#ff5a2a', '#ffb347', '#ffd76a', '#ff3d00'];
const PRISM = ['#ff5a8a', '#ffb347', '#7ee787', '#38bdf8', '#c084fc'];

function spawn(x, y, colors, n, speed, size, gravity, life) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - speed * 0.35,
      r: size * (0.6 + Math.random() * 0.9),
      color: colors[Math.floor(Math.random() * colors.length)],
      life: life * (0.6 + Math.random() * 0.7),
      age: 0,
      gravity,
      spin: (Math.random() - 0.5) * 0.2,
      rot: Math.random() * Math.PI,
      shape: Math.random() < 0.3 ? 'rect' : 'circle',
    });
  }
}

// Fire + gold explosion at the word tray when a word is cast.
export function burstWord(x, y, bigCombo) {
  spawn(x, y, FIRE, bigCombo ? 46 : 26, bigCombo ? 340 : 220, 3.2, 320, 0.9);
  spawn(x, y, GOLD, bigCombo ? 34 : 18, bigCombo ? 260 : 160, 2.6, 240, 1.1);
  if (bigCombo) spawn(x, y, PRISM, 18, 300, 2.4, 200, 1.2);
}

// Gentle golden ember drift for the relic draft / round clear.
export function burstGold(x, y, n = 40) {
  spawn(x, y, GOLD, n, 140, 2.8, -60, 1.6);
}

// Small sparkle where a tile is picked.
export function sparkle(x, y) {
  spawn(x, y, GOLD, 6, 90, 1.8, 120, 0.5);
}

// Live particle count (test hook — proves bursts actually fire on cast).
export function particleCount() { return particles.length; }

export function update(dt, now) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles = particles.filter((p) => p.age < p.life);
  for (const p of particles) {
    p.age += dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.spin;
    const t = 1 - p.age / p.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, t);
    ctx.translate(p.x * dpr, p.y * dpr);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === 'rect') {
      ctx.fillRect(-p.r * dpr, -p.r * dpr * 0.6, p.r * 2 * dpr, p.r * 1.2 * dpr);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.r * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (now !== undefined) update._last = now;
  requestAnimationFrame((ts) => update(Math.min(0.033, (ts - update._last) / 1000 || 0.016), ts));
}
update._last = performance.now();
requestAnimationFrame((ts) => update(0.016, ts));

// Subtle screen shake for big combos — applied to #app, removed after.
export function shakeApp(intensity = 1) {
  const app = document.getElementById('app');
  if (!app) return;
  app.classList.remove('shake');
  void app.offsetWidth; // restart the animation
  app.style.setProperty('--shake-amp', `${4 * intensity}px`);
  app.classList.add('shake');
}
