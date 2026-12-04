import { LogIn } from "lucide-react";
import { useState } from "react";
import { Sky } from "../galaxy/Sky";
import { useText } from "../i18n";
import { type Stage, StageIcon } from "../ui/StageIcon";
import { signIn } from "./auth";

/** Madar's brand line, the same in every language. */
const SLOGAN = "One place to build";

/** What happens after signing in, in the order it happens, each with its stage icon. */
const steps = ["idea", "build", "test"] as const satisfies Stage[];

export function Welcome() {
  const t = useText();
  // Pointing at or focusing Sign in gets the robot excited.
  const [excited, setExcited] = useState(false);
  return (
    <main className="welcome">
      <div className="welcome-sky">
        <Sky excited={excited} />
        <p className="sky-slogan" lang="en">
          {SLOGAN}
        </p>
      </div>
      <div className="welcome-side">
        <div className="welcome-text">
          <h1>{t.welcome.title}</h1>
          <ol className="welcome-steps">
            {steps.map((step) => (
              <li key={step}>
                <StageIcon stage={step} size={24} />
                <span>{t.welcome[step]}</span>
              </li>
            ))}
          </ol>
          <div className="welcome-action">
            <button
              type="button"
              className="button"
              onClick={signIn}
              onPointerEnter={() => setExcited(true)}
              onPointerLeave={() => setExcited(false)}
              onFocus={() => setExcited(true)}
              onBlur={() => setExcited(false)}
            >
              <LogIn className="flip-rtl" aria-hidden="true" />
              {t.welcome.signIn}
            </button>
            <p className="muted">{t.welcome.signInHint}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
