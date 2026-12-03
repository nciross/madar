import { LogIn } from "lucide-react";
import { Logo } from "../brand/Logo";
import { Dust } from "../galaxy/Dust";
import { signIn } from "./auth";

export function Welcome() {
  return (
    <main className="welcome">
      <div className="welcome-sky">
        <Dust />
        <Logo />
      </div>
      <div className="welcome-text">
        <h1>Turn an idea into an app</h1>
        <p>Sign in with your company account to open your workspace.</p>
        <button type="button" className="button" onClick={signIn}>
          <LogIn aria-hidden="true" />
          Sign in
        </button>
      </div>
    </main>
  );
}
