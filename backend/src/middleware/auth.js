const supabase = require('../db/supabaseClient');

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Missing auth token' } });
  }
  const token = authHeader.split(' ')[1];
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid token' } });
    }
    const { data: agent, error: agentError } = await supabase
      .from('agents').select('id, full_name, email, role, status').eq('id', user.id).single();
    if (agentError || !agent) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Agent account not found' } });
    }
    req.user = { ...user, ...agent };
    next();
  } catch (err) {
    console.error('[auth] Error:', err.message);
    res.status(500).json({ success: false, error: { code: 'AUTH_ERROR', message: 'Authentication failed' } });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: `Requires role: ${roles.join(' or ')}` } });
    }
    next();
  };
}

module.exports = { authMiddleware, requireRole };
