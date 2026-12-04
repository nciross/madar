import { useEffect, useRef } from "react";
import { stillness } from "../ui/Accessibility";
import { armAngle } from "./layout";

const GRAINS = 3200;
const FORMATION_MS = 1600;
const TURN_MS = 240_000;

type Grain = { arm: number; distance: number; spread: number; size: number; color: string };

/** The galaxy's dust. It winds into its arms once, then turns slowly. Decoration only. */
export function Dust() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      return;
    }

    const style = getComputedStyle(canvas);
    const [core, middle, rim] = ["--color-app", "--color-agent", "--color-sky-dust"].map((name) =>
      style.getPropertyValue(name),
    ) as [string, string, string];
    const grains = Array.from({ length: GRAINS }, (): Grain => {
      const distance = Math.random() ** 0.7;
      const heat = distance + (Math.random() - 0.5) * 0.3;
      return {
        arm: Math.random() < 0.5 ? 0 : 1,
        distance,
        spread: (Math.random() + Math.random() + Math.random() - 1.5) * 0.85,
        size: 0.4 + Math.random() ** 4 * 1.4,
        color: heat < 0.28 ? core : heat < 0.5 ? middle : rim,
      };
    });

    const still = stillness();
    let frame = 0;
    let started: number | undefined;

    function draw(elapsed: number) {
      if (!canvas || !context) {
        return;
      }
      const { width, height } = canvas;
      const scale = Math.min(window.devicePixelRatio, 2);
      const progress = still.matches ? 1 : Math.min(elapsed / FORMATION_MS, 1);
      const twist = 1 - (1 - progress) ** 4;
      const turn = still.matches ? 0 : (elapsed / TURN_MS) * 2 * Math.PI;

      context.globalCompositeOperation = "source-over";
      context.globalAlpha = 1;
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";
      glow(context, width, height);
      for (const grain of grains) {
        const angle = armAngle(grain.arm, grain.distance, twist) + grain.spread + turn;
        context.globalAlpha = 0.95 - grain.distance * 0.5;
        context.fillStyle = grain.color;
        context.beginPath();
        context.arc(
          width / 2 + Math.cos(angle) * grain.distance * width * 0.49,
          height / 2 + Math.sin(angle) * grain.distance * height * 0.49,
          grain.size * scale,
          0,
          2 * Math.PI,
        );
        context.fill();
      }
    }

    function glow(target: CanvasRenderingContext2D, width: number, height: number) {
      target.save();
      target.translate(width / 2, height / 2);
      target.scale(width / 2, height / 2);
      const light = target.createRadialGradient(0, 0, 0, 0, 0, 0.85);
      light.addColorStop(0, core);
      light.addColorStop(0.16, middle);
      light.addColorStop(1, "transparent");
      target.globalAlpha = 0.34;
      target.fillStyle = light;
      target.fillRect(-1, -1, 2, 2);
      target.restore();
    }

    function loop(now: number) {
      started ??= now;
      draw(now - started);
      if (!still.matches) {
        frame = requestAnimationFrame(loop);
      }
    }

    function restart() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(loop);
    }

    const observer = new ResizeObserver(() => {
      const scale = Math.min(window.devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * scale;
      canvas.height = canvas.clientHeight * scale;
      restart();
    });
    observer.observe(canvas);
    still.addEventListener("change", restart);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      still.removeEventListener("change", restart);
    };
  }, []);

  return <canvas ref={ref} className="dust" />;
}
