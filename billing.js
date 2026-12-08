// نظام الباقات والاشتراكات والدفع (BaridiMob) + لوحة الموافقة المخفية - MADAR OS

const MADAR_PLANS = [
  {
    id: 'free',
    name: 'الباقة المجانية (Free)',
    price: 0,
    limit: 20,
    desc: 'لتجربة النظام واستقبال أول 20 طلبية مجاناً',
    features: [
      'حد أقصى 20 طلبية إجمالاً',
      'لوحة Kanban + استقبال عبر Webhook',
      'تجربة واجهة التحكم بالكامل',
      'يتوقف استقبال الطلبيات بعد الطلبية 20'
    ]
  },
  {
    id: 'pro',
    name: 'باقة التاجر (Pro)',
    price: 2500,
    limit: 500,
    popular: true,
    desc: 'مناسبة للتجار النشطين يومياً (حتى 500 طلبية/شهر)',
    features: [
      'حتى 500 طلبية شهرياً',
      'لوحة Kanban + ربط Webhook كامل',
      'نظام تأكيد الطلبيات وقوالب واتساب',
      'ربط شركات التوصيل وحساب الأرباح'
    ]
  },
  {
    id: 'business',
    name: 'باقة الأعمال (Business)',
    price: 4900,
    limit: null,
    desc: 'للمتاجر الكبرى وفرق التأكيد بدون أي حدود',
    features: [
      'طلبيات غير محدودة شهرياً',
      'جميع مزايا باقة Pro مفتوحة بالكامل',
      'حاسبة درع السيولة والتحليلات المتقدمة',
      'أولوية الدعم الفني والتطوير'
    ]
  }
];

const PAYMENT_INFO = {
  rip: '00799999002882635730',
  accountName: 'هيثم طالب',
  whatsappNumber: '213659948625',
  whatsappDisplay: '0659948625'
};

