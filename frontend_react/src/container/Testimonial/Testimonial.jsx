import React, { useState, useEffect, useRef } from 'react';
import { HiChevronLeft, HiChevronRight } from 'react-icons/hi';
import { motion } from 'framer-motion';

import { AppWrap, MotionWrap } from '../../wrapper';
import { urlFor, client } from '../../client';
import { prerendered } from '../../prerenderedData';
import './Testimonial.scss';


const Testimonial = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [testimonials, setTestimonials] = useState(() => prerendered('testimonials'));
  const [brands, setBrands] = useState(() => prerendered('brands'));

  const handleClick = (index) => {
    setCurrentIndex(index);
  };

  const touchStartX = useRef(null);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) < 50) return;
    if (deltaX < 0) {
      handleClick(currentIndex === testimonials.length - 1 ? 0 : currentIndex + 1);
    } else {
      handleClick(currentIndex === 0 ? testimonials.length - 1 : currentIndex - 1);
    }
  };

useEffect(() => {
  const testimonialsQuery = `*[_type == "testimonials"]{
    name,
    company,
    feedback,
    imgurl
  }`;

  const brandsQuery = `*[_type == "brands"]{
    name,
    imgUrl
  }`;

  client.fetch(testimonialsQuery).then((data) => setTestimonials(data));
  client.fetch(brandsQuery).then((data) => setBrands(data));
}, []);
  return (
    <>
      {testimonials.length && (
        <>
          <div className="app__testimonial-item app__flex" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
          <img src={urlFor(testimonials[currentIndex].imgurl, 400)} srcSet={`${urlFor(testimonials[currentIndex].imgurl, 200)} 200w, ${urlFor(testimonials[currentIndex].imgurl, 300)} 300w, ${urlFor(testimonials[currentIndex].imgurl, 400)} 400w`} sizes="(min-width: 2000px) 150px, 100px" width="400" height="400" alt={testimonials[currentIndex].name} loading="lazy" decoding="async" />
            <div className="app__testimonial-content">
              <p className="p-text">{testimonials[currentIndex].feedback}</p>
              <div>
                <h3 className="bold-text">{testimonials[currentIndex].name}</h3>
                <p className="p-text testimonial-company">{testimonials[currentIndex].company}</p>
              </div>
            </div>
          </div>

          <div className="app__testimonial-btns app__flex">
            <div className="app__flex" onClick={() => handleClick(currentIndex === 0 ? testimonials.length - 1 : currentIndex - 1)}>
              <HiChevronLeft />
            </div>

            <div className="app__flex" onClick={() => handleClick(currentIndex === testimonials.length - 1 ? 0 : currentIndex + 1)}>
              <HiChevronRight />
            </div>
          </div>
        </>
      )}

      <div className="app__testimonial-brands app__flex">
        {brands.map((brand) => (
          <motion.div
            whileInView={{ opacity: [0, 1] }}
            transition={{ duration: 0.5, type: 'tween' }}
            key={brand._id}
          >
            <img src={urlFor(brand.imgUrl, 300)} width="300" height="150" alt={brand.name} loading="lazy" decoding="async" />
          </motion.div>
        ))}
      </div>
    </>
  );
};

export default AppWrap(
  MotionWrap(Testimonial, 'app__testimonial'),
  'testimonial',
  'app__primarybg',
);