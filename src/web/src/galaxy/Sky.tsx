import { type Ref, useEffect, useRef } from "react";
import {
  ANTENNA,
  ANTENNA_WEIGHT,
  BALL,
  ELLIPSE,
  EYES,
  LOCKUP_WIDTH,
  MOON,
  RING_WEIGHT,
  WORDMARK,
  WORDMARK_WEIGHT,
} from "../brand/geometry";
import { stillness } from "../ui/Accessibility";
import { armAngle } from "./layout";

/*
 * The sign-in sky: a spiral galaxy that turns, stars at several depths that lean toward the pointer
 * and make way around it, a shooting star now and then, and Madar's robot full of energy: it
 * keeps to the middle, leaning toward the pointer and following it with its eyes, and gets excited
 * when the person points at Sign in: it bounces, wiggles its antenna and throws sparkles.
 * Decoration only: hidden from assistive technology. When motion is reduced everything holds still
 * except the eyes, which keep answering the person's own pointer.
 */

type Star = {
  x: number;
  y: number;
  depth: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  color: string;
};

type Grain = { arm: number; distance: number; spread: number; size: number; color: string };
type Spark = { x: number; y: number; dx: number; dy: number; life: number; color: string };
type Streak = { x: number; y: number; dx: number; dy: number; life: number };

const PARALLAX = 36;
const HALO = 150;
const GALAXY_TURN_MS = 90_000;
const ROLL_MS = 650;
const HOP_MS = 520;
const JOY_MS = 900;