let billingState = {
  user: null,
  profile: null,
  currentPlan: 'free',
  orderLimit: 20,
  expiresAt: null,
  isAdmin: false,
  ordersCount: 0,
  myRequests: [],
  adminRequests: [],
  selectedPlan: null,
  lastCreatedWaUrl: ''
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateAr(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('ar-DZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

function normalizePlanId(plan) {
  const p = String(plan || 'free').toLowerCase();
  if (p === 'pro' || p === 'business') return p;
  return 'free';
}

function buildWhatsAppUrl(plan, phone, refCode) {
  const storeName = billingState.profile?.store_name || billingState.user?.user_metadata?.store_name || 'متجري';
  const email = billingState.user?.email || '';
  const lines = [
    `مرحباً هيثم (MADAR OS)، قمت بالتحويل عبر BaridiMob لتفعيل اشتراكي:`,
    `- الباقة: ${plan.name}`,
    `- المبلغ: ${plan.price.toLocaleString()} دج`,
    `- اسم المتجر: ${storeName}`,
    `- البريد الإلكتروني: ${email}`,
    `- رقم الهاتف: ${phone || 'غير محدد'}`
  ];
  if (refCode) lines.push(`- رقم العملية/المرجع: ${refCode}`);
  lines.push(`سأرفق الآن صورة وصل التحويل.`);
  return `https://wa.me/${PAYMENT_INFO.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

window.initBillingModule = async function () {
  const container = document.getElementById('view-billing');
  if (!container) return;

  container.innerHTML = `
    <div class="max-w-5xl mx-auto py-12 text-center text-slate-400 text-sm">
      جاري تحميل بيانات الاشتراك...
    </div>
  `;

  await loadAllBillingData();
  renderBillingShell();
};

window.refreshBillingData = async function () {
  await loadAllBillingData();
  renderBillingShell();
};

async function loadAllBillingData() {
  const client = window.supabaseClient;
  const { data: { user } } = await client.auth.getUser();
  if (!user) return;
  billingState.user = user;

  // 1. جلب بيانات الحساب مباشرة من Supabase
  const { data: profile } = await client
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  billingState.profile = profile || window.userProfile || {};
  if (profile) window.userProfile = profile;

  billingState.currentPlan = normalizePlanId(billingState.profile.plan);
  billingState.isAdmin = Boolean(billingState.profile.is_admin);
  billingState.expiresAt = billingState.profile.plan_expires_at || null;

  const planObj = MADAR_PLANS.find(p => p.id === billingState.currentPlan) || MADAR_PLANS[0];
  billingState.orderLimit =
    billingState.currentPlan === 'business'
      ? null
      : (billingState.profile.order_limit ?? planObj.limit);

  // 2. حساب عدد الطلبيات الفعلي بدقة (30 يوم لباقة Pro، إجمالي للباقة المجانية)
  let countQuery = client
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id);

  if (billingState.currentPlan === 'pro') {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    countQuery = countQuery.gte('created_at', since);
  }

  const { count } = await countQuery;
  billingState.ordersCount = count || 0;

  // 3. جلب طلبات الترقية الخاصة بالمستخدم
  const { data: myReqs } = await client
    .from('subscription_requests')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5);
  billingState.myRequests = myReqs || [];

  // 4. جلب جميع الطلبات للإدارة فقط (محمي بسياسات RLS في قاعدة البيانات)
  if (billingState.isAdmin) {
    const { data: allReqs } = await client
      .from('subscription_requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    billingState.adminRequests = allReqs || [];
  } else {
    billingState.adminRequests = [];
  }
}

function renderAdminPanel() {
  if (!billingState.isAdmin) return '';

  const pending = billingState.adminRequests.filter(r => r.status === 'pending');
  const reviewed = billingState.adminRequests.filter(r => r.status !== 'pending').slice(0, 8);

  return `
    <div class="bg-[#0f172a] border-2 border-amber-500/40 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <span class="text-[11px] font-black text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full">
            لوحة الإدارة المخفية — هيثم طالب
          </span>
          <h3 class="text-lg font-extrabold text-white mt-2">
            طلبات الاشتراك بانتظار المراجعة (${pending.length})
          </h3>
        </div>
        <button onclick="refreshBillingData()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition">
          ↻ تحديث الطلبات
        </button>
      </div>

      ${
        pending.length === 0
          ? `<div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4 text-center text-xs text-slate-400">
               لا توجد طلبات ترقية معلّقة حالياً.
             </div>`
          : `<div class="space-y-3">
              ${pending.map(req => {
                const planLabel = req.requested_plan === 'business' ? 'Business (غير محدود)' : 'Pro (500 طلبية)';
                return `
                  <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div class="space-y-1 text-xs">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="font-extrabold text-white text-sm">${escapeHtml(req.merchant_email || req.user_id)}</span>
                        <span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">${planLabel} — ${Number(req.amount_dzd || 0).toLocaleString()} دج</span>
                      </div>
                      <p class="text-slate-300">الهاتف: <span dir="ltr" class="font-mono text-cyan-300">${escapeHtml(req.merchant_phone || '—')}</span></p>
                      <p class="text-slate-400">المرجع/الوصل: <span class="text-white font-semibold">${escapeHtml(req.payment_reference || 'لم يُكتب — تحقق من واتساب')}</span></p>
                      <p class="text-[11px] text-slate-500">تاريخ الطلب: ${formatDateAr(req.created_at)}</p>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                      <button onclick="adminApproveRequest('${req.id}', '${escapeHtml(req.merchant_email || '')}', '${planLabel}')"
                        class="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition">
                        ✓ تفعيل 30 يوم
                      </button>
                      <button onclick="adminRejectRequest('${req.id}')"
                        class="px-3.5 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 font-extrabold text-xs transition">
                        ✕ رفض
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>`
      }

      ${
        reviewed.length > 0
          ? `<details class="pt-2">
              <summary class="cursor-pointer text-xs font-bold text-slate-400 hover:text-white">
                سجل آخر ${reviewed.length} طلبات تمت مراجعتها
              </summary>
              <div class="mt-3 space-y-2">
                ${reviewed.map(r => `
                  <div class="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span class="text-slate-300">${escapeHtml(r.merchant_email || r.user_id)} — ${escapeHtml(r.requested_plan.toUpperCase())} (${Number(r.amount_dzd || 0).toLocaleString()} دج)</span>
                    <span class="font-bold ${r.status === 'approved' ? 'text-emerald-400' : 'text-red-400'}">
                      ${r.status === 'approved' ? 'تم التفعيل' : 'مرفوض'} • ${formatDateAr(r.reviewed_at || r.created_at)}
                    </span>
                  </div>
                `).join('')}
              </div>
            </details>`
          : ''
      }
    </div>
  `;
}

function renderBillingShell() {
  const container = document.getElementById('view-billing');
  if (!container) return;

  const activePlan = MADAR_PLANS.find(p => p.id === billingState.currentPlan) || MADAR_PLANS[0];
  const pendingReq = billingState.myRequests.find(r => r.status === 'pending');
  const isExpired = Boolean(
    billingState.currentPlan !== 'free' &&
    !billingState.isAdmin &&
    billingState.expiresAt &&
    new Date(billingState.expiresAt) < new Date()
  );

  const isLimitReached = Boolean(
    !billingState.isAdmin &&
    billingState.orderLimit !== null &&
    billingState.ordersCount >= billingState.orderLimit
  );

  let usageText = '';
  let usagePct = 10;
  if (billingState.isAdmin || billingState.orderLimit === null) {
    usageText = `${billingState.ordersCount} طلبية (غير محدود)`;
    usagePct = 15;
  } else {
    usagePct = Math.min(100, Math.round((billingState.ordersCount / billingState.orderLimit) * 100));
    const periodLabel = billingState.currentPlan === 'pro' ? 'خلال آخر 30 يوماً' : 'من أصل 20 طلبية مجانية';
    usageText = `${billingState.ordersCount} / ${billingState.orderLimit} طلبية (${usagePct}%) — ${periodLabel}`;
  }

  let pendingBannerHtml = '';
  if (pendingReq) {
    const reqPlan = MADAR_PLANS.find(p => p.id === pendingReq.requested_plan) || MADAR_PLANS[1];
    const waUrl = buildWhatsAppUrl(reqPlan, pendingReq.merchant_phone, pendingReq.payment_reference);
    pendingBannerHtml = `
      <div class="bg-amber-500/10 border border-amber-500/35 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <p class="text-sm font-extrabold text-amber-300">⏳ طلب الترقية إلى ${reqPlan.name} قيد المراجعة</p>
          <p class="text-xs text-slate-300">
            لن تُفتح الباقة المدفوعة إلا بعد تأكيد استلام تحويل <strong>${Number(pendingReq.amount_dzd).toLocaleString()} دج</strong> على BaridiMob. إذا لم ترسل وصل الدفع بعد، اضغط الزر الآن.
          </p>
        </div>
        <a href="${waUrl}" target="_blank"
          class="shrink-0 text-center px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition">
          💬 إرسال الوصل عبر واتساب
        </a>
      </div>
    `;
  }

  let alertBannerHtml = '';
  if (isExpired) {
    alertBannerHtml = `
      <div class="bg-red-500/10 border border-red-500/35 rounded-2xl p-4 text-xs text-red-300 font-bold">
        ⚠️ انتهت صلاحية اشتراكك الشهري بتاريخ ${formatDateAr(billingState.expiresAt)}. تم إيقاف استقبال الطلبيات الجديدة حتى تجديد الباقة.
      </div>
    `;
  } else if (isLimitReached) {
    alertBannerHtml = `
      <div class="bg-red-500/10 border border-red-500/35 rounded-2xl p-4 text-xs text-red-300 font-bold">
        ⚠️ وصلت إلى الحد الأقصى لباقتك الحالية (${billingState.orderLimit} طلبية). يرجى الترقية لاستئناف استقبال الطلبيات تلقائياً.
      </div>
    `;
  }

  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-6">

      ${renderAdminPanel()}
      ${alertBannerHtml}
      ${pendingBannerHtml}

      <!-- بطاقة الباقة الحالية والاستهلاك -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <span class="text-[11px] font-bold ${isExpired ? 'text-red-400 bg-red-500/10 border-red-500/20' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'} border px-2.5 py-1 rounded-full">
              ${billingState.isAdmin ? 'حساب الإدارة (مفتوح)' : isExpired ? 'اشتراك منتهي' : 'اشتراكك النشط'}
            </span>
            <h2 class="text-xl font-extrabold text-white mt-2">${activePlan.name}</h2>
            <p class="text-xs text-slate-400 mt-0.5">${activePlan.desc}</p>
            ${billingState.expiresAt && !billingState.isAdmin ? `<p class="text-[11px] text-cyan-400 mt-1">صالح حتى: ${formatDateAr(billingState.expiresAt)}</p>` : ''}
          </div>
          <div class="text-right sm:text-left">
            <p class="text-2xl font-black text-white">${activePlan.price.toLocaleString()} <span class="text-xs font-bold text-slate-400">دج / شهر</span></p>
            <p class="text-[11px] text-slate-500 mt-0.5">التفعيل يتم بعد مراجعة وصل BaridiMob</p>
          </div>
        </div>

        <div class="pt-4">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold mb-2">
            <span class="text-slate-300">استهلاك الطلبيات</span>
            <span id="billing-usage-text" class="${isLimitReached ? 'text-red-400' : 'text-emerald-400'}">${usageText}</span>
          </div>
          <div class="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div id="billing-usage-bar" class="h-full ${isLimitReached ? 'bg-red-500' : 'bg-gradient-to-r from-emerald-500 to-cyan-400'} rounded-full transition-all duration-500" style="width: ${Math.max(4, usagePct)}%"></div>
          </div>
        </div>
      </div>

      <!-- بطاقات الباقات المتاحة -->
      <div>
        <h3 class="text-base font-extrabold text-white mb-4">اختر الباقة المناسبة لمتجرك</h3>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
          ${MADAR_PLANS.map(plan => {
            const isCurrent = plan.id === billingState.currentPlan && !isExpired;
            const isFreePlan = plan.id === 'free';
            const disabled = isCurrent || isFreePlan || Boolean(pendingReq);
            let btnText = 'طلب الترقية والدفع';
            if (isCurrent) btnText = 'باقتك الحالية';
            else if (isFreePlan) btnText = 'الباقة الافتراضية (20 طلبية)';
            else if (pendingReq) btnText = 'لديك طلب قيد المراجعة';
            else if (isExpired && plan.id === billingState.currentPlan) btnText = 'تجديد الباقة الآن';

            return `
              <div class="relative rounded-2xl p-6 flex flex-col justify-between border transition ${
                plan.popular
                  ? 'bg-gradient-to-b from-[#13222a] to-[#111827] border-emerald-500 shadow-xl shadow-emerald-500/10'
                  : 'bg-[#111827] border-slate-800'
              }">
                ${plan.popular ? `<span class="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-[10px] font-black px-3 py-0.5 rounded-full">الأكثر طلباً</span>` : ''}
                <div>
                  <h4 class="text-base font-extrabold text-white">${plan.name}</h4>
                  <p class="text-xs text-slate-400 mt-1">${plan.desc}</p>
                  <div class="my-5">
                    <span class="text-3xl font-black text-white">${plan.price.toLocaleString()}</span>
                    <span class="text-xs font-bold text-slate-400">${plan.price === 0 ? 'دج (مجانية)' : 'دج / شهرياً'}</span>
                  </div>
                  <ul class="space-y-2.5 text-xs text-slate-300">
                    ${plan.features.map(f => `<li class="flex items-center gap-2"><span class="text-emerald-400 font-bold">✓</span><span>${f}</span></li>`).join('')}
                  </ul>
                </div>

                <button onclick="openCheckoutModal('${plan.id}')" ${disabled ? 'disabled' : ''}
                  class="mt-6 w-full py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition ${
                    disabled
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : plan.popular
                        ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/15'
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }">
                  ${btnText}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${
        billingState.myRequests.length > 0
          ? `<div class="bg-[#111827] border border-slate-800 rounded-2xl p-5">
              <h4 class="text-sm font-extrabold text-white mb-3">سجل طلبات الترقية الخاصة بك</h4>
              <div class="space-y-2">
                ${billingState.myRequests.map(r => {
                  const statusMap = {
                    pending: { text: 'قيد المراجعة', cls: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
                    approved: { text: 'تم التفعيل', cls: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
                    rejected: { text: 'مرفوض', cls: 'text-red-400 bg-red-500/10 border-red-500/20' }
                  };
                  const st = statusMap[r.status] || statusMap.pending;
                  return `
                    <div class="bg-slate-900/70 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span class="font-bold text-white">${r.requested_plan === 'business' ? 'باقة Business' : 'باقة Pro'}</span>
                        <span class="text-slate-400 mx-1">•</span>
                        <span class="text-emerald-400 font-bold">${Number(r.amount_dzd || 0).toLocaleString()} دج</span>
                        ${r.status === 'rejected' && r.admin_note ? `<p class="text-[11px] text-red-400 mt-1">السبب: ${escapeHtml(r.admin_note)}</p>` : ''}
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="text-[11px] text-slate-500">${formatDateAr(r.created_at)}</span>
                        <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${st.cls}">${st.text}</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>`
          : ''
      }
    </div>

    <!-- نافذة الدفع عبر BaridiMob وتسجيل الطلب -->
    <div id="checkout-modal" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 hidden items-center justify-center p-4 overflow-y-auto">
      <div class="bg-[#111827] border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5 my-auto">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="text-base font-extrabold text-white">طلب تفعيل الاشتراك</h3>
          <button onclick="closeCheckoutModal()" class="text-slate-400 hover:text-white text-lg">✕</button>
        </div>

        <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p class="text-[11px] text-slate-400">الباقة المختارة</p>
            <p id="checkout-plan-name" class="text-sm font-extrabold text-white mt-0.5">-</p>
          </div>
          <p id="checkout-plan-price" class="text-lg font-black text-emerald-400">-</p>
        </div>

        <!-- الخطوة 1: بيانات الـ RIP ونموذج تأكيد التحويل -->
        <div id="checkout-step-1" class="space-y-4">
          <div class="bg-slate-900/60 border border-emerald-500/30 rounded-xl p-4 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold text-white">الدفع عبر BaridiMob / CCP</span>
              <span class="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">مراجعة يدوية آمنة</span>
            </div>
            <p class="text-[11px] text-slate-400">اسم صاحب الحساب: <strong class="text-white">${PAYMENT_INFO.accountName}</strong></p>
            <div class="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2">
              <span class="text-xs font-mono text-emerald-300 truncate" dir="ltr">${PAYMENT_INFO.rip}</span>
              <button type="button" onclick="copyRipNumber()" id="copy-rip-btn" class="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 shrink-0">نسخ RIP</button>
            </div>
          </div>

          <div class="space-y-3">
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">رقم هاتفك (واتساب) للتواصل والتفعيل *</label>
              <input id="checkout-phone" type="tel" required placeholder="05 / 06 / 07 ..." dir="ltr"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white text-left focus:outline-none focus:border-emerald-500" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1">رقم العملية / مرجع وصل BaridiMob (اختياري)</label>
              <input id="checkout-ref" type="text" placeholder="مثال: آخر 6 أرقام من الوصل"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500" />
            </div>
          </div>

          <div id="checkout-error" class="hidden text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl p-3"></div>

          <button id="checkout-submit-btn" type="button" onclick="submitUpgradeRequest()"
            class="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs sm:text-sm transition">
            تسجيل الطلب والمتابعة لإرسال الوصل ←
          </button>
          <p class="text-[11px] text-center text-slate-500">
            لا تُفتح الباقة المدفوعة تلقائياً؛ يتم تفعيلها فور تأكيد استلام التحويل.
          </p>
        </div>

        <!-- الخطوة 2: بعد تسجيل الطلب — زر واتساب المباشر -->
        <div id="checkout-step-2" class="hidden space-y-4 text-center">
          <div class="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 space-y-1.5">
            <p class="text-sm font-extrabold text-emerald-400">✓ تم تسجيل طلبك بحالة «قيد المراجعة»</p>
            <p class="text-xs text-slate-300">
              أرسل الآن لقطة شاشة لوصل التحويل عبر WhatsApp Business (${PAYMENT_INFO.whatsappDisplay}) ليتم تفعيل باقتك فوراً.
            </p>
          </div>
          <a id="checkout-whatsapp-link" href="#" target="_blank"
            class="block w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition">
            💬 إرسال وصل الدفع عبر واتساب الآن
          </a>
          <button type="button" onclick="closeCheckoutModal()"
            class="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition">
            إغلاق والعودة للوحة التحكم
          </button>
        </div>
      </div>
    </div>
  `;
}

window.openCheckoutModal = function (planId) {
  const plan = MADAR_PLANS.find(p => p.id === planId && p.price > 0);
  if (!plan) return;
  billingState.selectedPlan = plan;

  document.getElementById('checkout-plan-name').textContent = plan.name;
  document.getElementById('checkout-plan-price').textContent = `${plan.price.toLocaleString()} دج`;
  document.getElementById('checkout-step-1').classList.remove('hidden');
  document.getElementById('checkout-step-2').classList.add('hidden');
  document.getElementById('checkout-error').classList.add('hidden');
  document.getElementById('checkout-ref').value = '';

  const modal = document.getElementById('checkout-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
};

window.closeCheckoutModal = function () {
  const modal = document.getElementById('checkout-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
};

window.copyRipNumber = async function () {
  const btn = document.getElementById('copy-rip-btn');
  try {
    await navigator.clipboard.writeText(PAYMENT_INFO.rip);
    btn.textContent = '✓ تم النسخ';
    setTimeout(() => { btn.textContent = 'نسخ RIP'; }, 2000);
  } catch {
    prompt('انسخ رقم الـ RIP يدوياً:', PAYMENT_INFO.rip);
  }
};

window.submitUpgradeRequest = async function () {
  const plan = billingState.selectedPlan;
  if (!plan || !billingState.user) return;

  const phone = document.getElementById('checkout-phone').value.trim();
  const refCode = document.getElementById('checkout-ref').value.trim();
  const errBox = document.getElementById('checkout-error');
  const submitBtn = document.getElementById('checkout-submit-btn');

  errBox.classList.add('hidden');

  if (phone.length < 9) {
    errBox.textContent = 'يرجى إدخال رقم هاتفك الصحيح (مثال: 06xxxxxxxx).';
    errBox.classList.remove('hidden');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'جاري تسجيل الطلب...';

  try {
    const { error } = await window.supabaseClient
      .from('subscription_requests')
      .insert({
        user_id: billingState.user.id,
        merchant_email: billingState.user.email || '',
        merchant_phone: phone,
        requested_plan: plan.id,
        amount_dzd: plan.price,
        payment_reference: refCode || null,
        status: 'pending'
      });

    if (error) throw error;

    const waUrl = buildWhatsAppUrl(plan, phone, refCode);
    billingState.lastCreatedWaUrl = waUrl;
    document.getElementById('checkout-whatsapp-link').href = waUrl;

    document.getElementById('checkout-step-1').classList.add('hidden');
    document.getElementById('checkout-step-2').classList.remove('hidden');

    await loadAllBillingData();
  } catch (err) {
    errBox.textContent = 'تعذّر تسجيل الطلب: ' + (err.message || 'خطأ غير متوقع');
    errBox.classList.remove('hidden');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'تسجيل الطلب والمتابعة لإرسال الوصل ←';
  }
};

window.adminApproveRequest = async function (requestId, merchantEmail, planLabel) {
  if (!billingState.isAdmin) return;
  const ok = confirm(`هل تأكدت من وصول التحويل في BaridiMob؟\nسيتم تفعيل ${planLabel} للحساب:\n${merchantEmail}`);
  if (!ok) return;

  const { error } = await window.supabaseClient.rpc('approve_subscription_request', {
    p_request_id: requestId
  });

  if (error) {
    alert('فشل التفعيل: ' + error.message);
    return;
  }

  alert('تم تفعيل الاشتراك لمدة 30 يوماً بنجاح!');
  await refreshBillingData();
};

window.adminRejectRequest = async function (requestId) {
  if (!billingState.isAdmin) return;
  const reason = prompt('اكتب سبب الرفض ليظهر للتاجر (أو اضغط موافق للسبب الافتراضي):', 'لم يتم تأكيد استلام التحويل');
  if (reason === null) return;

  const { error } = await window.supabaseClient.rpc('reject_subscription_request', {
    p_request_id: requestId,
    p_reason: reason.trim() || 'لم يتم تأكيد استلام التحويل'
  });

  if (error) {
    alert('فشل الرفض: ' + error.message);
    return;
  }

  alert('تم رفض الطلب.');
  await refreshBillingData();
};
