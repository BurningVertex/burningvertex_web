import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AppWrap, MotionWrap } from '../../wrapper';
import './About.scss';
import { urlFor, client } from '../../client';
import { prerendered } from '../../prerenderedData';

const About = () => {
  const [abouts, setAbouts] = useState(() => prerendered('abouts'));

  useEffect(() => {
  const query = `*[_type == "abouts"]{
    title,
    description,
    imgUrl
  }`;

  client.fetch(query).then((data) => {
    setAbouts(data);
  });
}, []);


  return (
    <>
      <h2 className="head-text">Create <span>Something Amazing</span> <br />With  <span>Us</span></h2>

      <div className="app__profiles">
        {abouts.map((about, index) => (
          <motion.div
            whileInView={{ opacity: 1 }}
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.5, type: 'tween' }}
            className="app__profile-item"
            key={about.title + index}
          >
            <img src={urlFor(about.imgUrl, 800)} srcSet={`${urlFor(about.imgUrl, 400)} 400w, ${urlFor(about.imgUrl, 600)} 600w, ${urlFor(about.imgUrl, 800)} 800w`} sizes="190px" width="800" height="600" alt={about.title} loading="lazy" decoding="async" />
            <h3 className="bold-text" style={{ marginTop: 20 }}>{about.title}</h3>
            <p className="p-text" style={{ marginTop: 10 }}>{about.description}</p>
          </motion.div>
        ))}
      </div>
    </>
  );
};

export default AppWrap(
  MotionWrap(About, 'app__about'),
  'services',
  'app__whitebg',
);