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
    // GET: list all plans (including inactive)
    if (event.httpMethod === 'GET') {
      const { data, error } = await supabase
        .from('course_plans')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) {
        console.error('Error fetching plans:', error);
        return corsError('Failed to fetch plans', 500);
      }

      return cors(data);
    }

    // POST: create new plan
    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const {
        name,
        description,
        price,
        originalPrice,
        features,
        durationMonths,
        isActive,
        sortOrder,
      } = body;

      if (!name || price == null) {
        return corsError('Missing required fields: name, price');
      }

      const { data, error } = await supabase
        .from('course_plans')
        .insert({
          name,
          description: description || null,
          price: Number(price),
          original_price: originalPrice != null ? Number(originalPrice) : null,
          features: features || null,
          duration_months: durationMonths != null ? Number(durationMonths) : null,
          is_active: isActive !== undefined ? isActive : true,
          sort_order: sortOrder != null ? Number(sortOrder) : 0,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating plan:', error);
        return corsError('Failed to create plan', 500);
      }

      return cors(data, 201);
    }

    // PUT: update plan
    if (event.httpMethod === 'PUT') {
      const body = JSON.parse(event.body || '{}');
      const { id } = body;

      if (!id) {
        return corsError('Missing id');
      }

      const updates = { updated_at: new Date().toISOString() };

      if (body.name !== undefined) updates.name = body.name;
      if (body.description !== undefined) updates.description = body.description;
      if (body.price !== undefined) updates.price = Number(body.price);
      if (body.originalPrice !== undefined)
        updates.original_price =
          body.originalPrice != null ? Number(body.originalPrice) : null;
      if (body.features !== undefined) updates.features = body.features;
      if (body.durationMonths !== undefined)
        updates.duration_months =
          body.durationMonths != null ? Number(body.durationMonths) : null;
      if (body.isActive !== undefined) updates.is_active = body.isActive;
      if (body.sortOrder !== undefined)
        updates.sort_order = Number(body.sortOrder);

      const { data, error } = await supabase
        .from('course_plans')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating plan:', error);
        return corsError('Failed to update plan', 500);
      }

      return cors(data);
    }

    return corsError('Method not allowed', 405);
  } catch (err) {
    console.error('admin-plans error:', err);
    return corsError(err.message, 500);
  }
};
