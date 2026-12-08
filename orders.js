// النظام الأول: إدارة الطلبيات (Kanban + Table View) - MADAR OS

const ORDER_STATUSES = [
  { key: 'new', label: 'طلبيات جديدة', color: 'sky', badge: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
  { key: 'confirming', label: 'قيد التأكيد / لم يجب', color: 'amber', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  { key: 'confirmed', label: 'مؤكدة', color: 'emerald', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  { key: 'shipped', label: 'قيد التوصيل', color: 'indigo', badge: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30' },
  { key: 'delivered', label: 'مسلّمة', color: 'teal', badge: 'bg-teal-500/15 text-teal-400 border-teal-500/30' },
  { key: 'returned', label: 'مرتجعة (Retour)', color: 'rose', badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30' }
];

const ALGERIA_WILAYAS = [
  "01 - أدرار", "02 - الشلف", "03 - الأغواط", "04 - أم البواقي", "05 - باتنة", "06 - بجاية",
  "07 - بسكرة", "08 - بشار", "09 - البليدة", "10 - البويرة", "11 - تمنراست", "12 - تبسة",
  "13 - تلمسان", "14 - تيارت", "15 - تيزي وزو", "16 - الجزائر", "17 - الجلفة", "18 - جيجل",
  "19 - سطيف", "20 - سعيدة", "21 - سكيكدة", "22 - سيدي بلعباس", "23 - عنابة", "24 - قالمة",
  "25 - قسنطينة", "26 - المدية", "27 - مستغانم", "28 - المسيلة", "29 - معسكر", "30 - ورقلة",
  "31 - وهران", "32 - البيض", "33 - إليزي", "34 - برج بوعريريج", "35 - بومرداس", "36 - الطارف",
  "37 - تندوف", "38 - تيسمسيلت", "39 - الوادي", "40 - خنشلة", "41 - سوق أهراس", "42 - تيبازة",
  "43 - ميلة", "44 - عين الدفلى", "45 - النعامة", "46 - عين تموشنت", "47 - غرداية", "48 - غليزان",
  "49 - تيميمون", "50 - برج باجي مختار", "51 - أولاد جلال", "52 - بني عباس", "53 - عين صالح",
  "54 - عين قزام", "55 - تقرت", "56 - جانت", "57 - المغير", "58 - المنيعة"
];

let ordersState = {
  list: [],
  viewMode: 'kanban', // 'kanban' | 'table'
  searchQuery: '',
  filterStatus: 'all'
};

// دالة التشغيل الرئيسية التي يستدعيها dashboard.html
window.initOrdersModule = async function () {
  renderOrdersShell();
  await fetchOrders();
};

function renderOrdersShell() {
  const container = document.getElementById('view-orders');
  if (!container) return;

  container.innerHTML = `
    <!-- شريط الأدوات العلوي -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
      <div class="flex flex-wrap items-center gap-2">
        <button onclick="openNewOrderModal()" class="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition shadow-lg shadow-emerald-500/15">
          + إضافة طلبية جديدة
        </button>

        <div class="inline-flex bg-[#111827] border border-slate-800 rounded-xl p-1">
          <button id="btn-view-kanban" onclick="setOrdersViewMode('kanban')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition bg-emerald-500/15 text-emerald-400">
            لوحة Kanban
          </button>
          <button id="btn-view-table" onclick="setOrdersViewMode('table')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition text-slate-400 hover:text-white">
            جدول
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input id="orders-search" type="text" oninput="handleOrdersSearch(this.value)" placeholder="بحث بالاسم، الهاتف، أو المنتج..."
          class="bg-[#111827] border border-slate-800 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 w-full sm:w-56" />
        <select id="orders-filter" onchange="handleOrdersFilter(this.value)"
          class="bg-[#111827] border border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-200 focus:outline-none focus:border-emerald-500">
          <option value="all">كل الحالات</option>
          ${ORDER_STATUSES.map(s => `<option value="${s.key}">${s.label}</option>`).join('')}
        </select>
      </div>
    </div>

    <!-- حاوية عرض الطلبيات -->
    <div id="orders-content">
      <div class="text-center py-12 text-slate-400 text-sm">جاري تحميل الطلبيات...</div>
    </div>

    <!-- نافذة إضافة طلبية جديدة -->
    <div id="new-order-modal" class="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 hidden items-center justify-center p-4">
      <div class="bg-[#111827] border border-slate-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        <div class="flex items-center justify-between mb-5">
          <h3 class="text-base font-extrabold text-white">إضافة طلبية جديدة</h3>
          <button onclick="closeNewOrderModal()" class="text-slate-400 hover:text-white text-lg">✕</button>
        </div>

        <form id="new-order-form" onsubmit="submitNewOrder(event)" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">اسم الزبون *</label>
              <input name="customer_name" required type="text" placeholder="مثال: أمين بن علي"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">رقم الهاتف *</label>
              <input name="customer_phone" required type="tel" dir="ltr" placeholder="0550123456"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white text-left focus:border-emerald-500 focus:outline-none" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">الولاية *</label>
              <select name="wilaya" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none">
                ${ALGERIA_WILAYAS.map(w => `<option value="${w}">${w}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">البلدية</label>
              <input name="commune" type="text" placeholder="مثال: باب الزوار"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-slate-300 mb-1">اسم المنتج *</label>
              <input name="product_name" required type="text" placeholder="مثال: ساعة ذكية Ultra"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">الكمية</label>
              <input name="quantity" type="number" min="1" value="1"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
            </div>
          </div>

          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">سعر البيع (دج) *</label>
              <input name="selling_price" required type="number" min="0" value="3500"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">تكلفة المنتج</label>
              <input name="product_cost" type="number" min="0" value="1500"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">سعر التوصيل</label>
              <input name="shipping_cost" type="number" min="0" value="600"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-300 mb-1">ملاحظات</label>
            <input name="notes" type="text" placeholder="مثال: التوصيل للمكتب / الاتصال مساءً"
              class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeNewOrderModal()" class="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-800">إلغاء</button>
            <button id="save-order-btn" type="submit" class="px-5 py-2.5 rounded-xl text-xs font-extrabold text-slate-950 bg-emerald-500 hover:bg-emerald-400 transition">حفظ الطلبية</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

async function fetchOrders() {
  const { data, error } = await window.supabaseClient
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching orders:', error);
    document.getElementById('orders-content').innerHTML =
      `<div class="p-6 text-center text-red-400 bg-red-500/10 border border-red-500/20 rounded-2xl text-sm">حدث خطأ أثناء جلب الطلبيات: ${error.message}</div>`;
    return;
  }

  ordersState.list = data || [];
  renderOrdersContent();
}

function getFilteredOrders() {
  return ordersState.list.filter(order => {
    const matchesStatus = ordersState.filterStatus === 'all' || order.status === ordersState.filterStatus;
    const q = ordersState.searchQuery.toLowerCase();
    const matchesSearch = !q ||
      (order.customer_name || '').toLowerCase().includes(q) ||
      (order.customer_phone || '').includes(q) ||
      (order.product_name || '').toLowerCase().includes(q) ||
      (order.wilaya_name || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });
}

function renderOrdersContent() {
  const container = document.getElementById('orders-content');
  if (!container) return;

  const filtered = getFilteredOrders();

  if (ordersState.viewMode === 'kanban') {
    container.innerHTML = `
      <div class="flex gap-4 overflow-x-auto pb-4">
        ${ORDER_STATUSES.map(statusObj => {
          const colOrders = filtered.filter(o => o.status === statusObj.key);
          return `
            <div class="min-w-[290px] max-w-[290px] bg-[#0f1623] border border-slate-800/90 rounded-2xl flex flex-col max-h-[72vh]">
              <div class="p-3.5 border-b border-slate-800 flex items-center justify-between">
                <span class="text-xs font-extrabold px-2.5 py-1 rounded-lg border ${statusObj.badge}">${statusObj.label}</span>
                <span class="text-xs font-bold text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-full">${colOrders.length}</span>
              </div>
              <div class="p-3 space-y-3 overflow-y-auto flex-1">
                ${colOrders.length === 0
                  ? `<p class="text-center text-xs text-slate-600 py-8">لا توجد طلبيات</p>`
                  : colOrders.map(order => renderOrderCard(order)).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    container.innerHTML = `
      <div class="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-right text-xs sm:text-sm">
            <thead class="bg-slate-900/90 text-slate-400 border-b border-slate-800">
              <tr>
                <th class="p-3.5 font-bold">الزبون</th>
                <th class="p-3.5 font-bold">الهاتف</th>
                <th class="p-3.5 font-bold">الولاية</th>
                <th class="p-3.5 font-bold">المنتج</th>
                <th class="p-3.5 font-bold">السعر</th>
                <th class="p-3.5 font-bold">الحالة</th>
                <th class="p-3.5 font-bold">إجراءات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/70">
              ${filtered.length === 0
                ? `<tr><td colspan="7" class="p-8 text-center text-slate-500">لا توجد طلبيات مطابقة للبحث.</td></tr>`
                : filtered.map(order => `
                  <tr class="hover:bg-slate-800/30 transition">
                    <td class="p-3.5 font-bold text-white">${order.customer_name}</td>
                    <td class="p-3.5 text-slate-300 font-mono" dir="ltr">${order.customer_phone}</td>
                    <td class="p-3.5 text-slate-300">${order.wilaya_name}</td>
                    <td class="p-3.5 text-slate-300">${order.product_name} (×${order.quantity})</td>
                    <td class="p-3.5 font-bold text-emerald-400">${Number(order.selling_price).toLocaleString()} دج</td>
                    <td class="p-3.5">
                      <select onchange="updateOrderStatus('${order.id}', this.value)"
                        class="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white focus:border-emerald-500 focus:outline-none">
                        ${ORDER_STATUSES.map(s => `<option value="${s.key}" ${order.status === s.key ? 'selected' : ''}>${s.label}</option>`).join('')}
                      </select>
                    </td>
                    <td class="p-3.5 flex items-center gap-2">
                      <a href="https://wa.me/213${order.customer_phone.replace(/^0/, '')}" target="_blank" class="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-xs font-bold">واتساب</a>
                      <button onclick="deleteOrder('${order.id}')" class="px-2.5 py-1 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-bold">حذف</button>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
}

function renderOrderCard(order) {
  const cleanPhone = (order.customer_phone || '').replace(/^0/, '');
  return `
    <div class="bg-[#151e30] border border-slate-800 hover:border-slate-700 rounded-xl p-3.5 space-y-2.5 transition">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h4 class="text-sm font-bold text-white">${order.customer_name}</h4>
          <p class="text-xs text-slate-400 font-mono mt-0.5" dir="ltr">${order.customer_phone}</p>
        </div>
        <span class="text-xs font-extrabold text-emerald-400 whitespace-nowrap">${Number(order.selling_price).toLocaleString()} دج</span>
      </div>

      <div class="text-xs text-slate-300 bg-slate-900/70 rounded-lg p-2 space-y-1">
        <p class="truncate">📦 ${order.product_name} <span class="text-slate-400">(×${order.quantity})</span></p>
        <p class="truncate text-slate-400">📍 ${order.wilaya_name}${order.commune ? ' - ' + order.commune : ''}</p>
      </div>

      <div class="pt-1 flex items-center justify-between gap-2">
        <select onchange="updateOrderStatus('${order.id}', this.value)"
          class="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-200 focus:border-emerald-500 focus:outline-none">
          ${ORDER_STATUSES.map(s => `<option value="${s.key}" ${order.status === s.key ? 'selected' : ''}>${s.label}</option>`).join('')}
        </select>

        <a href="https://wa.me/213${cleanPhone}" target="_blank" title="مراسلة عبر واتساب"
          class="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-xs">💬</a>
        <button onclick="deleteOrder('${order.id}')" title="حذف الطلبية"
          class="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs">🗑️</button>
      </div>
    </div>
  `;
}

// دوال التفاعل
window.setOrdersViewMode = function (mode) {
  ordersState.viewMode = mode;
  const btnKanban = document.getElementById('btn-view-kanban');
  const btnTable = document.getElementById('btn-view-table');
  if (mode === 'kanban') {
    btnKanban.className = 'px-3 py-1.5 rounded-lg text-xs font-bold transition bg-emerald-500/15 text-emerald-400';
    btnTable.className = 'px-3 py-1.5 rounded-lg text-xs font-bold transition text-slate-400 hover:text-white';
  } else {
    btnTable.className = 'px-3 py-1.5 rounded-lg text-xs font-bold transition bg-emerald-500/15 text-emerald-400';
    btnKanban.className = 'px-3 py-1.5 rounded-lg text-xs font-bold transition text-slate-400 hover:text-white';
  }
  renderOrdersContent();
};

window.handleOrdersSearch = function (val) {
  ordersState.searchQuery = val.trim();
  renderOrdersContent();
};

window.handleOrdersFilter = function (val) {
  ordersState.filterStatus = val;
  renderOrdersContent();
};

window.openNewOrderModal = function () {
  const modal = document.getElementById('new-order-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
};

window.closeNewOrderModal = function () {
  const modal = document.getElementById('new-order-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.getElementById('new-order-form').reset();
};

window.submitNewOrder = async function (e) {
  e.preventDefault();
  const btn = document.getElementById('save-order-btn');
  btn.disabled = true;
  btn.textContent = 'جاري الحفظ...';

  const formData = new FormData(e.target);
  const wilayaFull = formData.get('wilaya');
  const [wCode, wName] = wilayaFull.split(' - ');

  const newOrder = {
    user_id: window.currentUser.id,
    customer_name: formData.get('customer_name').trim(),
    customer_phone: formData.get('customer_phone').trim(),
    wilaya_code: parseInt(wCode, 10) || 16,
    wilaya_name: wName || wilayaFull,
    commune: (formData.get('commune') || '').trim(),
    product_name: formData.get('product_name').trim(),
    quantity: parseInt(formData.get('quantity'), 10) || 1,
    selling_price: parseFloat(formData.get('selling_price')) || 0,
    product_cost: parseFloat(formData.get('product_cost')) || 0,
    shipping_cost: parseFloat(formData.get('shipping_cost')) || 0,
    notes: (formData.get('notes') || '').trim(),
    status: 'new'
  };

  const { error } = await window.supabaseClient.from('orders').insert([newOrder]);

  btn.disabled = false;
  btn.textContent = 'حفظ الطلبية';

  if (error) {
    alert('خطأ أثناء حفظ الطلبية: ' + error.message);
    return;
  }

  closeNewOrderModal();
  await fetchOrders();
};

window.updateOrderStatus = async function (orderId, newStatus) {
  const { error } = await window.supabaseClient
    .from('orders')
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq('id', orderId);

  if (error) {
    alert('فشل تحديث الحالة: ' + error.message);
    return;
  }

  const target = ordersState.list.find(o => o.id === orderId);
  if (target) target.status = newStatus;
  renderOrdersContent();
};

window.deleteOrder = async function (orderId) {
  if (!confirm('هل أنت متأكد من حذف هذه الطلبية؟')) return;

  const { error } = await window.supabaseClient.from('orders').delete().eq('id', orderId);
  if (error) {
    alert('فشل الحذف: ' + error.message);
    return;
  }

  ordersState.list = ordersState.list.filter(o => o.id !== orderId);
  renderOrdersContent();
};
