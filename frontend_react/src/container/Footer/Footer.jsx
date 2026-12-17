import React, { useState } from 'react';
import { images } from '../../constants';
import { AppWrap, MotionWrap } from '../../wrapper';
import './Footer.scss';
import { FaWhatsapp } from 'react-icons/fa';




const Footer = () => {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
	const [isFormSubmitted, setIsFormSubmitted] = useState(false);
	const [loading, setLoading] = useState(false);
	const [danger, setDanger] = useState(false);

  const [emailError, setEmailError] = useState('');
	const { name, email, message } = formData;

  const handleChangeInput = (e) => {
		const { name, value } = e.target;
		setFormData({ ...formData, [name]: value });
		setDanger(false);
	};
      
  const handleSubmit = (e) => {
		e.preventDefault();
		setLoading(true);

  		const contact = {
			_type: 'contact',
			name: formData.name,
			email: formData.email,
			message: formData.message,
		};
    
    if (formData.name == '' || formData.message == '' || formData.email == '') {
			setLoading(false);
			setDanger(true);
			return;
		}

		var mailformat = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,4})+$/;

		if (!formData.email.match(mailformat)) {
			setLoading(false);
			setEmailError('Email id is invalid');
			setDanger(true);
			return;
		}

		fetch('/.netlify/functions/contact', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				name: contact.name,
				email: contact.email,
				message: contact.message,
				company: formData.company || '',
			}),
		})
			.then((res) => {
				if (!res.ok) throw new Error('Send failed');
				setLoading(false);
				setIsFormSubmitted(true);
				// Confetti code loads only now, on success, so the
				// initial bundle and page performance are untouched.
				if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
					import('./confetti')
						.then((mod) => mod.default())
						.catch(() => {});
				}
			})
			.catch((err) => {
				console.log(err);
				setLoading(false);
				setDanger(true);
			});
	};

  return (
    <>
     <h2 className="head-text">Contact Us</h2>
     <h2 className="head-text">Let's grab a coffee</h2>

      <div className="app__footer-cards">
        <div className="app__footer-card ">
          <img src={images.email} alt="" aria-hidden="true" loading="lazy" decoding="async" />
          <a href="mailto:hello@burningvertex.com" className="p-text">hello@burningvertex.com</a>
        </div>
        <div className="app__footer-card">
          <img src={images.mobile} alt="" aria-hidden="true" loading="lazy" decoding="async" />
          <FaWhatsapp icon="fa-brands fa-whatsapp" />
          <a href="tel:+31616931592" className="p-text">     +31616931592</a>
        </div>
      </div>
      {!isFormSubmitted ? (
      <form className='app__footer-form app__flex'>
      <div className='app__flex'>
        <input
          className='p-text'
          name='name'
          type='text'
          placeholder='Your Name'
          value={name}
          onChange={handleChangeInput}
          required
        />
      </div>
      <div className='app__flex'>
        <input
          className={`${danger ? 'danger' : 'p-text'}`}
          name='email'
          type='email'
          placeholder='Your Email'
          value={email}
          onChange={handleChangeInput}
          required
        />
        {emailError && danger && (
          <div className='app__flex'>
            <p className='text-danger'>{emailError}</p>
          </div>
          )}
          </div>
          <div>
            <textarea
              name='message'
              value={message}
              onChange={handleChangeInput}
              placeholder='Your Message'
              className='p-text'
              required
            />
          </div>
      
          <input
            type='text'
            name='company'
            value={formData.company || ''}
            onChange={handleChangeInput}
            style={{ display: 'none' }}
            tabIndex='-1'
            autoComplete='off'
            aria-hidden='true'
          />
          <button type='submit' className='p-text' onClick={handleSubmit}>
            {!loading ? 'Send Message' : 'Sending...'}
          </button>
        </form>
      ) : (
        <div className='thankyou' role='status' aria-live='polite'>
          <h3>Message sent — thank you{name ? `, ${name.trim().split(' ')[0]}` : ''}!</h3>
          <p>
            We&apos;ve received your message and will be in touch within one
            working day. Talk soon!
          </p>
        </div>
      )}
          </>
        );
      };

      export default AppWrap(
        MotionWrap(Footer, 'app__footer'),
        'contact',
        'app__whitebg',
      );