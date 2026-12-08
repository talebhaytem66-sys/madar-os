// محرك الأتمتة: استقبال الطلبيات تلقائياً عبر Webhook - MADAR OS

export default async function handler(req, res) {
  // السماح بالاتصال من أي منصة خارجية (CORS)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
  }

  const { uid } = req.query;
  if (!uid) {
    return res.status(400).json({ error: 'Missing store uid in Webhook URL.' });
  }

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return res.status(500).json({ error: 'Server environment variables not configured.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});

    // استخراج ذكي للبيانات يدعم YouCan و Shopify و Google Sheets والطلبات المخصصة
    const customerName =
      body.customer_name ||
      body.name ||
      (body.customer ? `${body.customer.first_name || ''} ${body.customer.last_name || ''}`.trim() : '') ||
      (body.billing ? `${body.billing.first_name || ''} ${body.billing.last_name || ''}`.trim() : '') ||
      'زبون جديد';

    const customerPhone =
      body.customer_phone ||
      body.phone ||
      body.customer?.phone ||
      body.billing?.phone ||
      body.shipping_address?.phone ||
      '0000000000';

    const wilayaName =
      body.wilaya_name ||
      body.wilaya ||
      body.city ||
      body.shipping_address?.province ||
      body.shipping_address?.city ||
      body.billing?.state ||
      'الجزائر';

    const wilayaCode = parseInt(body.wilaya_code, 10) || 16;

    const commune =
      body.commune ||
      body.shipping_address?.city ||
      body.billing?.city ||
      '';

    const productName =
      body.product_name ||
      body.product ||
      body.line_items?.[0]?.title ||
      body.line_items?.[0]?.name ||
      body.variants?.[0]?.product?.name ||
      'منتج من المتجر';

    const quantity =
      parseInt(body.quantity || body.line_items?.[0]?.quantity, 10) || 1;

    const sellingPrice =
      parseFloat(body.selling_price || body.price || body.total_price || body.total) || 0;

    const shippingCost = parseFloat(body.shipping_cost) || 600;
    const productCost = parseFloat(body.product_cost) || 0;
    const notes = body.notes || body.note || 'طلبية واردة تلقائياً عبر Webhook';

    const newOrder = {
      user_id: uid,
      customer_name: String(customerName).trim(),
      customer_phone: String(customerPhone).trim(),
      wilaya_code: wilayaCode,
      wilaya_name: String(wilayaName).trim(),
      commune: String(commune).trim(),
      product_name: String(productName).trim(),
      quantity,
      selling_price: sellingPrice,
      product_cost: productCost,
      shipping_cost: shippingCost,
      notes: String(notes).trim(),
      status: 'new'
    };

    // إدخال الطلبية مباشرة في Supabase عبر REST API
    const response = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(newOrder)
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(500).json({ error: 'Supabase insert failed', details: errText });
    }

    const inserted = await response.json();
    return res.status(200).json({
      success: true,
      message: 'تم استقبال الطلبية وإضافتها إلى مدار OS بنجاح',
      order_id: inserted[0]?.id
    });

  } catch (err) {
    return res.status(500).json({ error: 'Webhook processing error', details: err.message });
  }
}
