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
  const params = event.queryStringParameters || {};

  try {
    // GET: list orders or get single order detail
    if (event.httpMethod === 'GET') {
      if (params.action === 'detail' && params.id) {
        // Get single order with audit logs
        const { data: order, error: orderError } = await supabase
          .from('orders')
          .select('*')
          .eq('id', params.id)
          .single();

        if (orderError || !order) {
          return corsError('Order not found', 404);
        }

        const { data: auditLogs, error: logsError } = await supabase
          .from('order_audit_logs')
          .select('*')
          .eq('order_id', order.id)
          .order('created_at', { ascending: false });

        return cors({
          ...order,
          audit_logs: logsError ? [] : auditLogs,
        });
      }

      // List all orders
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching orders:', error);
        return corsError('Failed to fetch orders', 500);
      }

      return cors(data);
    }

    // POST: confirm payment
    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');

      // Support action-based routing; default to confirm for backward compatibility
      const action = body.action || 'confirm';

      if (action === 'confirm') {
        const orderId = body.orderId;
        if (!orderId) {
          return corsError('Missing orderId');
        }

        const { data: order, error: findError } = await supabase
          .from('orders')
          .select('*')
          .eq('id', orderId)
          .single();

        if (findError || !order) {
          return corsError('Order not found', 404);
        }

        const now = new Date().toISOString();

        const { error: updateError } = await supabase
          .from('orders')
          .update({
            status: 'paid',
            paid_at: now,
            updated_at: now,
          })
          .eq('id', orderId);

        if (updateError) {
          console.error('Error updating order:', updateError);
          return corsError('Failed to confirm payment', 500);
        }

        // Audit log
        await supabase.from('order_audit_logs').insert({
          order_id: orderId,
          action: 'admin_confirm_payment',
          detail: JSON.stringify({
            previousStatus: order.status,
            confirmedAt: now,
          }),
          ip_address:
            event.headers['x-forwarded-for'] ||
            event.headers['client-ip'] ||
            'unknown',
          user_agent: event.headers['user-agent'] || 'admin',
        });

        return cors({ success: true });
      }

      return corsError('Unknown action: ' + action, 400);
    }

    // DELETE: delete order and its audit logs
    if (event.httpMethod === 'DELETE') {
      const id = params.id;
      if (!id) {
        return corsError('Missing id parameter');
      }

      // Delete audit logs first (foreign key dependency)
      await supabase
        .from('order_audit_logs')
        .delete()
        .eq('order_id', id);

      const { error: deleteError } = await supabase
        .from('orders')
        .delete()
        .eq('id', id);

      if (deleteError) {
        console.error('Error deleting order:', deleteError);
        return corsError('Failed to delete order', 500);
      }

      return cors({ success: true });
    }

    return corsError('Method not allowed', 405);
  } catch (err) {
    console.error('admin-orders error:', err);
    return corsError(err.message, 500);
  }
};
