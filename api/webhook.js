export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const { uid } = req.query;
  if (!uid) return res.status(400).json({ error: 'Missing uid' });

  const rawUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!rawUrl || !serviceKey) {
    return res.status(500).json({
      error: 'Missing env vars',
      hasUrl: Boolean(rawUrl),
      hasKey: Boolean(serviceKey)
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});

    const newOrder = {
      user_id: String(uid).trim(),
      customer_name: String(body.customer_name || body.name || 'زبون جديد').trim(),
      customer_phone: String(body.customer_phone || body.phone || '0550000000').trim(),
      wilaya_code: parseInt(body.wilaya_code, 10) || 16,
      wilaya_name: String(body.wilaya_name || body.wilaya || 'الجزائر').trim(),
      commune: String(body.commune || '').trim(),
      product_name: String(body.product_name || body.product || 'منتج').trim(),
      quantity: parseInt(body.quantity, 10) || 1,
      selling_price: parseFloat(body.selling_price || body.price) || 0,
      product_cost: parseFloat(body.product_cost) || 0,
      shipping_cost: parseFloat(body.shipping_cost) || 600,
      notes: String(body.notes || 'Webhook test').trim(),
      status: 'new'
    };

    const endpoint = `${rawUrl}/rest/v1/orders`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(newOrder)
    });

    const text = await response.text();
    if (!response.ok) {
      return res.status(response.status).json({
        error: 'Supabase rejected request',
        endpoint,
        details: text
      });
    }

    const inserted = JSON.parse(text);
    return res.status(200).json({
      success: true,
      order_id: inserted[0]?.id
    });
  } catch (err) {
    return res.status(500).json({
      error: 'Webhook fetch error',
      message: err.message,
      cause: err.cause ? String(err.cause) : null
    });
  }
}
