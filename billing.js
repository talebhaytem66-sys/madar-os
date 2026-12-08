// صفحة الباقات والاشتراك والدفع (BaridiMob / CCP / CIB) - MADAR OS

const MADAR_PLANS = [
  {
    id: 'starter',
    name: 'باقة البداية (Starter)',
    price: 2900,
    limit: 300,
    desc: 'للمتاجر الجديدة في مرحلة الإطلاق',
    features: [
      'حتى 300 طلبية شهرياً',
      'لوحة Kanban + عرض الجدول',
      'استوديو قوالب واتساب',
      'ربط شركة توصيل واحدة'
    ]
  },
  {
    id: 'pro',
    name: 'الباقة الاحترافية (Pro)',
    price: 5900,
    limit: 999999,
    popular: true,
    desc: 'الأنظمة الأربعة كاملة للتجار النشطين',
    features: [
      'طلبيات غير محدودة شهرياً',
      'الأنظمة الأربعة كاملة ومفتوحة',
      'ربط جميع شركات التوصيل الجزائرية',
      'كاشف الولايات الخاسرة والمرتجعات',
      'دعم Webhooks لاستقبال الطلبيات آلياً'
    ]
  },
  {
    id: 'scale',
    name: 'باقة الشركات (Scale)',
    price: 11900,
    limit: 999999,
    desc: 'للمتاجر الكبرى وفرق التأكيد',
    features: [
      'كل مزايا الباقة الاحترافية',
      'حسابات متعددة لفريق التأكيد',
      'ربط متاجر متعددة في لوحة واحدة',
      'دعم فني وأولوية في التخصيص'
    ]
  }
];

// عدّل هذه البيانات لاحقاً بمعلوماتك الحقيقية لاستقبال المدفوعات
const PAYMENT_INFO = {
  rip: '00799999000000000000',
  accountName: 'MADAR OS ALGERIA',
  whatsappNumber: '213550000000' // رقم واتساب التفعيل الخاص بك بدون +
};

let billingState = {
  currentPlan: 'starter',
  ordersCount: 0,
  selectedPlan: null
};

window.initBillingModule = async function () {
  billingState.currentPlan = (window.userProfile?.plan || 'starter').toLowerCase();
  renderBillingShell();
  await fetchOrdersUsage();
};

async function fetchOrdersUsage() {
  const { count, error } = await window.supabaseClient
    .from('orders')
    .select('*', { count: 'exact', head: true });

  if (!error) {
    billingState.ordersCount = count || 0;
    updateUsageDisplay();
  }
}

function updateUsageDisplay() {
  const planObj = MADAR_PLANS.find(p => p.id === billingState.currentPlan) || MADAR_PLANS[0];
  const usageText = document.getElementById('billing-usage-text');
  const usageBar = document.getElementById('billing-usage-bar');

  if (!usageText || !usageBar) return;

  if (planObj.limit >= 999999) {
    usageText.textContent = `${billingState.ordersCount} طلبية (غير محدود)`;
    usageBar.style.width = '15%';
  } else {
    const pct = Math.min(100, Math.round((billingState.ordersCount / planObj.limit) * 100));
    usageText.textContent = `${billingState.ordersCount} / ${planObj.limit} طلبية (${pct}%)`;
    usageBar.style.width = `${pct}%`;
  }
}

