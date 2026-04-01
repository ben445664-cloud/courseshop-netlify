const crypto = require('crypto');
const { getSupabase, cors, corsError, handleOptions } = require('./utils/supabase');

function generateOrderNo() {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD${Date.now()}${rand}`;
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();

  const supabase = getSupabase();

  // GET: fetch order by orderNo
  if (event.httpMethod === 'GET') {
    const params = event.queryStringParameters || {};
    const orderNo = params.orderNo;

    if (!orderNo) {
      return corsError('Missing orderNo parameter');
    }

    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('order_no', orderNo)
        .single();

      if (error || !data) {
        return corsError('Order not found', 404);
      }

      return cors(data);
    } catch (err) {
      console.error('orders GET error:', err);
      return corsError(err.message, 500);
    }
  }

  // POST: create new order
  if (event.httpMethod === 'POST') {
    try {
      const body = JSON.parse(event.body || '{}');
      const {
        coursePlanId,
        planType,
        studentName,
        studentEmail,
        studentPhone,
        studentIdNumber,
        customAmount,
      } = body;

      // Validate required fields
      if (!coursePlanId || !studentName || !studentEmail) {
        return corsError('Missing required fields: coursePlanId, studentName, studentEmail');
      }

      // Fetch course plan
      const { data: plan, error: planError } = await supabase
        .from('course_plans')
        .select('*')
        .eq('id', coursePlanId)
        .eq('is_active', true)
        .single();

      if (planError || !plan) {
        return corsError('Course plan not found or inactive', 404);
      }

      // Fetch active contract
      const { data: contract, error: contractError } = await supabase
        .from('contracts')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (contractError || !contract) {
        return corsError('No active contract found', 404);
      }

      const orderNo = generateOrderNo();
      const amount = customAmount != null ? Number(customAmount) : Number(plan.price);

      // Insert order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          order_no: orderNo,
          course_plan_id: coursePlanId,
          contract_id: contract.id,
          student_name: studentName,
          student_email: studentEmail,
          student_phone: studentPhone || null,
          student_id_number: studentIdNumber || null,
          plan_name: plan.name,
          plan_type: planType || null,
          amount,
          status: 'pending_signature',
        })
        .select()
        .single();

      if (orderError) {
        console.error('Error creating order:', orderError);
        return corsError('Failed to create order', 500);
      }

      // Add audit log
      const clientIp =
        event.headers['x-forwarded-for'] ||
        event.headers['client-ip'] ||
        'unknown';
      const userAgent = event.headers['user-agent'] || 'unknown';

      await supabase.from('order_audit_logs').insert({
        order_id: order.id,
        action: 'order_created',
        detail: JSON.stringify({
          planName: plan.name,
          amount,
          studentName,
          studentEmail,
        }),
        ip_address: clientIp,
        user_agent: userAgent,
      });

      return cors({ orderNo }, 201);
    } catch (err) {
      console.error('orders POST error:', err);
      return corsError(err.message, 500);
    }
  }

  return corsError('Method not allowed', 405);
};
