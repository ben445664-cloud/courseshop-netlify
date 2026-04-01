const crypto = require('crypto');

const ECPAY_MERCHANT_ID = () => process.env.ECPAY_MERCHANT_ID || '2000132';
const ECPAY_HASH_KEY = () => process.env.ECPAY_HASH_KEY || '5294y06JbISpM5x9';
const ECPAY_HASH_IV = () => process.env.ECPAY_HASH_IV || 'v77hoKGq4kWxNNIS';
const ECPAY_PAYMENT_URL = () =>
  process.env.ECPAY_PAYMENT_URL ||
  'https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5';

/**
 * URL encode per ECPay spec (RFC 3986 then lowercase)
 */
function ecpayUrlEncode(str) {
  return encodeURIComponent(str)
    .replace(/%([0-9A-F]{2})/g, (match) => match.toLowerCase())
    .replace(/%20/g, '+')
    .replace(/%21/g, '!')
    .replace(/%28/g, '(')
    .replace(/%29/g, ')')
    .replace(/%2a/g, '*');
}

/**
 * Generate CheckMacValue for ECPay
 */
function generateCheckMacValue(params) {
  const hashKey = ECPAY_HASH_KEY();
  const hashIV = ECPAY_HASH_IV();

  // Sort keys alphabetically
  const sorted = Object.keys(params)
    .filter((k) => k !== 'CheckMacValue')
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));

  // Build raw string
  let raw = `HashKey=${hashKey}`;
  for (const key of sorted) {
    raw += `&${key}=${params[key]}`;
  }
  raw += `&HashIV=${hashIV}`;

  // URL encode
  const encoded = ecpayUrlEncode(raw);

  // SHA256 and uppercase
  return crypto.createHash('sha256').update(encoded).digest('hex').toUpperCase();
}

/**
 * Verify CheckMacValue from ECPay notification
 */
function verifyCheckMacValue(params) {
  const received = params.CheckMacValue;
  if (!received) return false;
  const computed = generateCheckMacValue(params);
  return computed === received;
}

/**
 * Build ECPay form data for checkout
 */
function buildECPayFormData({
  orderNo,
  amount,
  itemName,
  returnUrl,
  clientBackUrl,
  paymentType = 'aio',
  choosePayment = 'Credit',
  installment = 0,
}) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const tradeDate = `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(
    now.getDate()
  )} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  const params = {
    MerchantID: ECPAY_MERCHANT_ID(),
    MerchantTradeNo: orderNo,
    MerchantTradeDate: tradeDate,
    PaymentType: paymentType,
    TotalAmount: String(Math.round(amount)),
    TradeDesc: itemName,
    ItemName: itemName,
    ReturnURL: returnUrl,
    ChoosePayment: choosePayment,
    EncryptType: '1',
  };

  if (clientBackUrl) {
    params.ClientBackURL = clientBackUrl;
  }

  if (installment > 0) {
    params.CreditInstallment = String(installment);
  }

  params.CheckMacValue = generateCheckMacValue(params);

  return {
    params,
    paymentUrl: ECPAY_PAYMENT_URL(),
  };
}

/**
 * Parse ECPay notification from URL-encoded form body
 */
function parseECPayNotify(body) {
  const params = {};
  const pairs = body.split('&');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = decodeURIComponent(pair.slice(0, idx));
    const val = decodeURIComponent(pair.slice(idx + 1));
    params[key] = val;
  }
  return params;
}

module.exports = {
  generateCheckMacValue,
  verifyCheckMacValue,
  buildECPayFormData,
  parseECPayNotify,
  ECPAY_MERCHANT_ID,
  ECPAY_HASH_KEY,
  ECPAY_HASH_IV,
  ECPAY_PAYMENT_URL,
};
