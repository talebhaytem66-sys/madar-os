// صفحة إعدادات المتجر ومركز الأتمتة - MADAR OS

window.initSettingsModule = async function () {
  renderSettingsShell();
  await loadSettingsProfile();
};

function renderSettingsShell() {
  const container = document.getElementById('view-settings');
  if (!container) return;

  const userEmail = window.currentUser?.email || '';
  const userId = window.currentUser?.id || '';
  const webhookUrl = `${window.location.origin}/api/webhook?uid=${userId}`;

  container.innerHTML = `
    <div class="max-w-4xl mx-auto space-y-6">

      <!-- 1. إعدادات المتجر العامة -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6">
        <div class="border-b border-slate-800 pb-4 mb-5">
          <h2 class="text-base font-extrabold text-white">بيانات المتجر الأساسية</h2>
          <p class="text-xs text-slate-400 mt-1">تظهر هذه المعلومات في لوحة التحكم وفي معاينة رسائل واتساب للزبائن.</p>
        </div>

        <form id="settings-profile-form" onsubmit="saveStoreSettings(event)" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1.5">اسم المتجر *</label>
              <input id="set-store-name" type="text" required placeholder="مثال: متجر النخبة DZ"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1.5">رقم هاتف المتجر (واتساب)</label>
              <input id="set-store-phone" type="tel" dir="ltr" placeholder="0550123456"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white text-left focus:border-emerald-500 focus:outline-none" />
            </div>
          </div>

          <div class="flex items-center justify-between pt-2">
            <span id="settings-save-status" class="text-xs font-bold text-emerald-400 hidden">✓ تم حفظ التغييرات بنجاح</span>
            <button id="settings-save-btn" type="submit"
              class="mr-auto bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs sm:text-sm px-6 py-2.5 rounded-xl transition shadow-lg shadow-emerald-500/15">
              حفظ الإعدادات
            </button>
          </div>
        </form>
      </div>

      <!-- 2. مركز الأتمتة ورابط Webhook -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6">
        <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-4 mb-5">
          <div>
            <h2 class="text-base font-extrabold text-white">مركز الأتمتة والربط (Webhook)</h2>
            <p class="text-xs text-slate-400 mt-1">انسخ هذا الرابط وضعه في إعدادات متجرك (YouCan، Shopify، أو Google Sheets) لاستقبال الطلبيات تلقائياً.</p>
          </div>
          <span class="shrink-0 text-[11px] font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-1 rounded-full">API Ready</span>
        </div>

        <div class="space-y-3">
          <label class="block text-xs font-bold text-slate-300">رابط استقبال الطلبيات الخاص بمتجرك (Webhook URL)</label>
          <div class="flex flex-col sm:flex-row gap-2">
            <input id="webhook-url-input" type="text" readonly dir="ltr" value="${webhookUrl}"
              class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono text-emerald-400 text-left focus:outline-none" />
            <button type="button" onclick="copyWebhookUrl()" id="copy-webhook-btn"
              class="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition shrink-0">
              📋 نسخ الرابط
            </button>
          </div>
          <p class="text-[11px] text-slate-500">ملاحظة: لا تشارك هذا الرابط مع أي طرف غير موثوق لأنه يرسل الطلبيات مباشرة إلى لوحة تحكمك.</p>
        </div>
      </div>

      <!-- 3. الأمان ومعلومات الحساب -->
      <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6">
        <div class="border-b border-slate-800 pb-4 mb-5">
          <h2 class="text-base font-extrabold text-white">الحساب والأمان</h2>
          <p class="text-xs text-slate-400 mt-1">إدارة بيانات الدخول الخاصة بك في منصة مدار.</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
          <div class="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5">
            <p class="text-[11px] text-slate-500 font-bold">البريد الإلكتروني</p>
            <p class="text-sm font-bold text-slate-200 mt-1 font-mono truncate" dir="ltr">${userEmail}</p>
          </div>
          <div class="bg-slate-900/70 border border-slate-800 rounded-xl p-3.5">
            <p class="text-[11px] text-slate-500 font-bold">معرّف التاجر (Store UID)</p>
            <p class="text-xs font-bold text-slate-400 mt-1 font-mono truncate" dir="ltr">${userId}</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <p class="text-xs text-slate-400">هل ترغب في تغيير كلمة المرور الخاصة بحسابك؟</p>
          <button type="button" onclick="sendPasswordReset()" id="reset-pass-btn"
            class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition">
            إرسال رابط تغيير كلمة المرور
          </button>
        </div>
      </div>

    </div>
  `;
}

async function loadSettingsProfile() {
  if (!window.currentUser) return;

  const { data, error } = await window.supabaseClient
    .from('profiles')
    .select('store_name, phone')
    .eq('id', window.currentUser.id)
    .single();

  if (!error && data) {
    const nameInput = document.getElementById('set-store-name');
    const phoneInput = document.getElementById('set-store-phone');
    if (nameInput) nameInput.value = data.store_name || '';
    if (phoneInput) phoneInput.value = data.phone || '';
  }
}

window.saveStoreSettings = async function (e) {
  e.preventDefault();
  const btn = document.getElementById('settings-save-btn');
  const statusEl = document.getElementById('settings-save-status');
  const storeName = document.getElementById('set-store-name').value.trim();
  const phone = document.getElementById('set-store-phone').value.trim();

  btn.disabled = true;
  btn.textContent = 'جاري الحفظ...';
  statusEl.classList.add('hidden');

  const { error } = await window.supabaseClient
    .from('profiles')
    .upsert({
      id: window.currentUser.id,
      store_name: storeName,
      phone: phone
    }, { onConflict: 'id' });

  btn.disabled = false;
  btn.textContent = 'حفظ الإعدادات';

  if (error) {
    alert('خطأ أثناء حفظ الإعدادات: ' + error.message);
    return;
  }

  // تحديث اسم المتجر في الشريط الجانبي فوراً
  const sidebarStore = document.getElementById('store-name-display');
  if (sidebarStore) sidebarStore.textContent = storeName;
  if (window.userProfile) window.userProfile.store_name = storeName;

  statusEl.classList.remove('hidden');
  setTimeout(() => statusEl.classList.add('hidden'), 3000);
};

window.copyWebhookUrl = async function () {
  const input = document.getElementById('webhook-url-input');
  const btn = document.getElementById('copy-webhook-btn');
  if (!input) return;

  try {
    await navigator.clipboard.writeText(input.value);
    btn.textContent = '✓ تم النسخ';
    setTimeout(() => { btn.textContent = '📋 نسخ الرابط'; }, 2000);
  } catch {
    input.select();
    document.execCommand('copy');
    btn.textContent = '✓ تم النسخ';
    setTimeout(() => { btn.textContent = '📋 نسخ الرابط'; }, 2000);
  }
};

window.sendPasswordReset = async function () {
  const email = window.currentUser?.email;
  if (!email) return;

  const btn = document.getElementById('reset-pass-btn');
  btn.disabled = true;
  btn.textContent = 'جاري الإرسال...';

  const { error } = await window.supabaseClient.auth.resetPasswordForEmail(email);

  btn.disabled = false;
  btn.textContent = 'إرسال رابط تغيير كلمة المرور';

  if (error) {
    alert('تعذّر إرسال الرابط: ' + error.message);
  } else {
    alert('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني بنجاح.');
  }
};
