import { type Ref, useEffect, useRef } from "react";

/*
 * The sign-in sky: stars at several depths that lean toward the pointer and brighten around it, an
 * occasional shooting star, and Madar's robot flying after the pointer like a small drone, its eyes
 * on it. Decoration only: hidden from assistive technology, and still when motion is reduced.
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

type Streak = { x: number; y: number; dx: number; dy: number; life: number };

// The orbit the moon follows, the same ellipse the mascot draws.
const ORBIT = { cx: 80, cy: 74, rx: 74, ry: 22, tilt: (-18 * Math.PI) / 180 };
const PARALLAX = 36;
const HALO = 150;

export function Sky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const robotRef = useRef<SVGSVGElement>(null);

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
    const [dust, light, gold, coral] = [
      "--color-sky-dust",
      "--color-sky-text",
      "--color-app",
      "--color-agent",
    ].map(color) as [string, string, string, string];

    const eyes = robot.querySelector<SVGGElement>(".mascot-eyes");
    const glints = robot.querySelector<SVGGElement>(".mascot-glints");
    const thrust = robot.querySelector<SVGEllipseElement>(".mascot-thrust");
    const moonBack = robot.querySelector<SVGCircleElement>(".mascot-moon-back");
    const moonFront = robot.querySelector<SVGCircleElement>(".mascot-moon-front");

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stars: Star[] = [];
    let streak: Streak | undefined;
    let nextStreak = 4000;
    let frame = 0;
    let last: number | undefined;
    let width = 0;
    let height = 0;
    let scale = 1;
    // The pointer in the sky's own coordinates, and when it last moved.
    let pointer: { x: number; y: number } | undefined;
    let movedAt = -Infinity;
    const position = { x: 0, y: 0 };
    let tilt = 0;
    let nextBlink = 2500;

    function populate() {
      const count = Math.min(1600, Math.round((width * height) / (420 * scale * scale)));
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
          color: pick < 0.07 ? gold : pick < 0.11 ? coral : pick < 0.55 ? light : dust,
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

    // Where the robot rests: centred, above the logo.
    function home() {
      return { x: sky ? sky.clientWidth / 2 : 0, y: sky ? sky.clientHeight * 0.42 : 0 };
    }

    function onPointer(event: PointerEvent) {
      if (!sky) {
        return;
      }
      const box = sky.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
      movedAt = performance.now();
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
      nebula(context);
      context.globalCompositeOperation = "lighter";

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
        shootingStar(context, step);
      }
    }

    // A faint gold and coral haze, so the night is not flat.
    function nebula(target: CanvasRenderingContext2D) {
      for (const [x, y, radius, tint] of [
        [0.3, 0.35, 0.55, gold],
        [0.72, 0.62, 0.5, coral],
      ] as const) {
        const haze = target.createRadialGradient(
          x * width,
          y * height,
          0,
          x * width,
          y * height,
          radius * Math.max(width, height),
        );
        haze.addColorStop(0, tint);
        haze.addColorStop(1, "transparent");
        target.globalAlpha = 0.09;
        target.fillStyle = haze;
        target.fillRect(0, 0, width, height);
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
      const idle = now - movedAt > 2500;

      // It follows the pointer while it moves, then wanders back near its place.
      const goal =
        pointer && !idle
          ? pointer
          : {
              x: rest.x + Math.sin(time * 0.4) * boxWidth * 0.12,
              y: rest.y + Math.sin(time * 0.7) * boxHeight * 0.05,
            };
      const margin = size * 0.55;
      const bottom = boxHeight - size * 0.55 - 96;
      const target = {
        x: Math.max(margin, Math.min(boxWidth - margin, goal.x)),
        y: Math.max(margin * 0.8, Math.min(Math.max(margin, bottom), goal.y)),
      };
      const ease = still.matches ? 1 : 1 - 0.955 ** (step / 16);
      const dx = (target.x - position.x) * ease;
      const dy = (target.y - position.y) * ease;
      position.x += dx;
      position.y += dy;
      const speed = Math.hypot(dx, dy) / Math.max(step / 16, 1);
      tilt += (Math.max(-16, Math.min(16, dx * 2.2)) - tilt) * 0.12;
      const bob = still.matches ? 0 : Math.sin(time * 2.2) * 5;
      robot.style.transform = `translate(${position.x - size / 2}px, ${position.y - size / 2 + bob}px) rotate(${tilt}deg)`;

      // Eyes on the pointer, wherever it is on the page; ahead when there is none.
      const look = pointer ?? { x: position.x, y: position.y + 40 };
      const lx = look.x - position.x;
      const ly = look.y - position.y;
      const reach = Math.hypot(lx, ly) || 1;
      const pull = Math.min(1, reach / 120);
      const ex = (lx / reach) * 3.4 * pull;
      const ey = (ly / reach) * 3 * pull;
      eyes?.setAttribute("transform", `translate(${ex} ${ey})`);
      glints?.setAttribute("transform", `translate(${ex * 1.25} ${ey * 1.25})`);

      // A blink every few seconds.
      nextBlink -= step;
      const blink = nextBlink < 140 ? Math.abs(nextBlink - 70) / 70 : 1;
      if (nextBlink <= 0) {
        nextBlink = 2800 + Math.random() * 3200;
      }
      eyes?.style.setProperty("--blink", String(Math.max(0.1, blink)));
      glints?.style.setProperty("opacity", blink < 0.5 ? "0" : "1");

      thrust?.setAttribute("opacity", String(Math.min(0.95, 0.35 + speed * 0.09)));
      thrust?.setAttribute("ry", String(5 + Math.min(6, speed * 0.6)));

      // The moon goes round the orbit, behind the robot on the far side.
      const angle = time * 1.1;
      const { cx, cy, rx, ry, tilt: turn } = ORBIT;
      const mx = cx + rx * Math.cos(angle) * Math.cos(turn) - ry * Math.sin(angle) * Math.sin(turn);
      const my = cy + rx * Math.cos(angle) * Math.sin(turn) + ry * Math.sin(angle) * Math.cos(turn);
      const behind = Math.sin(angle) < 0;
      for (const [moon, shown] of [
        [moonBack, behind],
        [moonFront, !behind],
      ] as const) {
        moon?.setAttribute("cx", mx.toFixed(1));
        moon?.setAttribute("cy", my.toFixed(1));
        moon?.setAttribute("r", shown ? "6" : "0");
      }
    }

    function loop(now: number) {
      const step = last === undefined ? 16 : Math.min(now - last, 64);
      last = now;
      draw(now, step);
      fly(now, step);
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

    const observer = new ResizeObserver(() => {
      resize();
      restart();
    });
    observer.observe(canvas);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    still.addEventListener("change", restart);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      still.removeEventListener("change", restart);
    };
  }, []);

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={canvasRef} className="dust" />
      <Mascot ref={robotRef} />
    </div>
  );
}

/** The logo's robot, larger and awake: open eyes that follow the pointer, and a thruster glow. */
function Mascot({ ref }: { ref: Ref<SVGSVGElement> }) {
  return (
    <svg ref={ref} className="mascot" viewBox="0 0 160 140" aria-hidden="true">
      <defs>
        <radialGradient id="mascot-thrust">
          <stop offset="0" stopColor="var(--color-app)" />
          <stop offset="1" stopColor="var(--color-app)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse
        className="mascot-thrust"
        cx="80"
        cy="114"
        rx="20"
        ry="6"
        fill="url(#mascot-thrust)"
        opacity="0.4"
      />
      <circle className="mascot-moon mascot-moon-back" cx="150" cy="51" r="0" />
      <path className="mascot-ring" d="M9.62 96.87A74 22-18 0 1 150.38 51.13" />
      <line className="mascot-antenna" x1="80" y1="41" x2="80" y2="27" />
      <path
        className="mascot-spark"
        d="M80 12Q81.8 21.2 91 23Q81.8 24.8 80 34Q78.2 24.8 69 23Q78.2 21.2 80 12Z"
      />
      <rect className="mascot-head" x="46" y="40" width="68" height="60" rx="20" />
      <g className="mascot-eyes">
        <ellipse cx="66" cy="66" rx="6.5" ry="7.5" />
        <ellipse cx="94" cy="66" rx="6.5" ry="7.5" />
      </g>
      <g className="mascot-glints">
        <circle cx="68" cy="63.5" r="2.2" />
        <circle cx="96" cy="63.5" r="2.2" />
      </g>
      <circle className="mascot-cheek" cx="56" cy="80" r="4.5" />
      <circle className="mascot-cheek" cx="104" cy="80" r="4.5" />
      <path className="mascot-smile" d="M70 81Q80 91 90 81" />
      <path className="mascot-ring" d="M150.38 51.13A74 22-18 0 1 9.62 96.87" />
      <circle className="mascot-moon mascot-moon-front" cx="10" cy="97" r="6" />
    </svg>
  );
}
