import React, { useState, useEffect } from 'react';
import { AiFillEye, AiFillGithub } from 'react-icons/ai';
import { motion } from 'framer-motion';

import { AppWrap, MotionWrap } from '../../wrapper';
import { urlFor, client } from '../../client';
import { prerendered } from '../../prerenderedData';
import './Work.scss';

const Work = () => {
  const [works, setWorks] = useState(() => prerendered('works'));
  const [filterWork, setFilterWork] = useState(() => prerendered('works'));
  const [activeFilter, setActiveFilter] = useState('All');
  const [animateCard, setAnimateCard] = useState({ y: 0, opacity: 1 });

useEffect(() => {
  const worksQuery = `*[_type == "works"]{
    title,
    description,
    projectLink,
    codeLink,
    imgUrl,
    tags
  }`;

  client.fetch(worksQuery).then((data) => {
    setWorks(data);
    setFilterWork(data);
  });
}, []);


  const handleWorkFilter = (item) => {
    setActiveFilter(item);
    setAnimateCard([{ y: 100, opacity: 0 }]);

    setTimeout(() => {
      setAnimateCard([{ y: 0, opacity: 1 }]);

      if (item === 'All') {
        setFilterWork(works);
      } else {
        setFilterWork(works.filter((work) => work.tags.includes(item)));
      }
    }, 500);
  };

  return (
    <>
      <h2 className="head-text">Our <span>Clients</span></h2>

      <div className="app__work-filter">
        {['Web Design', 'WordPress', 'Logos/Branding', 'QA Testing', 'Image Restoration', '3D Graphics', 'Live', 'All'].map((item, index) => (
          <div
            key={index}
            onClick={() => handleWorkFilter(item)}
            className={`app__work-filter-item app__flex p-text ${activeFilter === item ? 'item-active' : ''}`}
          >
            {item}
          </div>
        ))}
      </div>

      <motion.div
        animate={animateCard}
        transition={{ duration: 0.5, delayChildren: 0.5 }}
        className="app__work-portfolio"
      >
        {filterWork.map((work, index) => (
          <div className="app__work-item app__flex" key={index}>
            <div
              className="app__work-img app__flex"
            >
              <img className={work.tags && work.tags.includes('Logos/Branding') ? 'app__work-img-contain' : undefined} src={urlFor(work.imgUrl, 800)} srcSet={`${urlFor(work.imgUrl, 400)} 400w, ${urlFor(work.imgUrl, 600)} 600w, ${urlFor(work.imgUrl, 800)} 800w`} sizes="238px" width="800" height="600" alt={work.title} loading="lazy" decoding="async" />

              <motion.div
                whileHover={{ opacity: [0, 1] }}
                transition={{ duration: 0.25, ease: 'easeInOut', staggerChildren: 0.5 }}
                className="app__work-hover app__flex"
              >
                {work.projectLink && (
                <a href={work.projectLink} target="_blank" rel="noreferrer" aria-label={`View ${work.title}`}>

                  <motion.div
                    whileInView={{ scale: [0, 1] }}
                    whileHover={{ scale: [1, 0.90] }}
                    transition={{ duration: 0.25 }}
                    className="app__flex"
                  >
                    <AiFillEye />
                  </motion.div>
                </a>
                )}
                {/*<a href={work.codeLink} target="_blank" rel="noreferrer">
                  <motion.div
                    whileInView={{ scale: [0, 1] }}
                    whileHover={{ scale: [1, 0.90] }}
                    transition={{ duration: 0.25 }}
                    className="app__flex"
                  >
        <AiFillGithub />
                  </motion.div>
        </a>*/}
              </motion.div>
            </div>

            <div className="app__work-content app__flex">
              <h3 className="bold-text">{work.title}</h3>
              <p className="p-text" style={{ marginTop: 10 }}>{work.description}</p>

              <div className="app__work-tag app__flex">
                <p className="p-text">{work.tags[0]}</p>
              </div>
            </div>
          </div>
        ))}
      </motion.div>
    </>
  );
};

export default AppWrap(
  MotionWrap(Work, 'app__works'),
  'clients',
  'app__primarybg',
);
