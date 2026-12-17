// Server-side contact form handler.
// The Sanity write token lives ONLY in the Netlify environment variable
// SANITY_WRITE_TOKEN (no REACT_APP_ prefix), so it is never shipped to browsers.
const { createClient } = require('@sanity/client');

const MAX = { name: 100, email: 200, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, { ok: false, error: 'Method not allowed' });
  }

  let data;
  try {
    data = JSON.parse(event.body || '{}');
  } catch (e) {
    return json(400, { ok: false, error: 'Invalid request' });
  }

  // Honeypot: real users never fill this hidden field. Pretend success.
  if (data.company) {
    return json(200, { ok: true });
  }

  const name = String(data.name || '').trim();
  const email = String(data.email || '').trim();
  const message = String(data.message || '').trim();

  if (!name || !email || !message) {
    return json(400, { ok: false, error: 'Name, email and message are required' });
  }
  if (name.length > MAX.name || email.length > MAX.email || message.length > MAX.message) {
    return json(400, { ok: false, error: 'Message too long' });
  }
  if (!EMAIL_RE.test(email)) {
    return json(400, { ok: false, error: 'Email is invalid' });
  }

  const token = process.env.SANITY_WRITE_TOKEN;
  if (!token) {
    console.error('SANITY_WRITE_TOKEN is not configured');
    return json(500, { ok: false, error: 'Contact form is not configured' });
  }

  try {
    const client = createClient({
      projectId: 's7t3sshs',
      dataset: 'production',
      apiVersion: 'v2024-10-01',
      useCdn: false,
      token,
    });
    await client.create({ _type: 'contact', name, email, message });
    return json(200, { ok: true });
  } catch (err) {
    console.error('Sanity create failed:', err && err.message);
    return json(502, { ok: false, error: 'Could not send message, please try again' });
  }
};
