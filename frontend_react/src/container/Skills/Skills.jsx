import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Tooltip as ReactTooltip } from "react-tooltip";
import "react-tooltip/dist/react-tooltip.css";
import { useMediaQuery } from "react-responsive";

import "./Skills.scss";
import { urlFor, client } from "../../client";
import { prerendered } from "../../prerenderedData";
import { AppWrap, MotionWrap } from "../../wrapper";

const Skills = () => {
  const [experiences, setExperiences] = useState(() => prerendered('experiences'));
  const [skills, setSkills] = useState(() => prerendered('skills'));
  const isMobile = useMediaQuery({ query: "(max-width:700px)" });

 useEffect(() => {
  const experiencesQuery = `*[_type == "experiences"] | order(year desc){
    year,
    works[]{
      name,
      company,
      desc
    }
  }`;

  const skillsQuery = `*[_type == "skills"]{
    name,
    bgColor,
    icon
  }`;

  client.fetch(experiencesQuery).then((data) => setExperiences(data));
  client.fetch(skillsQuery).then((data) => setSkills(data));
}, []);
  return (
    <>
      <h2 className="head-text">Things <span>We Know</span> <br />And Did  <span>Previously</span></h2>
      <div className="app__skills-container">
        <motion.div className="app__skills-list">
          {skills?.map((skill) => (
            <motion.div
              whileInView={{ opacity: [0, 1] }}
              transition={{ duration: 0.25 }}
              className="app__skills-item app__flex"
              key={skill.name}
            >
              <div
                className="app__flex"
                style={{ backgroundColor: skill.bgColor }}
              >
                <img src={urlFor(skill.icon, 200)} srcSet={`${urlFor(skill.icon, 128)} 128w, ${urlFor(skill.icon, 200)} 200w`} sizes="(min-width: 2000px) 90px, (max-width: 450px) 42px, 54px" width="200" height="200" alt={skill.name} loading="lazy" decoding="async" />
              </div>
              <p className="p-text">{skill.name}</p>
            </motion.div>
          ))}
        </motion.div>
        <motion.div className="app__skills-exp">
          {experiences?.map((experience) => (
            <motion.div className="app__skills-exp-item" key={experience.year}>
              <div className="app__skills-exp-year">
                <p className="bold-text">{experience.year}</p>
              </div>
              <motion.div className="app__skills-exp-works">
                {experience.works?.map((work) => (
                  <div className="app__skills-tooltip" key={work.name}>
                    <motion.div
                      whileInView={{ opacity: [0, 1] }}
                      transition={{ duration: 0.25 }}
                      data-tooltip-id={work.name}
                      className="app__skills-exp-work"
                    >
                      <h3 className="bold-text">{work.name}</h3>
                      <p className="p-text">{work.company}</p>
                    </motion.div>
                    <ReactTooltip
                      id={work.name}
                      place={isMobile ? "top" : "right"}
                      className="skills-tooltip"
                    >
                      {work.desc}
                    </ReactTooltip>
                  </div>
                ))}
              </motion.div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </>
  );
};

export default AppWrap(
  MotionWrap(Skills, "app__skills"),
  "skills",
  "app__whitebg"
);