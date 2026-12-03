import React from "react";
import { usePageMeta } from "../lib/meta.js";
import { metaFor } from "../data/pages.js";
import { PageHero, Reveal } from "../components/Reveal.jsx";
import { Button } from "../components/Button.jsx";
import FaqList from "../components/FaqList.jsx";
import { FAQ, LINKS } from "../data/content.js";

export default function Faq() {
  usePageMeta(...metaFor("/faq"));
  return (
    <>
      <PageHero kicker="FAQ" title={<>Questions, <span className="heading-accent">answered.</span></>} lede="For anything else, open an issue on GitHub." />
      <section className="faq-page">
        <div className="wrap">
          <Reveal><FaqList items={FAQ} /></Reveal>
          <Reveal className="cta-card compact">
            <h2 className="h-md">Still stuck?</h2>
            <p className="lede">Report a problem with the log excerpt from the Activity tab, personal details removed.</p>
            <div className="hero-cta"><Button href={LINKS.issues} external>Open an issue</Button><Button to="/download" variant="quiet">Download guide</Button></div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