/** excited: the person points at or focuses Sign in, and the robot gets excited. */
export function Sky({ excited = false }: { excited?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const robotRef = useRef<SVGSVGElement>(null);
  const excitedRef = useRef(excited);

  useEffect(() => {
    excitedRef.current = excited;
    robotRef.current?.classList.toggle("is-excited", excited);
  }, [excited]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const robot = robotRef.current;
    const context = canvas?.getContext("2d");
    const sky = canvas?.parentElement;
    if (!canvas || !robot || !context || !sky) {
      return;
    }

    const style = getComputedStyle(canvas);
    const color = (name: string) => style.getPropertyValue(name).trim();
    const [dust, light, gold, coral, blue] = [
      "--color-sky-dust",
      "--color-sky-text",
      "--color-app",
      "--color-agent",
      "--color-logo-on-sky",
    ].map(color) as [string, string, string, string, string];

    const eyes = robot.querySelector<SVGGElement>(".mascot-eyes");
    const glints = robot.querySelector<SVGGElement>(".mascot-glints");
    const antenna = robot.querySelector<SVGGElement>(".mascot-antenna-group");
    let nextCheer = 0;
    const sun = robot.querySelector<SVGCircleElement>(".mascot-sun");
    let sunTurn: number = MOON.t;

    const still = stillness();
    let stars: Star[] = [];
    let grains: Grain[] = [];
    const sparks: Spark[] = [];
    let streak: Streak | undefined;
    let nextStreak = 4000;
    let frame = 0;
    let last: number | undefined;
    let width = 0;
    let height = 0;
    let scale = 1;
    // The pointer in the sky's own coordinates.
    let pointer: { x: number; y: number } | undefined;
    // The robot: where it is, how fast it goes, and what trick it is doing.
    const position = { x: 0, y: 0 };
    const velocity = { x: 0, y: 0 };
    let tilt = 0;
    let wag = 0;
    let nextBlink = 2500;
    let rollStart = -Infinity;
    let rollDirection = 1;
    let hopStart = -Infinity;
    let joyStart = -Infinity;
    let wasFast = false;
    let calmSince = 0;

    function populate() {
      const count = Math.min(1400, Math.round((width * height) / (520 * scale * scale)));
      stars = Array.from({ length: count }, () => {
        const pick = Math.random();
        return {
          x: Math.random(),
          y: Math.random(),
          depth: 0.25 + Math.random() ** 2 * 0.75,
          size: 0.4 + Math.random() ** 5 * 1.8,
          alpha: 0.35 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.8,
          color: pick < 0.06 ? gold : pick < 0.1 ? coral : pick < 0.55 ? light : dust,
        };
      });
      const grainCount = Math.min(2600, Math.round((width * height) / (300 * scale * scale)));
      grains = Array.from({ length: grainCount }, () => {
        const distance = Math.random() ** 0.7;
        const heat = distance + (Math.random() - 0.5) * 0.3;
        return {
          arm: Math.random() < 0.5 ? 0 : 1,
          distance,
          spread: (Math.random() + Math.random() + Math.random() - 1.5) * 0.85,
          size: 0.4 + Math.random() ** 4 * 1.4,
          color: heat < 0.28 ? gold : heat < 0.5 ? coral : dust,
        };
      });
    }

    function resize() {
      if (!canvas || !sky) {
        return;
      }
      scale = Math.min(window.devicePixelRatio, 2);
      width = canvas.clientWidth * scale;
      height = canvas.clientHeight * scale;
      canvas.width = width;
      canvas.height = height;
      populate();
      if (position.x === 0 && position.y === 0) {
        Object.assign(position, home());
      }
    }

    // Where the robot rests: in the middle of the sky.
    function home() {
      return { x: sky ? sky.clientWidth / 2 : 0, y: sky ? sky.clientHeight / 2 : 0 };
    }

    function onPointer(event: PointerEvent) {
      if (!sky) {
        return;
      }
      const box = sky.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
      // With reduced motion nothing else moves, but the eyes still answer the person's own pointer.
      if (still.matches) {
        lookAtPointer();
      }
    }

    // Eyes on the pointer, wherever it is on the page; ahead when there is none.
    function lookAtPointer() {
      const look = pointer ?? { x: position.x, y: position.y + 40 };
      const lx = look.x - position.x;
      const ly = look.y - position.y;
      const reach = Math.hypot(lx, ly) || 1;
      const pull = Math.min(1, reach / 160);
      const ex = (lx / reach) * 13 * pull;
      const ey = (ly / reach) * 10 * pull;
      eyes?.setAttribute("transform", `translate(${ex.toFixed(1)} ${ey.toFixed(1)})`);
      glints?.setAttribute(
        "transform",
        `translate(${(ex * 1.2).toFixed(1)} ${(ey * 1.2).toFixed(1)})`,
      );
    }

    // A click or tap in the sky: the robot jumps and spins for joy.
    function onPress(event: PointerEvent) {
      if (!sky) {
        return;
      }
      const box = sky.getBoundingClientRect();
      if (event.clientX <= box.right && event.clientY <= box.bottom) {
        joyStart = performance.now();
        burst(position.x, position.y, 18);
      }
    }

    function burst(x: number, y: number, count: number) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.08 + Math.random() * 0.18;
        sparks.push({
          x,
          y,
          dx: Math.cos(angle) * speed,
          dy: Math.sin(angle) * speed,
          life: 1,
          color: [gold, light, blue, coral][i % 4] ?? light,
        });
      }
    }

    function draw(now: number, step: number) {
      if (!context || !sky) {
        return;
      }
      const boxWidth = sky.clientWidth;
      const boxHeight = sky.clientHeight;
      // The pointer's lean, from -0.5 to 0.5 each way; nothing when it is not over the page.
      const lean = pointer
        ? {
            x: Math.max(-0.5, Math.min(0.5, pointer.x / boxWidth - 0.5)),
            y: Math.max(-0.5, Math.min(0.5, pointer.y / boxHeight - 0.5)),
          }
        : { x: 0, y: 0 };
      const time = now / 1000;

      context.globalCompositeOperation = "source-over";
      context.globalAlpha = 1;
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";
      galaxy(context, now, lean);

      for (const star of stars) {
        if (!still.matches) {
          star.x -= star.depth * step * 0.000004;
          if (star.x < -0.02) {
            star.x += 1.04;
          }
        }
        let x = star.x * width - lean.x * star.depth * PARALLAX * scale;
        let y = star.y * height - lean.y * star.depth * PARALLAX * scale;
        let glow = 0;
        if (pointer) {
          const dx = x - pointer.x * scale;
          const dy = y - pointer.y * scale;
          const distance = Math.hypot(dx, dy) / scale;
          if (distance < HALO && distance > 0) {
            glow = 1 - distance / HALO;
            // Stars make way for the pointer, the nearer ones more.
            x += (dx / distance) * glow * 14 * scale * star.depth;
            y += (dy / distance) * glow * 14 * scale * star.depth;
          }
        }
        const twinkle = still.matches ? 1 : 0.65 + 0.35 * Math.sin(time * star.speed + star.phase);
        context.globalAlpha = Math.min(1, star.alpha * twinkle + glow * 0.6);
        context.fillStyle = star.color;
        context.beginPath();
        context.arc(
          x,
          y,
          (star.size + glow * 1.2) * scale * (0.45 + star.depth * 0.55),
          0,
          Math.PI * 2,
        );
        context.fill();
      }

      if (!still.matches) {
        trail(context, step);
        shootingStar(context, step);
      }
    }

    // A spiral galaxy seen at an angle, turning slowly, leaning a little with the pointer.
    function galaxy(target: CanvasRenderingContext2D, now: number, lean: { x: number; y: number }) {
      const cx = width * 0.5 - lean.x * 18 * scale;
      const cy = height * 0.5 - lean.y * 18 * scale;
      const radius = Math.min(width, height) * 0.46;
      const turn = still.matches ? 0 : (now / GALAXY_TURN_MS) * 2 * Math.PI;
      const squash = 0.62;

      target.save();
      target.translate(cx, cy);
      target.scale(radius, radius * squash);
      const core = target.createRadialGradient(0, 0, 0, 0, 0, 0.9);
      core.addColorStop(0, gold);
      core.addColorStop(0.18, coral);
      core.addColorStop(1, "transparent");
      target.globalAlpha = 0.26;
      target.fillStyle = core;
      target.fillRect(-1, -1, 2, 2);
      target.restore();

      for (const grain of grains) {
        const angle = armAngle(grain.arm, grain.distance, 1) + grain.spread + turn;
        target.globalAlpha = 0.85 - grain.distance * 0.5;
        target.fillStyle = grain.color;
        target.beginPath();
        target.arc(
          cx + Math.cos(angle) * grain.distance * radius,
          cy + Math.sin(angle) * grain.distance * radius * squash,
          grain.size * scale,
          0,
          Math.PI * 2,
        );
        target.fill();
      }
    }

    // Sparkles the robot leaves behind it, drifting and fading.
    function trail(target: CanvasRenderingContext2D, step: number) {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i];
        if (!spark) {
          continue;
        }
        spark.x += spark.dx * step;
        spark.y += spark.dy * step;
        spark.life -= step / 700;
        if (spark.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        target.globalAlpha = spark.life;
        target.fillStyle = spark.color;
        target.beginPath();
        target.arc(
          spark.x * scale,
          spark.y * scale,
          (0.6 + spark.life * 1.8) * scale,
          0,
          Math.PI * 2,
        );
        target.fill();
      }
    }

    function shootingStar(target: CanvasRenderingContext2D, step: number) {
      nextStreak -= step;
      if (!streak && nextStreak <= 0) {
        streak = {
          x: (0.2 + Math.random() * 0.8) * width,
          y: Math.random() * 0.4 * height,
          dx: -(0.9 + Math.random() * 0.5) * scale,
          dy: (0.35 + Math.random() * 0.25) * scale,
          life: 1,
        };
        nextStreak = 5000 + Math.random() * 7000;
      }
      if (!streak) {
        return;
      }
      streak.x += streak.dx * step;
      streak.y += streak.dy * step;
      streak.life -= step / 900;
      if (streak.life <= 0) {
        streak = undefined;
        return;
      }
      const tail = 90;
      const line = target.createLinearGradient(
        streak.x,
        streak.y,
        streak.x - streak.dx * tail,
        streak.y - streak.dy * tail,
      );
      line.addColorStop(0, light);
      line.addColorStop(1, "transparent");
      target.globalAlpha = streak.life;
      target.strokeStyle = line;
      target.lineWidth = 1.6 * scale;
      target.beginPath();
      target.moveTo(streak.x, streak.y);
      target.lineTo(streak.x - streak.dx * tail, streak.y - streak.dy * tail);
      target.stroke();
    }

    function fly(now: number, step: number) {
      if (!robot || !sky) {
        return;
      }
      const boxWidth = sky.clientWidth;
      const boxHeight = sky.clientHeight;
      const size = robot.clientWidth;
      const rest = home();
      const time = now / 1000;
      // It keeps its place in the middle, leaning a little toward the pointer.
      const toward = pointer ?? rest;
      const away = Math.hypot(toward.x - rest.x, toward.y - rest.y) || 1;
      const leanBy = Math.min(28, away * 0.08);
      const goal = {
        x: rest.x + ((toward.x - rest.x) / away) * leanBy,
        y: rest.y + ((toward.y - rest.y) / away) * leanBy,
      };
      // Pointing at Sign in gets it excited: it bounces and throws sparkles all the while.
      const excitedNow = excitedRef.current && !still.matches;
      if (excitedNow && now > nextCheer) {
        burst(position.x, position.y - size * 0.2, 6);
        nextCheer = now + 260;
      }
      const margin = size * 0.55;
      const target = {
        x: Math.max(margin, Math.min(boxWidth - margin, goal.x)),
        y: Math.max(margin * 0.8, Math.min(boxHeight - margin, goal.y)),
      };

      if (still.matches) {
        Object.assign(position, rest);
        velocity.x = 0;
        velocity.y = 0;
      } else {
        // A spring with a little give: it overshoots, then settles.
        const frames = step / 16;
        velocity.x += (target.x - position.x) * 0.045 * frames;
        velocity.y += (target.y - position.y) * 0.045 * frames;
        const damping = 0.8 ** frames;
        velocity.x *= damping;
        velocity.y *= damping;
        position.x += velocity.x * frames;
        position.y += velocity.y * frames;
      }
      const speed = Math.hypot(velocity.x, velocity.y);

      // A fast swipe sets off a barrel roll; when it calms down, a happy hop.
      const fast = speed > 22;
      if (fast && !wasFast && now - rollStart > ROLL_MS * 2) {
        rollStart = now;
        rollDirection = velocity.x >= 0 ? 1 : -1;
        burst(position.x, position.y, 10);
      }
      wasFast = fast;
      if (speed > 6) {
        calmSince = now;
      } else if (calmSince && now - calmSince > 250 && now - hopStart > HOP_MS * 3) {
        hopStart = now;
        calmSince = 0;
      }
      if (speed > 5 && !still.matches && Math.random() < Math.min(0.9, speed / 30)) {
        sparks.push({
          x: position.x - velocity.x * 1.5 + (Math.random() - 0.5) * 10,
          y: position.y - velocity.y * 1.5 + size * 0.15,
          dx: -velocity.x * 0.004 + (Math.random() - 0.5) * 0.03,
          dy: -velocity.y * 0.004 + Math.random() * 0.03,
          life: 1,
          color: Math.random() < 0.5 ? blue : light,
        });
      }

      const roll = Math.min(1, (now - rollStart) / ROLL_MS);
      const hop = Math.min(1, (now - hopStart) / HOP_MS);
      const joy = Math.min(1, (now - joyStart) / JOY_MS);
      const ease = (t: number) => 1 - (1 - t) ** 3;
      const spin =
        (roll < 1 ? ease(roll) * 360 * rollDirection : 0) + (joy < 1 ? ease(joy) * 720 : 0);
      const lift =
        (hop < 1 ? Math.sin(hop * Math.PI) * 26 : 0) +
        (joy < 1 ? Math.sin(joy * Math.PI) * 60 : 0) +
        (excitedNow ? Math.abs(Math.sin(time * 11)) * 16 : 0);

      tilt += (Math.max(-28, Math.min(28, velocity.x * 1.6)) - tilt) * 0.2;
      // Squash and stretch along the way it moves, and a little bounce when it lands.
      const stretch = Math.min(0.24, speed * 0.012);
      const landing = hop < 1 && hop > 0.85 ? (1 - hop) * 1.2 : 0;
      const sx = 1 + stretch - landing * 0.5;
      const sy = 1 - stretch * 0.6 + landing * 0.2;
      const bob = still.matches ? 0 : Math.sin(time * 3.2) * 6;
      robot.style.transform =
        `translate(${position.x - size / 2}px, ${position.y - size / 2 + bob - lift}px) ` +
        `rotate(${tilt + spin}deg) scale(${sx}, ${sy})`;

      // The antenna wags with the moves and keeps swinging a moment after.
      wag += (-velocity.x * 2.2 + (excitedNow ? Math.sin(time * 24) * 22 : 0) - wag) * 0.3;
      antenna?.setAttribute(
        "transform",
        `rotate(${(wag + Math.sin(time * 9) * Math.min(12, speed)).toFixed(1)} ${BALL.cx} ${ELLIPSE.cy - ELLIPSE.ry})`,
      );

      lookAtPointer();

      // A blink every few seconds; eyes squeezed shut with joy while it spins.
      nextBlink -= step;
      const blink = nextBlink < 140 ? Math.abs(nextBlink - 70) / 70 : 1;
      if (nextBlink <= 0) {
        nextBlink = 2400 + Math.random() * 2800;
      }
      const squeeze = joy < 1 || roll < 1 ? 0.25 : 1;
      eyes?.style.setProperty("--blink", String(Math.max(0.1, Math.min(blink, squeeze))));
      glints?.style.setProperty("opacity", blink < 0.5 || squeeze < 1 ? "0" : "1");

      // The golden sun goes round the orbit, faster when the robot is on the move.
      if (!still.matches) {
        sunTurn += (step / 1000) * (1.1 + Math.min(6, speed * 0.25) + (excitedNow ? 5 : 0));
      }
      const orbitTilt = (ELLIPSE.tilt * Math.PI) / 180;
      const c = Math.cos(sunTurn);
      const s = Math.sin(sunTurn);
      sun?.setAttribute(
        "cx",
        (
          ELLIPSE.cx +
          ELLIPSE.rx * c * Math.cos(orbitTilt) -
          ELLIPSE.ry * s * Math.sin(orbitTilt)
        ).toFixed(1),
      );
      sun?.setAttribute(
        "cy",
        (
          ELLIPSE.cy +
          ELLIPSE.rx * c * Math.sin(orbitTilt) +
          ELLIPSE.ry * s * Math.cos(orbitTilt)
        ).toFixed(1),
      );
    }

    function loop(now: number) {
      const step = last === undefined ? 16 : Math.min(now - last, 64);
      last = now;
      fly(now, step);
      draw(now, step);
      if (!still.matches) {
        frame = requestAnimationFrame(loop);
      }
    }

    function restart() {
      cancelAnimationFrame(frame);
      last = undefined;
      frame = requestAnimationFrame(loop);
    }

    function onLeave() {
      pointer = undefined;
    }

    // The browser can drop the canvas's drawing memory (graphics driver reset, sleep, low memory):
    // hide it so the night sky shows through, and draw again once the browser gives it back.
    function onContextLost() {
      if (canvas) {
        canvas.hidden = true;
      }
      cancelAnimationFrame(frame);
    }

    function onContextRestored() {
      if (canvas) {
        canvas.hidden = false;
      }
      resize();
      restart();
    }

    const observer = new ResizeObserver(() => {
      resize();
      restart();
    });
    observer.observe(canvas);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPress, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    still.addEventListener("change", restart);
    canvas.addEventListener("contextlost", onContextLost);
    canvas.addEventListener("contextrestored", onContextRestored);

    return () => {
      canvas.removeEventListener("contextlost", onContextLost);
      canvas.removeEventListener("contextrestored", onContextRestored);
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPress);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      still.removeEventListener("change", restart);
    };
  }, []);

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={canvasRef} className="dust" />
      <Mascot ref={robotRef} />
      {/* The name, drawn from the logo's wordmark, at the bottom left with the slogan. */}
      <svg className="sky-word" aria-hidden="true" viewBox={`276 24 ${LOCKUP_WIDTH - 268} 170`}>
        <path
          d={WORDMARK}
          fill="none"
          strokeWidth={WORDMARK_WEIGHT}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/** The logo's robot, awake: its eyes follow the pointer, its antenna wags, its golden sun goes round. */
