import { LogIn } from "lucide-react";
import { Logo } from "../brand/Logo";
import { Dust } from "../galaxy/Dust";
import { type Stage, StageStar } from "../ui/StageStar";
import { ThemeSwitch } from "../ui/Theme";
import { signIn } from "./auth";

/** What happens after signing in, in the order it happens, each with its stage of the star. */
const steps: { stage: Stage; text: string }[] = [
  { stage: "idea", text: "Describe your idea in your own words." },
  {
    stage: "build",
    text: "The builder writes the app and shows it running beside the conversation.",
  },
  {
    stage: "test",
    text: "Deploy it to test when you are ready. Every app is built the same way, on the company's stack.",
  },
];

export function Welcome() {
  return (
    <main className="welcome">
      <div className="welcome-sky">
        <Dust />
        <Logo />
      </div>
      <div className="welcome-side">
        <ThemeSwitch />
        <div className="welcome-text">
          <h1>Turn an idea into an app</h1>
          <ol className="welcome-steps">
            {steps.map((step) => (
              <li key={step.stage}>
                <StageStar stage={step.stage} size={32} />
                <span>{step.text}</span>
              </li>
            ))}
          </ol>
          <div className="welcome-action">
            <button type="button" className="button" onClick={signIn}>
              <LogIn aria-hidden="true" />
              Sign in
            </button>
            <p className="muted">With your company account. There is no new password to create.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
