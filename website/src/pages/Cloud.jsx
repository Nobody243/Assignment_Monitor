import React, { useState } from "react";
import { motion } from "framer-motion";
import { usePageMeta } from "../lib/meta.js";
import { metaFor } from "../data/pages.js";
import { PageHero, SectionHead, Stagger, Item, Reveal, Window } from "../components/Reveal.jsx";
import { Button, DownloadButton } from "../components/Button.jsx";
import { LINKS, shot } from "../data/content.js";

const THEMES = [{ id: "light", label: "Light" }, { id: "dark", label: "Dark" }];

function ThemeSeg({ value, onChange }) {
  return (
    <div className="seg" role="tablist" aria-label="Screenshot theme">
      {THEMES.map((o) => (
        <button key={o.id} role="tab" aria-selected={o.id === value} onClick={() => onChange(o.id)} type="button">
          {o.id === value && <motion.i layoutId="seg-cloud-theme" className="seg-pill" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* The walkthrough: one row per step, text beside the screenshot of that moment. Dialog shots are portrait and
   sit in a narrower window; Settings shots are the full app window. */
const STEPS = [
  { n: "01", id: "cloud-off", kind: "app", title: "Settings → Cloud checks → Set up",
    text: "It tells you what the cloud will do." },
  { n: "02", id: "cloud-consent", kind: "dialog", title: "Read what goes where, then continue",
    text: "A private repository in your GitHub account, with your login stored as encrypted secrets." },
  { n: "03", id: "cloud-code", kind: "dialog", title: "Sign in with a one-time code",
    text: "Paste it on GitHub and press Authorize. No password is typed into the app." },
  { n: "04", id: "cloud-done", kind: "dialog", title: "Done. A first check is already running",
    text: "A test alert arrives. After that it runs at 07:43 and 18:37." },
  { n: "05", id: "cloud-on", kind: "app", title: "Afterwards",
    text: "Settings shows the last run. Turn off removes everything." },
];

export default function Cloud() {
  usePageMeta(...metaFor("/cloud"));
  const [theme, setTheme] = useState("light");
  return (
    <>
      <PageHero kicker="Cloud checks" title={<>Alerts with the <span className="heading-accent">PC off.</span></>}
        lede="Optional and free: the same check, twice a day, from your own GitHub account.">
        <DownloadButton kind="setup" size="lg" direct />
        <Button to="/faq" variant="quiet" size="lg">FAQ</Button>
      </PageHero>

      <section className="cloud-how">
        <div className="wrap">
          <h2 className="sr-only">How it works</h2>
          <Stagger className="cloud-cards" step={0.1}>
            <Item as="article" className="cloud-card"><h3>GitHub Actions, in your account</h3><p>A private repository, well within GitHub's free plan.</p></Item>
            <Item as="article" className="cloud-card"><h3>Your login and channel keys, sealed</h3><p>Stored as encrypted GitHub Actions secrets.</p></Item>
            <Item as="article" className="cloud-card"><h3>One extra place for the password</h3><p>Your password also lives in GitHub. Turning it off removes it.</p></Item>
          </Stagger>
        </div>
      </section>

      <section className="cloud-steps">
        <div className="wrap">
          <SectionHead kicker="Setting it up" title={<>Four taps and a <span className="heading-accent">code.</span></>} />
          <Reveal className="cloud-seg"><ThemeSeg value={theme} onChange={setTheme} /></Reveal>
          <div className="cloud-list">
            {STEPS.map((s, i) => (
              <Reveal key={s.id} className={`cloud-step is-${s.kind}${i % 2 ? " is-flip" : ""}`} delay={0.05}>
                <div className="cloud-step-text">
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
                <Window title={s.kind === "dialog" ? "Cloud checks" : "Assignment Monitor — Settings"} className="cloud-win">
                  <div className="shot-body"><img src={shot(s.id, theme)} alt={`${s.title} (${theme} theme)`} width={s.kind === "dialog" ? 560 : 1278} height={s.kind === "dialog" ? 540 : 830} loading="lazy" /></div>
                </Window>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="cloud-notes">
        <div className="wrap two-col">
          <Reveal>
            <h2 className="h-md">Good to know</h2>
            <ol className="plain-list">
              <li><b>Times can slip</b><span>GitHub may start a run late.</span></li>
              <li><b>Twice a day</b><span>Hourly voice reminders stay on the PC.</span></li>
              <li><b>Nothing arrives twice</b><span>The cloud takes over phone and email.</span></li>
            </ol>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="h-md">Settings → Cloud checks → Turn off.</h2>
            <ol className="plain-list">
              <li><b>01</b><span>Secrets and workflow are removed.</span></li>
              <li><b>02</b><span>The PC forgets the GitHub sign-in.</span></li>
              <li><b>03</b><span>You can delete the empty repository.</span></li>
            </ol>
          </Reveal>
        </div>
      </section>

      <section className="cloud-foot">
        <div className="wrap">
          <Reveal className="cta-card compact">
            <h2 className="h-md">The long version is in the privacy notes.</h2>
            <div className="hero-cta"><Button to="/privacy">Privacy &amp; security</Button><Button href={LINKS.privacy} external variant="quiet">PRIVACY.md on GitHub</Button><Button to="/phone" variant="quiet">Pair a phone first</Button></div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
