// النظام الثالث: ربط شركات التوصيل الجزائرية - MADAR OS

const SHIPPING_PROVIDERS = [
  {
    id: 'yalidine',
    name: 'Yalidine Express',
    badge: 'الأكثر استخداماً',
    color: 'rose',
    idLabel: 'API ID (معرّف ياليدين)',
    tokenLabel: 'API Token (المفتاح السري)',
    prefix: 'YAL'
  },
  {
    id: 'zrexpress',
    name: 'ZR Express',
    badge: 'توصيل سريع',
    color: 'amber',
    idLabel: 'Token (رمز ZR)',
    tokenLabel: 'Key (مفتاح الربط)',
    prefix: 'ZRE'
  },
  {
    id: 'maystro',
    name: 'Maystro Delivery',
    badge: '58 ولاية',
    color: 'sky',
    idLabel: 'Store ID (معرّف المتجر)',
    tokenLabel: 'API Token (رمز الوصول)',
    prefix: 'MYS'
  },
  {
    id: 'anderson',
    name: 'Anderson Logistique',
    badge: 'شحن متكامل',
    color: 'emerald',
    idLabel: 'Client ID (معرّف العميل)',
    tokenLabel: 'API Key (مفتاح API)',
    prefix: 'AND'
  }
];

let shippingState = {
  integrations: {},
  confirmedOrders: []
};

// دالة التشغيل الرئيسية التي يستدعيها dashboard.html
window.initShippingModule = async function () {
  renderShippingShell();
  await Promise.all([fetchShippingIntegrations(), fetchConfirmedOrdersForShipping()]);
};

function renderShippingShell() {
  const container = document.getElementById('view-shipping');
  if (!container) return;

  container.innerHTML = `
    <div class="space-y-6">
      
      <!-- بطاقات شركات التوصيل -->
      <div>
        <div class="flex items-center justify-between mb-4">
          <div>
            <h2 class="text-base font-extrabold text-white">شركات التوصيل الجزائرية</h2>
            <p class="text-xs text-slate-400 mt-0.5">أدخل مفاتيح API لربط متجرك وإرسال الطلبيات المؤكدة تلقائياً دون نسخ ولصق.</p>
          </div>
        </div>

        <div id="shipping-providers-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="col-span-full text-center py-8 text-slate-500 text-sm">جاري تحميل إعدادات شركات التوصيل...</div>
        </div>
      </div>

      <!-- قسم الطلبيات المؤكدة الجاهزة للشحن -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 class="text-sm sm:text-base font-extrabold text-white">الطلبيات المؤكدة الجاهزة للشحن</h3>
            <p class="text-xs text-slate-400 mt-0.5">اختر شركة التوصيل المفعّلة وأرسل الطلبيات بضغطة زر واحدة.</p>
          </div>
          <span id="ready-ship-count" class="self-start sm:self-auto text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">0 طلبية</span>
        </div>

        <div id="confirmed-orders-shipping-list">
          <p class="text-xs text-slate-500 text-center py-6">جاري جلب الطلبيات المؤكدة...</p>
        </div>
      </div>

    </div>
  `;
}

async function fetchShippingIntegrations() {
  const { data, error } = await window.supabaseClient
    .from('shipping_integrations')
    .select('*');

  if (error) {
    console.error('Error fetching shipping integrations:', error);
    return;
  }

  shippingState.integrations = {};
  (data || []).forEach(item => {
    shippingState.integrations[item.provider_name] = item;
  });

  renderProvidersGrid();
}

