import React from "react";
import { usePageMeta } from "../lib/meta.js";
import { metaFor } from "../data/pages.js";
import { PageHero, SectionHead, Stagger, Item, Reveal } from "../components/Reveal.jsx";
import { Button } from "../components/Button.jsx";
import { LINKS, PRIVACY_CARDS } from "../data/content.js";

const DATA = [
  ["Portal password, mail app password, phone push keys", "settings.env in the app's local data folder", "Encrypted with Windows DPAPI for your user account. Another user or another PC cannot decrypt them. Never written to the log."],
  ["Enrollment number, campus, preferences", "same file", "Plain text; not secret."],
  ["Assignments, attendance, exam plan, announcements, lecture list, timetable, log", "data\\ in the same folder", "Local files, readable only by your Windows account by default."],
  ["Browser profile (portal session cookies)", "chrome_profile\\ in the same folder", "Local. Deleted on uninstall."],
  ["With cloud checks on: the same login and keys, plus the cache", "a private repository in your own GitHub account", "Sealed on your PC with the repository's key and kept as GitHub Actions secrets; the cache is files in the private repository. Only if you turn it on."],
];
const NETWORK = [
  ["The portal", "cms.bahria.edu.pk and lms.bahria.edu.pk over HTTPS, to read your own pages."],
  ["Your channels", "Your mail server and phone, only if you turn them on."],
  ["GitHub", "The update check, and cloud checks if on."],
  ["Browser engine", "Downloaded once if Chrome is missing."],
];
const NOT = [
  "No data goes to the author or third parties.",
  "It only writes when you press Upload, Replace or Delete and confirm.",
  "No analytics or crash reports.",
];

export default function Privacy() {
  usePageMeta(...metaFor("/privacy"));
  return (
    <>
      <PageHero kicker="Privacy & security" title={<>No server. No account. <span className="heading-accent">Nothing leaves your PC.</span></>}
        lede="An independent student project, not affiliated with Bahria University.">
        <Button href={LINKS.privacy} external>Full privacy &amp; terms</Button>
        <Button href={LINKS.security} external variant="quiet">Security notes</Button>
      </PageHero>

      <section>
        <div className="wrap">
          <h2 className="sr-only">In short</h2>
          <Stagger className="privacy-grid" step={0.1}>
            {PRIVACY_CARDS.map((c) => <Item as="article" key={c.title}><h3>{c.title}</h3><p>{c.text}</p></Item>)}
          </Stagger>
        </div>
      </section>

      <section>
        <div className="wrap">
          <SectionHead kicker="What it stores" title="Everything in one folder on your PC." lede="%LOCALAPPDATA%\Assignment Monitor" />
          <Reveal className="table-card">
            <table className="data-table">
              <thead><tr><th>Data</th><th>Where it lives</th><th>Protection</th></tr></thead>
              <tbody>{DATA.map((r) => <tr key={r[0]}><td data-label="Data">{r[0]}</td><td data-label="Where it lives"><code>{r[1]}</code></td><td data-label="Protection">{r[2]}</td></tr>)}</tbody>
            </table>
          </Reveal>
        </div>
      </section>

      <section>
        <div className="wrap two-col">
          <Reveal>
            <h2 className="h-md">The portal, and what you switch on.</h2>
            <ol className="plain-list">{NETWORK.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="h-md">Read-only, unless you say so.</h2>
            <ul className="plain-list ticks">{NOT.map((t) => <li key={t}><span>{t}</span></li>)}</ul>
            <h2 className="h-md">Your side</h2>
            <ul className="plain-list ticks">
              <li><span>Use it only with your own account.</span></li>
              <li><span>Anyone who can sign in to your Windows account can open the app, so keep your PC secure.</span></li>
              <li><span>The university's own terms apply to your portal account. If it asks you not to use automated tools, stop using the app.</span></li>
            </ul>
          </Reveal>
        </div>
      </section>

      <section>
        <div className="wrap">
          <Reveal className="cta-card compact">
            <h2 className="h-md">Uninstalling offers to delete your data.</h2>
            <div className="hero-cta"><Button to="/download">Download guide</Button><Button href={LINKS.repo} external variant="quiet">Read the source</Button></div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
