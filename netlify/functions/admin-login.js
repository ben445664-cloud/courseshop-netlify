const jwt = require('jsonwebtoken');
const { cors, corsError, handleOptions } = require('./utils/supabase');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();

  if (event.httpMethod !== 'POST') {
    return corsError('Method not allowed', 405);
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { password } = body;

    if (!password) {
      return corsError('Missing password');
    }

    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) {
      console.error('ADMIN_PASSWORD not configured');
      return corsError('Server configuration error', 500);
    }

    if (password !== adminPassword) {
      return corsError('Invalid password', 401);
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error('JWT_SECRET not configured');
      return corsError('Server configuration error', 500);
    }

    const token = jwt.sign(
      { role: 'admin', name: '管理員' },
      secret,
      { expiresIn: '24h' }
    );

    return cors({ token });
  } catch (err) {
    console.error('admin-login error:', err);
    return corsError(err.message, 500);
  }
};