function renderProvidersGrid() {
  const grid = document.getElementById('shipping-providers-grid');
  if (!grid) return;

  grid.innerHTML = SHIPPING_PROVIDERS.map(provider => {
    const saved = shippingState.integrations[provider.id] || {};
    const isActive = !!saved.is_active;
    const autoSync = !!saved.auto_sync;

    return `
      <div class="bg-[#111827] border ${isActive ? 'border-emerald-500/40' : 'border-slate-800'} rounded-2xl p-5 flex flex-col justify-between transition">
        <div>
          <div class="flex items-start justify-between gap-2 mb-4">
            <div>
              <div class="flex items-center gap-2">
                <h3 class="text-sm sm:text-base font-extrabold text-white">${provider.name}</h3>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">${provider.badge}</span>
              </div>
              <p class="text-[11px] mt-1 ${isActive ? 'text-emerald-400 font-bold' : 'text-slate-500'}">
                ${isActive ? '● متصل ومفعّل' : '○ غير مفعّل'}
              </p>
            </div>
          </div>

          <form onsubmit="saveShippingProvider(event, '${provider.id}')" class="space-y-3">
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">${provider.idLabel}</label>
              <input id="api-id-${provider.id}" type="text" dir="ltr" value="${saved.api_id || ''}" placeholder="أدخل المعرّف هنا..."
                class="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white text-left focus:border-emerald-500 focus:outline-none" />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">${provider.tokenLabel}</label>
              <input id="api-token-${provider.id}" type="password" dir="ltr" value="${saved.api_token || ''}" placeholder="••••••••••••••••"
                class="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white text-left focus:border-emerald-500 focus:outline-none" />
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
              <div class="flex items-center gap-4">
                <label class="inline-flex items-center gap-1.5 cursor-pointer text-xs text-slate-300">
                  <input id="active-${provider.id}" type="checkbox" ${isActive ? 'checked' : ''} class="accent-emerald-500 w-4 h-4 rounded" />
                  <span>تفعيل</span>
                </label>
                <label class="inline-flex items-center gap-1.5 cursor-pointer text-xs text-slate-300">
                  <input id="autosync-${provider.id}" type="checkbox" ${autoSync ? 'checked' : ''} class="accent-cyan-500 w-4 h-4 rounded" />
                  <span>إرسال آلي</span>
                </label>
              </div>

              <button id="save-ship-${provider.id}" type="submit"
                class="px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition">
                حفظ الإعدادات
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }).join('');
}

window.saveShippingProvider = async function (e, providerId) {
  e.preventDefault();
  const btn = document.getElementById(`save-ship-${providerId}`);
  btn.disabled = true;
  btn.textContent = 'جاري الحفظ...';

  const payload = {
    user_id: window.currentUser.id,
    provider_name: providerId,
    api_id: document.getElementById(`api-id-${providerId}`).value.trim(),
    api_token: document.getElementById(`api-token-${providerId}`).value.trim(),
    is_active: document.getElementById(`active-${providerId}`).checked,
    auto_sync: document.getElementById(`autosync-${providerId}`).checked
  };

  const { error } = await window.supabaseClient
    .from('shipping_integrations')
    .upsert([payload], { onConflict: 'user_id,provider_name' });

  btn.disabled = false;
  btn.textContent = 'حفظ الإعدادات';

  if (error) {
    alert('خطأ أثناء حفظ إعدادات التوصيل: ' + error.message);
    return;
  }

  await fetchShippingIntegrations();
  renderConfirmedOrdersForShipping();
};

async function fetchConfirmedOrdersForShipping() {
  const { data, error } = await window.supabaseClient
    .from('orders')
    .select('*')
    .eq('status', 'confirmed')
    .order('created_at', { ascending: false });

  if (error) return;
  shippingState.confirmedOrders = data || [];
  renderConfirmedOrdersForShipping();
}

function renderConfirmedOrdersForShipping() {
  const listEl = document.getElementById('confirmed-orders-shipping-list');
  const countEl = document.getElementById('ready-ship-count');
  if (!listEl || !countEl) return;

  const orders = shippingState.confirmedOrders;
  countEl.textContent = `${orders.length} طلبية`;

  const activeProviders = SHIPPING_PROVIDERS.filter(p => shippingState.integrations[p.id]?.is_active);

  if (orders.length === 0) {
    listEl.innerHTML = `<p class="text-xs text-slate-500 text-center py-6">لا توجد طلبيات مؤكدة حالياً بانتظار الشحن.</p>`;
    return;
  }

  listEl.innerHTML = `
    <div class="overflow-x-auto">
      <table class="w-full text-right text-xs sm:text-sm">
        <thead class="bg-slate-900/80 text-slate-400 border-b border-slate-800">
          <tr>
            <th class="p-3 font-bold">الزبون</th>
            <th class="p-3 font-bold">الولاية</th>
            <th class="p-3 font-bold">المنتج</th>
            <th class="p-3 font-bold">المبلغ</th>
            <th class="p-3 font-bold">شركة التوصيل</th>
            <th class="p-3 font-bold">إجراء</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-800/70">
          ${orders.map(order => `
            <tr class="hover:bg-slate-800/30">
              <td class="p-3 font-bold text-white">${order.customer_name}<div class="text-[11px] text-slate-400 font-mono" dir="ltr">${order.customer_phone}</div></td>
              <td class="p-3 text-slate-300">${order.wilaya_name}</td>
              <td class="p-3 text-slate-300">${order.product_name} (×${order.quantity})</td>
              <td class="p-3 font-bold text-emerald-400">${Number(order.selling_price).toLocaleString()} دج</td>
              <td class="p-3">
                <select id="ship-select-${order.id}" class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none">
                  ${activeProviders.length > 0
                    ? activeProviders.map(p => `<option value="${p.id}">${p.name}</option>`).join('')
                    : SHIPPING_PROVIDERS.map(p => `<option value="${p.id}">${p.name} (تجريبي)</option>`).join('')}
                </select>
              </td>
              <td class="p-3">
                <button onclick="dispatchOrderToShipping('${order.id}')"
                  class="px-3 py-1.5 rounded-lg bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 border border-indigo-500/30 text-xs font-bold transition">
                  🚚 إرسال للشحن
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

window.dispatchOrderToShipping = async function (orderId) {
  const selectEl = document.getElementById(`ship-select-${orderId}`);
  const providerId = selectEl ? selectEl.value : 'yalidine';
  const providerObj = SHIPPING_PROVIDERS.find(p => p.id === providerId) || SHIPPING_PROVIDERS[0];

  // توليد رقم تتبع مؤقت (سيُستبدل برقم التتبع الحقيقي من API الشركة في مرحلة الأتمتة)
  const trackingCode = `${providerObj.prefix}-${Math.floor(100000 + Math.random() * 900000)}`;

  const { error } = await window.supabaseClient
    .from('orders')
    .update({
      status: 'shipped',
      shipping_provider: providerObj.name,
      tracking_number: trackingCode,
      updated_at: new Date().toISOString()
    })
    .eq('id', orderId);

  if (error) {
    alert('فشل إرسال الطلبية للشحن: ' + error.message);
    return;
  }

  alert(`تم إرسال الطلبية بنجاح عبر ${providerObj.name}\nرقم التتبع: ${trackingCode}`);
  await fetchConfirmedOrdersForShipping();
};
