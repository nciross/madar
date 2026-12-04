import { Link } from "../app/navigation";
import { useText } from "../i18n";
import { PreferencesIcon, SharedIcon } from "../icons/MadarIcons";
import { stageSpots } from "../icons/MadarSpots";
import { stages } from "../ui/StageIcon";

/** How Madar works, in a page: the stages of an app, sharing, preferences, and who to ask. */
export function HelpPage() {
  const t = useText();

  return (
    <main className="page help">
      <h1>{t.help.title}</h1>
      <p className="help-intro">{t.help.intro}</p>

      <section aria-labelledby="help-stages">
        <h2 id="help-stages">{t.help.stagesTitle}</h2>
        <ol className="help-stages">
          {stages.map((stage) => (
            <li key={stage.id}>
              <StageSpot stage={stage.id} />
              <span>
                <strong>{t.stages[stage.id]}</strong>
                <span className="muted">{t.help[stage.id]}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="help-sharing">
        <h2 id="help-sharing">
          <SharedIcon aria-hidden="true" />
          {t.help.sharingTitle}
        </h2>
        <p>{t.help.sharing}</p>
      </section>

      <section aria-labelledby="help-look">
        <h2 id="help-look">
          <PreferencesIcon aria-hidden="true" />
          {t.help.lookTitle}
        </h2>
        <p>{t.help.look}</p>
        <Link to="/preferences" className="button-quiet help-link">
          {t.help.openPreferences}
        </Link>
      </section>

      <section aria-labelledby="help-contact">
        <h2 id="help-contact">{t.help.contactTitle}</h2>
        <p>{t.help.contact}</p>
      </section>
    </main>
  );
}

function StageSpot({ stage }: { stage: keyof typeof stageSpots }) {
  const Spot = stageSpots[stage];
  return <Spot size={48} />;
}
