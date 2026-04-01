const {
  getSupabase,
  cors,
  corsError,
  handleOptions,
  verifyAdmin,
} = require('./utils/supabase');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();

  // Verify admin JWT
  try {
    verifyAdmin(event);
  } catch (err) {
    return corsError(err.message, 401);
  }

  const supabase = getSupabase();

  try {
    // GET: list all contracts
    if (event.httpMethod === 'GET') {
      const { data, error } = await supabase
        .from('contracts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching contracts:', error);
        return corsError('Failed to fetch contracts', 500);
      }

      return cors(data);
    }

    // POST: create contract or activate specific contract
    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');

      // Activate specific contract
      if (body.action === 'activate' && body.id) {
        // Deactivate all contracts
        await supabase
          .from('contracts')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .neq('id', 0); // update all

        // Activate the specified one
        const { error: activateError } = await supabase
          .from('contracts')
          .update({ is_active: true, updated_at: new Date().toISOString() })
          .eq('id', body.id);

        if (activateError) {
          console.error('Error activating contract:', activateError);
          return corsError('Failed to activate contract', 500);
        }

        return cors({ success: true });
      }

      // Create new contract
      const { title, content, version } = body;

      if (!title || !content) {
        return corsError('Missing required fields: title, content');
      }

      // Deactivate all existing contracts
      await supabase
        .from('contracts')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .neq('id', 0);

      // Insert new active contract
      const { data, error } = await supabase
        .from('contracts')
        .insert({
          title,
          content,
          version: version || '1.0',
          is_active: true,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating contract:', error);
        return corsError('Failed to create contract', 500);
      }

      return cors(data, 201);
    }

    // PUT: update contract
    if (event.httpMethod === 'PUT') {
      const body = JSON.parse(event.body || '{}');
      const { id, title, content, version } = body;

      if (!id) {
        return corsError('Missing id');
      }

      const updates = { updated_at: new Date().toISOString() };
      if (title !== undefined) updates.title = title;
      if (content !== undefined) updates.content = content;
      if (version !== undefined) updates.version = version;

      const { data, error } = await supabase
        .from('contracts')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating contract:', error);
        return corsError('Failed to update contract', 500);
      }

      return cors(data);
    }

    return corsError('Method not allowed', 405);
  } catch (err) {
    console.error('admin-contracts error:', err);
    return corsError(err.message, 500);
  }
};
