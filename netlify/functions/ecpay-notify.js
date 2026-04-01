const { getSupabase } = require('./utils/supabase');
const { parseECPayNotify, verifyCheckMacValue } = require('./utils/ecpay');

exports.handler = async (event) => {
  // ECPay sends POST with application/x-www-form-urlencoded
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: '0|Method not allowed',
    };
  }

  try {
    const body = event.body || '';
    const params = parseECPayNotify(body);

    console.log('ECPay notify received:', JSON.stringify(params));

    // Verify CheckMacValue
    if (!verifyCheckMacValue(params)) {
      console.error('ECPay CheckMacValue verification failed');
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'text/plain' },
        body: '0|CheckMacValue verification failed',
      };
    }

    const supabase = getSupabase();
    const merchantTradeNo = params.MerchantTradeNo;
    const rtnCode = params.RtnCode;

    // Find order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('order_no', merchantTradeNo)
      .single();

    if (orderError || !order) {
      console.error('Order not found:', merchantTradeNo);
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'text/plain' },
        body: '0|Order not found',
      };
    }

    const now = new Date().toISOString();

    if (rtnCode === '1') {
      // Payment successful
      const { error: updateError } = await supabase
        .from('orders')
        .update({
          status: 'paid',
          ecpay_trade_no: params.TradeNo || null,
          ecpay_payment_type: params.PaymentType || null,
          paid_at: now,
          updated_at: now,
        })
        .eq('id', order.id);

      if (updateError) {
        console.error('Error updating order:', updateError);
      }

      // Audit log
      await supabase.from('order_audit_logs').insert({
        order_id: order.id,
        action: 'payment_success',
        detail: JSON.stringify({
          rtnCode,
          tradeNo: params.TradeNo,
          paymentType: params.PaymentType,
          tradeAmt: params.TradeAmt,
          paymentDate: params.PaymentDate,
        }),
        ip_address:
          event.headers['x-forwarded-for'] ||
          event.headers['client-ip'] ||
          'unknown',
        user_agent: event.headers['user-agent'] || 'ecpay-server',
      });
    } else {
      // Payment failed
      await supabase.from('order_audit_logs').insert({
        order_id: order.id,
        action: 'payment_failed',
        detail: JSON.stringify({
          rtnCode,
          rtnMsg: params.RtnMsg,
          tradeNo: params.TradeNo,
        }),
        ip_address:
          event.headers['x-forwarded-for'] ||
          event.headers['client-ip'] ||
          'unknown',
        user_agent: event.headers['user-agent'] || 'ecpay-server',
      });
    }

    // ECPay expects "1|OK" for successful receipt
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'text/plain' },
      body: '1|OK',
    };
  } catch (err) {
    console.error('ecpay-notify error:', err);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'text/plain' },
      body: '0|Server error',
    };
  }
};
