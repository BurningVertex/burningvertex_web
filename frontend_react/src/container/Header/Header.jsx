import React from 'react';
import { motion } from 'framer-motion';
import { AppWrap } from '../../wrapper';
import { images } from '../../constants';
import FloatingCubes from './FloatingCubes';
import './Header.scss';
//import CookieConsent from "react-cookie-consent";

const scaleVariants = {
  whileInView: {
    scale: [0, 1],
    opacity: [0, 1],
    transition: {
      duration: 1,
      ease: 'easeInOut',
    },
  },
};

const Header = () => (
  <div className="app__header app__flex">
    <FloatingCubes />
    <h1 style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>Burning Vertex — Web Design London: Custom Web Design, Logo Design &amp; Branding, App &amp; Game QA Testing and Image Restoration</h1>
    <motion.div
      whileInView={{ x: [-100, 0], opacity: [0, 1] }}
      transition={{ duration: 0.5 }}
      className="app__header-info"
    >
      {<div className="app__header-badge">
        <div className="tag-cmp app__flex">
          <p className="p-text">Custom Web Design & Wordpress</p>
          <p className="p-text">Logo Design & Branding</p>
          <p className="p-text">App & Game QA Testing</p>
          <p className="p-text">Image Restoration</p>
        </div>
</div>}
    </motion.div>

    <motion.div
      whileInView={{ opacity: [0, 1] }}
      transition={{ duration: 0.5, delayChildren: 0.5 }}
      className="app__header-img"
    >
      <img src={images.bvlogo} srcSet={`${images.bvlogo640} 640w, ${images.bvlogo800} 800w, ${images.bvlogo960} 960w, ${images.bvlogo} 1725w`} sizes="(max-width: 450px) calc(100vw - 2rem), (max-width: 1200px) calc(100vw - 4rem), 38vw" width="1725" height="713" alt="Burning Vertex Web Design & Branding Creative Studio" fetchPriority="high" decoding="async" />
      <motion.img
        whileInView={{ scale: [0, 1] }}
        transition={{ duration: 1, ease: 'easeInOut' }}
        src={images.circle}
        alt="" aria-hidden="true"
        className="overlay_circle"
      />

    </motion.div>

    {<motion.div
      variants={scaleVariants}
      whileInView={scaleVariants.whileInView}
      className="app__header-circles"
    >
      {[images.adobephotoshop, images.reactskill, images.html, images.wordpress, images.vscode].map((circle, index) => (
        <div className="circle-cmp app__flex" key={`circle-${index}`}>
          <img src={circle} alt="" aria-hidden="true" loading="lazy" decoding="async" />
        </div>
      ))}
    </motion.div>}
  </div>
);

export default AppWrap(Header, 'home');