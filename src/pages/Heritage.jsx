import React from 'react';
import SectionHeader from '../components/SectionHeader.jsx';
import WhatsAppIcon from '../components/WhatsAppIcon.jsx';
import { waLink } from '../data/config.js';

const TIMELINE = [
  { year: '1986', title: 'A workshop in Navi Mumbai', text: 'Founded by Rahul Maurya in Digha Gaon with one bench, two chisels, and a stubborn belief in permanence.' },
  { year: '1994', title: 'The first international order', text: 'A boutique hotel in Dubai commissions 40 pieces. Word spreads across borders.' },
  { year: '2008', title: 'The flagship atelier', text: 'Our primary showroom and workshop opens in Digha Gaon. It remains our headquarters today.' },
  { year: '2015', title: 'Sustainable sourcing', text: 'Every hardwood now sourced exclusively from FSC-certified, single-estate forests.' },
  { year: '2026', title: 'Four decades of craft', text: 'Over 12,000 pieces delivered. Not one outsourced, not one rushed.' },
];

export default function Heritage() {
  return (
    <>
      <section className="about about--page" id="heritage">
        <div className="about__inner">
          <div className="about__copy">
            <div className="eyebrow">
              <span className="eyebrow__line" />
              Our Heritage
            </div>
            <h2 className="section-title section-title--left">
              Forty years.
              <br />
              One <em>obsession.</em>
            </h2>
            <p>
              In 1986, in a small workshop in Digha Gaon, Navi Mumbai, our founder 
              Rahul Maurya began with a single conviction: that a piece of furniture 
              should be built to be inherited, not replaced. Four decades later, that 
              conviction still guides every cut, every joint, every finish.
            </p>
            <p>
              Today, KJL Furnitures ships across the globe — yet every piece is still 
              finished by a single craftsman who signs the underside of the frame with 
              their initials. That's our promise, stamped in wood.
            </p>

            <div className="about__grid">
              <div className="about__stat"><strong>1986</strong><span>Founded in Mumbai</span></div>
              <div className="about__stat"><strong>40+</strong><span>Years of mastery</span></div>
              <div className="about__stat"><strong>120</strong><span>Master craftsmen</span></div>
              <div className="about__stat"><strong>Lifetime</strong><span>Frame warranty</span></div>
            </div>

            {/* WhatsApp Contact Section */}
            <div style={{ marginTop: '36px' }}>
              <p style={{ marginBottom: '16px', fontSize: '0.95rem' }}>
                <strong>Visit our atelier or speak directly with the owner:</strong><br />
                Digha Gaon, Navi Mumbai, 400708<br />
                Rahul Maurya: +91 98676 28828
              </p>
              <a 
                href={waLink('Hi Rahul, I would like to discuss a bespoke piece with KJL Furnitures.')} 
                target="_blank" 
                rel="noreferrer" 
                className="btn btn--solid btn--lg"
              >
                <WhatsAppIcon size={18} /> Chat with Rahul on WhatsApp
              </a>
            </div>
          </div>

          <div className="about__visual">
            <div className="about__img about__img--1">
              <img src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80" alt="Atelier" loading="lazy" />
            </div>
            <div className="about__img about__img--2">
              <img src="https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=800&q=80" alt="Craftsmanship" loading="lazy" />
            </div>
            <div className="about__badge">
              <span>SINCE</span>
              <strong>1986</strong>
              <span>MUMBAI</span>
            </div>
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="timeline">
        <SectionHeader eyebrow="Milestones" title={<>A slow, deliberate <em>journey.</em></>} />
        <div className="timeline__list">
          {TIMELINE.map((t) => (
            <div className="timeline__item" key={t.year}>
              <div className="timeline__year">{t.year}</div>
              <div className="timeline__dot" />
              <div className="timeline__content">
                <h4>{t.title}</h4>
                <p>{t.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="values">
        <SectionHeader eyebrow="What guides us" title={<>Four <em>principles.</em></>} />
        <div className="values__grid">
          <div className="value-card"><h4>Permanence</h4><p>We build for the next hundred years, not the next season.</p></div>
          <div className="value-card"><h4>Patience</h4><p>Every piece takes 8–14 weeks. We never rush the hand.</p></div>
          <div className="value-card"><h4>Provenance</h4><p>Every board traceable to a single, certified, sustainable forest.</p></div>
          <div className="value-card"><h4>Signature</h4><p>Each craftsman signs the frame they finished. Their name is our bond.</p></div>
        </div>
      </section>
    </>
  );
}