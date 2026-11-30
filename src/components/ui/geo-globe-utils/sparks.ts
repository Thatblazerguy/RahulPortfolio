import { clamp, mixRgb, rgba, TAU, type RGB } from "./math";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  from: RGB;
  to: RGB;
  size: number;
}

export interface SparkBurst {
  /** Mean direction, radians (screen space, y down). */
  angle?: number;
  /** Spread around the direction, radians. */
  spread?: number;
  /** px/s range. */
  speed?: [number, number];
  /** Seconds range. */
  life?: [number, number];
}

const MAX_SPARKS = 600;

/** A small pool of sparks: they fly out, slow down, fall a little and fade from the first colour to the second. */
export class Sparks {
  private pool: Spark[] = [];

  get active() {
    return this.pool.length > 0;
  }

  add(x: number, y: number, count: number, colors: readonly RGB[], burst: SparkBurst = {}) {
    const { angle = -Math.PI / 2, spread = TAU, speed = [60, 200], life = [0.4, 0.9] } = burst;
    const from = colors[0] ?? [255, 255, 255];
    const to = colors[1] ?? from;
    for (let i = 0; i < count && this.pool.length < MAX_SPARKS; i++) {
      const direction = angle + (Math.random() - 0.5) * spread;
      const velocity = speed[0] + Math.random() * (speed[1] - speed[0]);
      this.pool.push({
        x,
        y,
        vx: Math.cos(direction) * velocity,
        vy: Math.sin(direction) * velocity,
        age: 0,
        life: life[0] + Math.random() * (life[1] - life[0]),
        from,
        to,
        size: 1 + Math.random() * 1.2,
      });
    }
  }

  step(context: CanvasRenderingContext2D, delta: number) {
    let write = 0;
    const drag = Math.exp(-3.2 * delta);
    for (const spark of this.pool) {
      spark.age += delta;
      if (spark.age >= spark.life) continue;
      spark.vx *= drag;
      spark.vy = spark.vy * drag + 90 * delta;
      spark.x += spark.vx * delta;
      spark.y += spark.vy * delta;
      const t = clamp(spark.age / spark.life, 0, 1);
      context.fillStyle = rgba(mixRgb(spark.from, spark.to, Math.min(1, t * 1.6)), (1 - t) * (1 - t));
      const size = spark.size * (1 - t * 0.5);
      context.fillRect(spark.x - size / 2, spark.y - size / 2, size, size);
      this.pool[write++] = spark;
    }
    this.pool.length = write;
  }
}