function renderBillingShell() {
  const container = document.getElementById('view-billing');
  if (!container) return;

  const activePlan = MADAR_PLANS.find(p => p.id === billingState.currentPlan) || MADAR_PLANS[0];

  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-6">

      <!-- بطاقة الباقة الحالية والاستهلاك -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <span class="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">اشتراكك النشط</span>
            <h2 class="text-xl font-extrabold text-white mt-2">${activePlan.name}</h2>
            <p class="text-xs text-slate-400 mt-0.5">${activePlan.desc}</p>
          </div>
          <div class="text-right sm:text-left">
            <p class="text-2xl font-black text-white">${activePlan.price.toLocaleString()} <span class="text-xs font-bold text-slate-400">دج / شهر</span></p>
            <p class="text-[11px] text-slate-500 mt-0.5">التجديد يدوي عبر BaridiMob أو CIB</p>
          </div>
        </div>

        <!-- شريط استهلاك الطلبيات -->
        <div class="pt-4">
          <div class="flex items-center justify-between text-xs font-bold mb-2">
            <span class="text-slate-300">استهلاك الطلبيات الحالي</span>
            <span id="billing-usage-text" class="text-emerald-400">جاري الحساب...</span>
          </div>
          <div class="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div id="billing-usage-bar" class="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full transition-all duration-500" style="width: 5%"></div>
          </div>
        </div>
      </div>

      <!-- بطاقات الباقات المتاحة -->
      <div>
        <h3 class="text-base font-extrabold text-white mb-4">اختر الباقة المناسبة لحجم متجرك</h3>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
          ${MADAR_PLANS.map(plan => {
            const isCurrent = plan.id === billingState.currentPlan;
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
                    <span class="text-xs font-bold text-slate-400">دج / شهرياً</span>
                  </div>
                  <ul class="space-y-2.5 text-xs text-slate-300">
                    ${plan.features.map(f => `<li class="flex items-center gap-2"><span class="text-emerald-400 font-bold">✓</span><span>${f}</span></li>`).join('')}
                  </ul>
                </div>

                <button onclick="openCheckoutModal('${plan.id}')" ${isCurrent ? 'disabled' : ''}
                  class="mt-6 w-full py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition ${
                    isCurrent
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : plan.popular
                        ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/15'
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }">
                  ${isCurrent ? 'باقتك الحالية' : 'ترقية إلى هذه الباقة'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>

    </div>

    <!-- نافذة الدفع والتفعيل -->
    <div id="checkout-modal" class="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 hidden items-center justify-center p-4">
      <div class="bg-[#111827] border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 class="text-base font-extrabold text-white">تفعيل الاشتراك</h3>
          <button onclick="closeCheckoutModal()" class="text-slate-400 hover:text-white text-lg">✕</button>
        </div>

        <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p class="text-[11px] text-slate-400">الباقة المختارة</p>
            <p id="checkout-plan-name" class="text-sm font-extrabold text-white mt-0.5">-</p>
          </div>
          <p id="checkout-plan-price" class="text-lg font-black text-emerald-400">-</p>
        </div>

        <!-- خيار 1: BaridiMob / CCP -->
        <div class="bg-slate-900/60 border border-emerald-500/30 rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-extrabold text-white">1. الدفع عبر BaridiMob / CCP</span>
            <span class="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">تفعيل فوري</span>
          </div>
          <div class="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2">
            <span class="text-xs font-mono text-slate-300 truncate" dir="ltr">${PAYMENT_INFO.rip}</span>
            <button onclick="copyRipNumber()" id="copy-rip-btn" class="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 shrink-0">نسخ RIP</button>
          </div>
          <p class="text-[11px] text-slate-400">بعد التحويل، أرسل لقطة شاشة للوصل عبر واتساب لتفعيل باقتك خلال دقائق:</p>
          <a id="checkout-whatsapp-link" href="#" target="_blank"
            class="block w-full text-center py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition">
            💬 إرسال وصل الدفع عبر واتساب
          </a>
        </div>

        <!-- خيار 2: البطاقة الذهبية / CIB -->
        <div class="bg-slate-900/40 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p class="text-xs font-extrabold text-slate-300">2. البطاقة الذهبية / CIB (Chargily)</p>
            <p class="text-[11px] text-slate-500 mt-0.5">دفع إلكتروني آلي مباشر</p>
          </div>
          <span class="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">قريباً</span>
        </div>
      </div>
    </div>
  `;
}

window.openCheckoutModal = function (planId) {
  const plan = MADAR_PLANS.find(p => p.id === planId);
  if (!plan) return;
  billingState.selectedPlan = plan;

  document.getElementById('checkout-plan-name').textContent = plan.name;
  document.getElementById('checkout-plan-price').textContent = `${plan.price.toLocaleString()} دج`;

  const storeName = window.userProfile?.store_name || 'متجري';
  const email = window.currentUser?.email || '';
  const msg = encodeURIComponent(`مرحباً فريق مدار OS، أرغب في تفعيل ${plan.name} (${plan.price} دج) لمتجر: ${storeName}\nالبريد الإلكتروني: ${email}`);
  document.getElementById('checkout-whatsapp-link').href = `https://wa.me/${PAYMENT_INFO.whatsappNumber}?text=${msg}`;

  const modal = document.getElementById('checkout-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
};

window.closeCheckoutModal = function () {
  const modal = document.getElementById('checkout-modal');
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
    alert('رقم الـ RIP: ' + PAYMENT_INFO.rip);
  }
};
