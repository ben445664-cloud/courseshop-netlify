const { getSupabase, cors, corsError, handleOptions } = require('./utils/supabase');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();

  if (event.httpMethod !== 'POST') {
    return corsError('Method not allowed', 405);
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { orderNo, signatureBase64 } = body;

    if (!orderNo || !signatureBase64) {
      return corsError('Missing required fields: orderNo, signatureBase64');
    }

    const supabase = getSupabase();

    // Verify order exists
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id')
      .eq('order_no', orderNo)
      .single();

    if (orderError || !order) {
      return corsError('Order not found', 404);
    }

    // Decode base64 (strip data:image/png;base64, prefix if present)
    const base64Data = signatureBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    const fileName = `${orderNo}_${Date.now()}.png`;
    const filePath = `signatures/${fileName}`;

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('signatures')
      .upload(filePath, buffer, {
        contentType: 'image/png',
        upsert: true,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return corsError('Failed to upload signature', 500);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('signatures')
      .getPublicUrl(filePath);

    return cors({
      url: urlData.publicUrl,
      key: filePath,
    });
  } catch (err) {
    console.error('signatures error:', err);
    return corsError(err.message, 500);
  }
};
