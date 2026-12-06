import React from 'react';
import { Link } from 'react-router-dom';
import WhatsAppIcon from './WhatsAppIcon.jsx';
import { waLink } from '../data/config.js';

export default function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="footer__inner">
        <div className="footer__cta">
          <div className="eyebrow eyebrow--center">
            <span className="eyebrow__line" />
            Begin your commission
            <span className="eyebrow__line" />
          </div>
          <h2>Let's design something<br /><em>worth keeping.</em></h2>
          <a
            href={waLink('Hi KJL Furnitures, I would like to discuss a bespoke piece.')}
            target="_blank" rel="noreferrer"
            className="btn btn--solid btn--lg"
          >
            <WhatsAppIcon size={18} /> Start a WhatsApp Chat
          </a>
        </div>

        <div className="footer__cols">
          <div>
            <h4>KJL Furnitures</h4>
            <p>Digha Gaon Navi Mumbai<br />400708</p>
            <p className="footer__muted">team@kjlfurnitures.com</p>
            <p className="footer__muted">info@kjlfurnitures.com</p>
          </div>
          <div>
            <h4>Explore</h4>
            <Link to="/">Home</Link>
            <Link to="/collection">Collection</Link>
            <Link to="/works">Past Works</Link>
            <Link to="/heritage">Heritage</Link>
            <Link to="/contact">Contact</Link>
          </div>
          <div>
            <h4>Service</h4>
            <a href="#">Bespoke Design</a>
            <a href="#">Trade Program</a>
            <a href="#">Care Guide</a>
            <a href="#">Shipping</a>
          </div>
          <div>
            <h4>Follow</h4>
            <a href="#">Instagram</a>
            <a href="#">Pinterest</a>
            <a href="#">LinkedIn</a>
            <a href="#">Journal</a>
          </div>
        </div>

        <div className="footer__base">
          <span>© {new Date().getFullYear()} KJL Furnitures. All rights reserved.</span>
          <span className="footer__admin">
            Crafted with intention in Firenze. · <Link to="/admin" className="footer__admin-link">Admin</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}