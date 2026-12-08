// النظام الرابع: التحليلات المالية وحساب الأرباح والمرتجعات حسب الولاية - MADAR OS

let analyticsState = {
  orders: [],
  sortBy: 'return_rate' // 'return_rate' | 'profit' | 'total'
};

// دالة التشغيل الرئيسية التي يستدعيها dashboard.html
window.initAnalyticsModule = async function () {
  renderAnalyticsShell();
  await fetchAnalyticsData();
};

function renderAnalyticsShell() {
  const container = document.getElementById('view-analytics');
  if (!container) return;

  container.innerHTML = `
    <div class="space-y-6">
      
      <!-- بطاقات المؤشرات الرئيسية (KPIs) -->
      <div id="analytics-kpis" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 animate-pulse h-28"></div>
        <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 animate-pulse h-28"></div>
        <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 animate-pulse h-28"></div>
        <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 animate-pulse h-28"></div>
      </div>

      <!-- جدول تحليل الأرباح والمرتجعات حسب الولاية -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 class="text-base font-extrabold text-white">تحليل الأداء والمرتجعات حسب الولاية</h3>
            <p class="text-xs text-slate-400 mt-0.5">اكتشف الولايات الأكثر ربحية والولايات ذات نسب المرتجعات المرتفعة لاتخاذ قرارات إعلانية أدق.</p>
          </div>

          <div class="flex items-center gap-2">
            <label class="text-xs text-slate-400 font-bold">ترتيب حسب:</label>
            <select id="analytics-sort" onchange="changeAnalyticsSort(this.value)"
              class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:border-emerald-500 focus:outline-none">
              <option value="return_rate">الأعلى مرتجعاً (Retour)</option>
              <option value="profit">الأعلى صافي ربح</option>
              <option value="total">الأكثر طلبيات</option>
            </select>
          </div>
        </div>

        <div id="wilaya-analytics-table">
          <p class="text-xs text-slate-500 text-center py-8">جاري حساب التحليلات المالية...</p>
        </div>
      </div>

    </div>
  `;
}

async function fetchAnalyticsData() {
  const { data, error } = await window.supabaseClient
    .from('orders')
    .select('*');

  if (error) {
    document.getElementById('wilaya-analytics-table').innerHTML =
      `<p class="text-xs text-red-400 text-center py-6">خطأ في جلب البيانات: ${error.message}</p>`;
    return;
  }

  analyticsState.orders = data || [];
  renderKPIs();
  renderWilayaTable();
}

function calculateOrderFinancials(order) {
  const qty = Number(order.quantity) || 1;
  const sell = Number(order.selling_price) || 0;
  const cost = Number(order.product_cost) || 0;
  const ship = Number(order.shipping_cost) || 0;
  const retCost = Number(order.return_cost) || 350; // تكلفة المرتجع الافتراضية في الجزائر إذا لم تُحدد

  if (order.status === 'delivered') {
    return {
      revenue: sell,
      profit: sell - (cost * qty) - ship
    };
  }
  if (order.status === 'returned') {
    return {
      revenue: 0,
      profit: -retCost
    };
  }
  return { revenue: 0, profit: 0 };
}

function renderKPIs() {
  const kpiContainer = document.getElementById('analytics-kpis');
  if (!kpiContainer) return;

  const orders = analyticsState.orders;
  let totalRevenue = 0;
  let netProfit = 0;
  let deliveredCount = 0;
  let returnedCount = 0;

  orders.forEach(o => {
    const fin = calculateOrderFinancials(o);
    totalRevenue += fin.revenue;
    netProfit += fin.profit;
    if (o.status === 'delivered') deliveredCount++;
    if (o.status === 'returned') returnedCount++;
  });

  const finalizedCount = deliveredCount + returnedCount;
  const deliveryRate = finalizedCount > 0 ? ((deliveredCount / finalizedCount) * 100).toFixed(1) : 0;
  const returnRate = finalizedCount > 0 ? ((returnedCount / finalizedCount) * 100).toFixed(1) : 0;

  kpiContainer.innerHTML = `
    <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5">
      <p class="text-xs font-bold text-slate-400">صافي الربح الحقيقي</p>
      <p class="text-2xl font-extrabold mt-2 ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
        ${netProfit.toLocaleString()} <span class="text-xs font-bold">دج</span>
      </p>
      <p class="text-[11px] text-slate-500 mt-1">بعد خصم التكاليف والمرتجعات</p>
    </div>

    <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5">
      <p class="text-xs font-bold text-slate-400">إجمالي المبيعات المسلّمة</p>
      <p class="text-2xl font-extrabold text-white mt-2">
        ${totalRevenue.toLocaleString()} <span class="text-xs font-bold text-slate-400">دج</span>
      </p>
      <p class="text-[11px] text-slate-500 mt-1">من أصل ${deliveredCount} طلبية مسلّمة</p>
    </div>

    <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5">
      <p class="text-xs font-bold text-slate-400">نسبة التسليم الناجح</p>
      <p class="text-2xl font-extrabold text-cyan-400 mt-2">${deliveryRate}%</p>
      <p class="text-[11px] text-slate-500 mt-1">إجمالي الطلبيات: ${orders.length}</p>
    </div>

    <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5">
      <p class="text-xs font-bold text-slate-400">نسبة المرتجعات (Retour)</p>
      <p class="text-2xl font-extrabold mt-2 ${Number(returnRate) > 25 ? 'text-rose-400' : 'text-amber-400'}">${returnRate}%</p>
      <p class="text-[11px] text-slate-500 mt-1">${returnedCount} طلبية مرتجعة</p>
    </div>
  `;
}

