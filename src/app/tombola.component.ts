import {
  AfterViewInit, ChangeDetectionStrategy, Component, ElementRef,
  NgZone, OnDestroy, ViewChild, computed, inject, signal,
} from '@angular/core';

interface Ball { x: number; y: number; vx: number; vy: number; r: number; n: number; c: string }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; c: string; s: number; rot: number }

const COLORS = ['#FF5C8A', '#FFC83D', '#3DDBB0', '#6C7BFF', '#FF8A3D', '#B66CFF'];
const SIZE = 460;          // tamaño lógico del canvas
const C = SIZE / 2;        // centro
const R = 205;             // radio del bombo
const MAX_VISIBLE = 34;    // bolas dibujadas dentro del bombo

/**
 * Tómbola animada. Componente standalone, sin dependencias.
 * Uso: <app-tombola />  (importarlo en el componente raíz o en las rutas)
 *
 * Tipografía recomendada (index.html):
 * <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&display=swap" rel="stylesheet">
 */
@Component({
  selector: 'app-tombola',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="wrap">
      <section class="stage" aria-label="Tómbola">
        <canvas #cv [class.shake]="busy()"></canvas>
        <div class="chute" aria-hidden="true"></div>
        <button class="spin" (click)="onMain()" [disabled]="busy()">
          {{ busy() ? 'Girando…' : remaining().length ? 'Girar la tómbola' : 'Reiniciar' }}
        </button>
        <p class="left">{{ remaining().length }} de {{ total() }} bolas en el bombo</p>
      </section>

      <aside class="panel">
        <h1>Tómbola</h1>

        <div class="result" aria-live="polite">
          @for (n of currentArr(); track n) {
            <div class="big" [style.--c]="colorOf(n)">{{ n }}</div>
          } @empty {
            <div class="big ghost">?</div>
          }
          <p>{{ current() === null ? 'Aún no ha salido ningún número' : 'Número ganador' }}</p>
        </div>

        <div class="range">
          <label>Desde
            <input type="number" [value]="min()" (change)="setRange($event, 'min')" [disabled]="busy()" />
          </label>
          <label>Hasta
            <input type="number" [value]="max()" (change)="setRange($event, 'max')" [disabled]="busy()" />
          </label>
        </div>

        <h2>Números sacados</h2>
        <ol class="history">
          @for (n of drawn(); track n) {
            <li [style.--c]="colorOf(n)">{{ n }}</li>
          } @empty {
            <li class="none">Gira la tómbola para empezar</li>
          }
        </ol>

        <button class="ghost-btn" (click)="reset()" [disabled]="busy() || !drawn().length">Reiniciar sorteo</button>
      </aside>
    </main>
  `,
  styles: [`
    :host {
      display: block; min-height: 100vh; color: #F3F1FF;
      font-family: 'Bricolage Grotesque', 'Segoe UI', system-ui, sans-serif;
      background:
        radial-gradient(900px 500px at 15% 0%, #2B2370 0%, transparent 60%),
        radial-gradient(700px 500px at 100% 100%, #4A1D5E 0%, transparent 55%),
        #14112B;
    }
    .wrap { max-width: 1080px; margin: 0 auto; padding: 32px 20px 48px; display: grid; gap: 32px; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); align-items: start; }
    .stage { display: flex; flex-direction: column; align-items: center; gap: 16px; position: relative; }
    canvas { width: min(100%, 460px); aspect-ratio: 1; display: block; }
    canvas.shake { animation: shake .18s infinite alternate ease-in-out; }
    @keyframes shake { from { transform: translate(-2px, 1px) rotate(-.6deg); } to { transform: translate(2px, -1px) rotate(.6deg); } }

    .spin {
      font: inherit; font-weight: 800; font-size: 1.25rem; letter-spacing: .01em;
      padding: 16px 40px; border: 0; border-radius: 999px; cursor: pointer; color: #1A1236;
      background: linear-gradient(135deg, #FFC83D, #FF5C8A);
      box-shadow: 0 10px 0 #9B2A55, 0 18px 30px rgba(255, 92, 138, .35);
      transition: transform .12s, box-shadow .12s;
    }
    .spin:hover:not(:disabled) { transform: translateY(-2px); }
    .spin:active:not(:disabled) { transform: translateY(6px); box-shadow: 0 4px 0 #9B2A55, 0 8px 16px rgba(255, 92, 138, .3); }
    .spin:disabled { opacity: .7; cursor: progress; }
    .left { margin: 0; color: #B7B0E8; font-size: .95rem; }

    .panel { background: rgba(255, 255, 255, .06); border: 1px solid rgba(255, 255, 255, .12); border-radius: 28px; padding: 28px; backdrop-filter: blur(14px); }
    h1 { margin: 0 0 12px; font-size: 2.4rem; font-weight: 800; letter-spacing: -.02em; }
    h2 { margin: 28px 0 12px; font-size: 1rem; font-weight: 700; color: #B7B0E8; }

    .result { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 0 4px; }
    .result p { margin: 0; color: #B7B0E8; }
    .big {
      width: 150px; height: 150px; border-radius: 50%; display: grid; place-items: center;
      font-size: 4.2rem; font-weight: 800; color: #1A1236;
      background: radial-gradient(circle at 30% 25%, rgba(255,255,255,.85) 0 12%, transparent 40%), var(--c);
      box-shadow: inset -10px -14px 24px rgba(0,0,0,.25), 0 16px 40px color-mix(in srgb, var(--c) 55%, transparent);
      animation: pop .9s cubic-bezier(.2, 1.6, .4, 1) both;
    }
    .big.ghost { background: rgba(255,255,255,.08); color: #6E67A8; box-shadow: none; animation: none; }
    @keyframes pop {
      0% { transform: translateY(-120px) scale(.2) rotate(-200deg); opacity: 0; }
      60% { transform: translateY(0) scale(1.18) rotate(12deg); opacity: 1; }
      100% { transform: none; }
    }

    .range { display: flex; gap: 12px; margin-top: 20px; }
    .range label { flex: 1; display: flex; flex-direction: column; gap: 6px; font-size: .9rem; color: #B7B0E8; }
    input { font: inherit; font-weight: 700; padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,.18); background: rgba(0,0,0,.25); color: #fff; width: 100%; box-sizing: border-box; }
    input:disabled { opacity: .5; }

    .history { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; max-height: 190px; overflow: auto; }
    .history li {
      min-width: 44px; height: 44px; padding: 0 6px; border-radius: 999px; display: grid; place-items: center;
      font-weight: 800; color: #1A1236; background: var(--c); box-sizing: border-box;
    }
    .history li.none { background: none; color: #6E67A8; font-weight: 500; padding: 0; }

    .ghost-btn { margin-top: 20px; font: inherit; font-weight: 700; padding: 10px 18px; border-radius: 12px; cursor: pointer; color: #F3F1FF; background: transparent; border: 1px solid rgba(255,255,255,.25); }
    .ghost-btn:hover:not(:disabled) { background: rgba(255,255,255,.1); }
    .ghost-btn:disabled { opacity: .4; cursor: default; }

    button:focus-visible, input:focus-visible { outline: 3px solid #3DDBB0; outline-offset: 3px; }

    @media (max-width: 820px) { .wrap { grid-template-columns: 1fr; } }
    @media (prefers-reduced-motion: reduce) { canvas.shake, .big { animation: none; } }
  `],
})
export class TombolaComponent implements AfterViewInit, OnDestroy {
  @ViewChild('cv', { static: true }) cv!: ElementRef<HTMLCanvasElement>;
  private zone = inject(NgZone);

  min = signal(1);
  max = signal(75);
  remaining = signal<number[]>([]);
  drawn = signal<number[]>([]);
  current = signal<number | null>(null);
  busy = signal(false);
  total = computed(() => Math.max(0, this.max() - this.min() + 1));
  currentArr = computed(() => (this.current() === null ? [] : [this.current()!]));

  // estado de la animación (fuera de señales para no disparar detección de cambios)
  private balls: Ball[] = [];
  private sparks: Spark[] = [];
  private spinning = false;
  private angle = 0;
  private speed = 0.01;
  private raf = 0;
  private ctx!: CanvasRenderingContext2D;

  constructor() { this.reset(); }

  ngAfterViewInit() {
    const canvas = this.cv.nativeElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.scale(dpr, dpr);
    this.rebuildBalls();
    this.zone.runOutsideAngular(() => {
      const loop = () => { this.step(); this.draw(); this.raf = requestAnimationFrame(loop); };
      loop();
    });
  }

  ngOnDestroy() { cancelAnimationFrame(this.raf); }

  colorOf(n: number) { return COLORS[Math.abs(n) % COLORS.length]; }

  setRange(e: Event, which: 'min' | 'max') {
    const v = Math.floor(Number((e.target as HTMLInputElement).value));
    if (!Number.isFinite(v)) return;
    (which === 'min' ? this.min : this.max).set(v);
    if (this.min() > this.max()) (which === 'min' ? this.max : this.min).set(v);
    this.reset();
  }

  reset() {
    const list: number[] = [];
    for (let n = this.min(); n <= this.max(); n++) list.push(n);
    this.remaining.set(list);
    this.drawn.set([]);
    this.current.set(null);
    if (this.ctx) this.rebuildBalls();
  }

  onMain() {
    if (!this.remaining().length) return this.reset();
    this.spin();
  }

  private spin() {
    this.busy.set(true);
    this.spinning = true;
    setTimeout(() => {
      const pool = this.remaining();
      const winner = pool[Math.floor(Math.random() * pool.length)];
      this.remaining.set(pool.filter(n => n !== winner));
      this.drawn.update(d => [winner, ...d]);
      this.current.set(winner);
      this.spinning = false;
      if (this.balls.length) this.balls.splice(Math.floor(Math.random() * this.balls.length), 1);
      if (this.balls.length > this.remaining().length) this.balls.length = this.remaining().length;
      this.confetti(this.colorOf(winner));
      this.busy.set(false);
    }, 2400);
  }

  private rebuildBalls() {
    const count = Math.min(this.remaining().length, MAX_VISIBLE);
    const pool = this.remaining();
    this.balls = Array.from({ length: count }, (_, i) => {
      const a = Math.random() * Math.PI * 2, d = Math.random() * (R - 50);
      return {
        x: C + Math.cos(a) * d, y: C + Math.sin(a) * d, vx: 0, vy: 0, r: 22,
        n: pool[Math.floor(Math.random() * pool.length)], c: COLORS[i % COLORS.length],
      };
    });
  }

  private confetti(color: string) {
    for (let i = 0; i < 90; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8, v = 5 + Math.random() * 9;
      this.sparks.push({
        x: C, y: C - R + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1,
        c: Math.random() < 0.4 ? color : COLORS[Math.floor(Math.random() * COLORS.length)],
        s: 4 + Math.random() * 6, rot: Math.random() * 6,
      });
    }
  }

  // ---------- física ----------
  private step() {
    const turb = this.spinning ? 1 : 0;
    this.speed += ((this.spinning ? 0.16 : 0.008) - this.speed) * 0.05;
    this.angle += this.speed;

    for (const b of this.balls) {
      b.vy += 0.32;
      if (turb) {
        const dx = b.x - C, dy = b.y - C, d = Math.hypot(dx, dy) || 1;
        b.vx += (-dy / d) * 0.7 + (Math.random() - 0.5) * 1.2;   // remolino
        b.vy += (dx / d) * 0.7 - Math.random() * 1.1;            // empuje hacia arriba
      }
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 15) { b.vx *= 15 / sp; b.vy *= 15 / sp; }
      b.x += b.vx; b.y += b.vy;

      const dx = b.x - C, dy = b.y - C, d = Math.hypot(dx, dy);
      if (d + b.r > R) {
        const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
        b.x = C + nx * (R - b.r); b.y = C + ny * (R - b.r);
        if (vn > 0) { b.vx -= 1.75 * vn * nx; b.vy -= 1.75 * vn * ny; }
      }
    }
    for (let i = 0; i < this.balls.length; i++) {
      for (let j = i + 1; j < this.balls.length; j++) {
        const a = this.balls[i], b = this.balls[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, min = a.r + b.r;
        if (d < min) {
          const nx = dx / d, ny = dy / d, push = (min - d) / 2;
          a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rv < 0) { const j2 = -rv * 0.9; a.vx -= j2 * nx; a.vy -= j2 * ny; b.vx += j2 * nx; b.vy += j2 * ny; }
        }
      }
    }
    for (const s of this.sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.28; s.vx *= 0.99; s.life -= 0.012; s.rot += 0.2; }
    this.sparks = this.sparks.filter(s => s.life > 0);
  }

  // ---------- dibujo ----------
  private draw() {
    const g = this.ctx;
    g.clearRect(0, 0, SIZE, SIZE);

    // fondo del bombo
    const bg = g.createRadialGradient(C - 50, C - 60, 20, C, C, R);
    bg.addColorStop(0, 'rgba(255,255,255,.16)');
    bg.addColorStop(1, 'rgba(120,110,255,.10)');
    g.fillStyle = bg;
    g.beginPath(); g.arc(C, C, R, 0, Math.PI * 2); g.fill();

    // aspas giratorias
    g.save(); g.translate(C, C); g.rotate(this.angle);
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      g.rotate((Math.PI * 2) / 3);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(R - 14, 0); g.stroke();
    }
    g.restore();

    // bolas
    for (const b of this.balls) this.drawBall(b);

    // reflejo y aro
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.arc(C, C, R - 14, Math.PI * 1.08, Math.PI * 1.4); g.stroke();
    const rim = g.createLinearGradient(0, 0, SIZE, SIZE);
    rim.addColorStop(0, '#FFC83D'); rim.addColorStop(0.5, '#FF5C8A'); rim.addColorStop(1, '#6C7BFF');
    g.strokeStyle = rim; g.lineWidth = 10;
    g.beginPath(); g.arc(C, C, R + 5, 0, Math.PI * 2); g.stroke();

    // confeti
    for (const s of this.sparks) {
      g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.globalAlpha = Math.min(1, s.life * 1.5);
      g.fillStyle = s.c; g.fillRect(-s.s / 2, -s.s / 4, s.s, s.s / 2); g.restore();
    }
  }

  private drawBall(b: Ball) {
    const g = this.ctx;
    g.fillStyle = b.c;
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
    const sh = g.createRadialGradient(b.x - b.r * 0.4, b.y - b.r * 0.45, 1, b.x, b.y, b.r);
    sh.addColorStop(0, 'rgba(255,255,255,.75)'); sh.addColorStop(0.35, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = sh;
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.92)';
    g.beginPath(); g.arc(b.x, b.y, b.r * 0.58, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1A1236'; g.font = `800 ${b.r * 0.62}px 'Bricolage Grotesque', system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(b.n), b.x, b.y + 1);
  }
}
