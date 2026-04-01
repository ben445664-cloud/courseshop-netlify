const { getSupabase, cors, corsError, handleOptions } = require('./utils/supabase');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();

  if (event.httpMethod !== 'GET') {
    return corsError('Method not allowed', 405);
  }

  try {
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from('course_plans')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('Error fetching plans:', error);
      return corsError('Failed to fetch plans', 500);
    }

    return cors(data);
  } catch (err) {
    console.error('plans error:', err);
    return corsError(err.message, 500);
  }
};