function renderWilayaTable() {
  const tableEl = document.getElementById('wilaya-analytics-table');
  if (!tableEl) return;

  const orders = analyticsState.orders;
  if (orders.length === 0) {
    tableEl.innerHTML = `<p class="text-xs text-slate-500 text-center py-8">لا توجد بيانات طلبيات كافية للتحليل بعد. أضف طلبيات في نظام Kanban لتظهر الإحصائيات هنا تلقائياً.</p>`;
    return;
  }

  // تجميع البيانات حسب الولاية
  const map = {};
  orders.forEach(o => {
    const key = o.wilaya_name || 'غير محدد';
    if (!map[key]) {
      map[key] = { wilaya: key, total: 0, delivered: 0, returned: 0, profit: 0 };
    }
    map[key].total++;
    if (o.status === 'delivered') map[key].delivered++;
    if (o.status === 'returned') map[key].returned++;
    map[key].profit += calculateOrderFinancials(o).profit;
  });

  const rows = Object.values(map).map(item => {
    const finalized = item.delivered + item.returned;
    const returnRate = finalized > 0 ? (item.returned / finalized) * 100 : 0;
    return { ...item, returnRate };
  });

  // الترتيب
  if (analyticsState.sortBy === 'return_rate') {
    rows.sort((a, b) => b.returnRate - a.returnRate);
  } else if (analyticsState.sortBy === 'profit') {
    rows.sort((a, b) => b.profit - a.profit);
  } else {
    rows.sort((a, b) => b.total - a.total);
  }

  tableEl.innerHTML = `
    <div class="overflow-x-auto">
      <table class="w-full text-right text-xs sm:text-sm">
        <thead class="bg-slate-900/90 text-slate-400 border-b border-slate-800">
          <tr>
            <th class="p-3.5 font-bold">الولاية</th>
            <th class="p-3.5 font-bold">إجمالي الطلبيات</th>
            <th class="p-3.5 font-bold">مسلّمة</th>
            <th class="p-3.5 font-bold">مرتجعة</th>
            <th class="p-3.5 font-bold">نسبة المرتجع</th>
            <th class="p-3.5 font-bold">صافي الربح</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-800/70">
          ${rows.map(r => {
            const rateColor = r.returnRate >= 30 ? 'text-rose-400 bg-rose-500/15 border-rose-500/30'
              : r.returnRate >= 15 ? 'text-amber-400 bg-amber-500/15 border-amber-500/30'
              : 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30';

            return `
              <tr class="hover:bg-slate-800/30 transition">
                <td class="p-3.5 font-bold text-white">${r.wilaya}</td>
                <td class="p-3.5 text-slate-300 font-bold">${r.total}</td>
                <td class="p-3.5 text-emerald-400 font-bold">${r.delivered}</td>
                <td class="p-3.5 text-rose-400 font-bold">${r.returned}</td>
                <td class="p-3.5">
                  <span class="text-xs font-extrabold px-2.5 py-1 rounded-lg border ${rateColor}">
                    ${r.returnRate.toFixed(1)}%
                  </span>
                </td>
                <td class="p-3.5 font-extrabold ${r.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
                  ${r.profit.toLocaleString()} دج
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

window.changeAnalyticsSort = function (val) {
  analyticsState.sortBy = val;
  renderWilayaTable();
};
