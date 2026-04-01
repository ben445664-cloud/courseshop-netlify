const { getSupabase, cors, corsError, handleOptions } = require('./utils/supabase');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();

  if (event.httpMethod !== 'GET') {
    return corsError('Method not allowed', 405);
  }

  try {
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from('contracts')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      console.error('Error fetching contract:', error);
      return corsError('Failed to fetch contract', 500);
    }

    return cors(data);
  } catch (err) {
    console.error('contracts error:', err);
    return corsError(err.message, 500);
  }
};
