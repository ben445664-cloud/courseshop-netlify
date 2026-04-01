const { getSupabase, cors, corsError, handleOptions } = require('./utils/supabase');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();

  if (event.httpMethod !== 'POST') {
    return corsError('Method not allowed', 405);
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { orderNo, signatureImageUrl, signatureImageKey, screenResolution } = body;

    if (!orderNo || !signatureImageUrl || !signatureImageKey) {
      return corsError(
        'Missing required fields: orderNo, signatureImageUrl, signatureImageKey'
      );
    }

    const supabase = getSupabase();

    // Verify order exists and status is pending_signature
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('order_no', orderNo)
      .single();

    if (orderError || !order) {
      return corsError('Order not found', 404);
    }

    if (order.status !== 'pending_signature') {
      return corsError(
        `Order status is "${order.status}", expected "pending_signature"`,
        400
      );
    }

    const now = new Date().toISOString();

    // Update order
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        signature_image_url: signatureImageUrl,
        signature_image_key: signatureImageKey,
        signed_at: now,
        status: 'pending_payment',
        updated_at: now,
      })
      .eq('id', order.id);

    if (updateError) {
      console.error('Error updating order:', updateError);
      return corsError('Failed to update order', 500);
    }

    // Add audit log
    const clientIp =
      event.headers['x-forwarded-for'] ||
      event.headers['client-ip'] ||
      'unknown';
    const userAgent = event.headers['user-agent'] || 'unknown';

    await supabase.from('order_audit_logs').insert({
      order_id: order.id,
      action: 'contract_signed',
      detail: JSON.stringify({
        signatureImageUrl,
        signatureImageKey,
        screenResolution: screenResolution || 'unknown',
        signedAt: now,
      }),
      ip_address: clientIp,
      user_agent: userAgent,
    });

    return cors({ success: true, status: 'pending_payment' });
  } catch (err) {
    console.error('submit-signature error:', err);
    return corsError(err.message, 500);
  }
};
