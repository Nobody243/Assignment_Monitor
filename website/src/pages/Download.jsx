import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useScroll } from "../lib/scroll.jsx";
import { usePageMeta } from "../lib/meta.js";
import { metaFor } from "../data/pages.js";
import { useRelease, fmtMB, fmtDate } from "../lib/release.jsx";
import { PageHero, SectionHead, Stagger, Item, Reveal } from "../components/Reveal.jsx";
import { Button, DownloadButton } from "../components/Button.jsx";
import { SendToPc } from "../components/SendToPc.jsx";
import { IS_WINDOWS, PLATFORM_NOTE } from "../lib/platform.js";
import { LINKS, WHAT_INSTALLER_DOES, UNINSTALL_STEPS } from "../data/content.js";

export default function Download() {
  usePageMeta(...metaFor("/download"));
  const rel = useRelease();
  const { hash } = useLocation();
  const { scrollTo } = useScroll();
  /* /download#installer and /download#zip (from the nav chooser and every Download button) land on that card */
  useEffect(() => {
    if (!hash) return undefined;
    const go = () => { const el = document.querySelector(hash); if (el) scrollTo(el, { offset: -96 }); };
    const a = setTimeout(go, 150), b = setTimeout(go, 700);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [hash, scrollTo]);
  const banner = IS_WINDOWS ? null : <div className="platform-banner"><p>{PLATFORM_NOTE}</p><SendToPc size="sm" variant="ghost" /></div>;
  return (
    <>
      <PageHero kicker="Download" title={<>Get Assignment Monitor <span className="heading-accent">v{rel.version}</span></>}
        lede={<>Windows 10 or 11, 64-bit. No account needed.<span className="dl-when">{rel.publishedAt ? `Released ${fmtDate(rel.publishedAt)}.` : "Checking the latest release…"}</span></>} notice={banner}>
        <DownloadButton kind="setup" size="lg" direct />
        <DownloadButton kind="zip" size="lg" direct />
      </PageHero>

      <section className="dl-verify">
        <div className="wrap">
          <Reveal className="verify-card">
            <p>To verify the file, run <code>Get-FileHash .\AssignmentMonitor-Setup.exe</code> and compare it with the <a href={`${rel.setupUrl}.sha256`} target="_blank" rel="noopener">checksum</a>.</p>
          </Reveal>
        </div>
      </section>

      <section className="dl-options">
        <div className="wrap">
          <Stagger className="option-grid" step={0.12}>
            <Item as="article" className="option is-recommended" id="installer">
              <h2>Installer</h2>
              <p className="option-size">AssignmentMonitor-Setup.exe{rel.setupSize ? ` · ${fmtMB(rel.setupSize)}` : ""}</p>
              <ul>
                <li>Updates itself</li>
                <li>Clean uninstall</li>
              </ul>
              <DownloadButton kind="setup" showSize={false} label="Download installer" direct />
            </Item>
            <Item as="article" className="option" id="zip">
              <h2>Portable zip</h2>
              <p className="option-size">AssignmentMonitor-portable.zip{rel.zipSize ? ` · ${fmtMB(rel.zipSize)}` : ""}</p>
              <ul>
                <li>Unzip and run</li>
                <li>Update by replacing the folder</li>
              </ul>
              <DownloadButton kind="zip" showSize={false} label="Download zip" direct />
            </Item>
          </Stagger>
        </div>
      </section>

      <section className="dl-smartscreen">
        <div className="wrap">
          <SectionHead kicker="First run" title={<>Windows may say <span className="heading-accent">"protected your PC".</span></>}
            lede="The installer is not code-signed yet, so Windows warns you the first time." />
          <Stagger className="steps" step={0.1}>
            <Item className="step" data-n="1"><h3>More info</h3><p>Click "More info" on the blue dialog.</p></Item>
            <Item className="step" data-n="2"><h3>Run anyway</h3><p>Setup opens as normal.</p></Item>
            <Item className="step" data-n="3"><h3>Or build it yourself</h3><p>The source is public.</p></Item>
          </Stagger>
        </div>
      </section>

      <section className="dl-details">
        <div className="wrap two-col">
          <Reveal>
            <h2 className="h-md">What the installer does</h2>
            <ol className="plain-list">
              {WHAT_INSTALLER_DOES.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
            </ol>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="h-md">Uninstalling from Settings → Apps</h2>
            <ol className="plain-list">
              {UNINSTALL_STEPS.map((s, i) => <li key={i}><b>{String(i + 1).padStart(2, "0")}</b><span>{s}</span></li>)}
            </ol>
          </Reveal>
        </div>
      </section>

      <section className="dl-foot">
        <div className="wrap">
          <Reveal className="cta-card compact">
            <h2 className="h-md">Questions before you install?</h2>
            <div className="hero-cta"><Button to="/privacy">Privacy &amp; security</Button><Button to="/faq" variant="quiet">FAQ</Button><Button href={LINKS.releases} external variant="quiet">Release notes on GitHub</Button></div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