function Mascot({ ref }: { ref: Ref<SVGSVGElement> }) {
  return (
    <svg ref={ref} className="mascot" viewBox="0 0 256 256" aria-hidden="true">
      <g className="mascot-antenna-group">
        <path className="mascot-antenna" d={ANTENNA} strokeWidth={ANTENNA_WEIGHT} />
        <circle className="mascot-ball" cx={BALL.cx} cy={BALL.cy} r={BALL.r} />
      </g>
      <ellipse
        className="mascot-head"
        cx={ELLIPSE.cx}
        cy={ELLIPSE.cy}
        rx={ELLIPSE.rx}
        ry={ELLIPSE.ry}
        transform={`rotate(${ELLIPSE.tilt} ${ELLIPSE.cx} ${ELLIPSE.cy})`}
        strokeWidth={RING_WEIGHT}
      />
      {/* The golden sun rides the orbit, cutting it with a ring of night. */}
      <circle className="mascot-sun" cx={MOON.cx} cy={MOON.cy} r={MOON.r + 2} />
      <g className="mascot-eyes">
        {EYES.map((eye) => (
          <rect key={eye.x} {...eye} rx={eye.width / 2} />
        ))}
      </g>
      <g className="mascot-glints">
        {EYES.map((eye) => (
          <circle key={eye.x} cx={eye.x + eye.width * 0.62} cy={eye.y + 10} r="4" />
        ))}
      </g>
    </svg>
  );
}
