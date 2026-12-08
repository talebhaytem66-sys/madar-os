// النظام الثاني: استوديو قوالب واتساب مع المعاينة الحية - MADAR OS

const WA_TRIGGERS = [
  { key: 'new', label: 'عند وصول طلبية جديدة' },
  { key: 'confirming', label: 'تذكير (لم يجب على الاتصال)' },
  { key: 'confirmed', label: 'عند تأكيد الطلبية' },
  { key: 'shipped', label: 'عند إرسال الطلبية للتوصيل' },
  { key: 'delivered', label: 'بعد التسليم (طلب تقييم)' },
  { key: 'returned', label: 'في حالة المرتجع (Retour)' }
];

const WA_VARIABLES = [
  { token: '{customer_name}', label: 'اسم الزبون', sample: 'أمين بن علي' },
  { token: '{product_name}', label: 'المنتج', sample: 'ساعة ذكية Ultra' },
  { token: '{price}', label: 'السعر', sample: '3,500 دج' },
  { token: '{wilaya}', label: 'الولاية', sample: 'الجزائر' },
  { token: '{tracking_number}', label: 'رقم التتبع', sample: 'YAL-849201' }
];

let whatsappState = {
  templates: [],
  editingId: null
};

// دالة التشغيل الرئيسية التي يستدعيها dashboard.html
window.initWhatsappModule = async function () {
  renderWhatsappShell();
  await fetchWhatsappTemplates();
};

function renderWhatsappShell() {
  const container = document.getElementById('view-whatsapp');
  if (!container) return;

  container.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      <!-- العمود الأيمن: المحرر + قائمة القوالب -->
      <div class="lg:col-span-7 space-y-6">
        
        <!-- بطاقة محرر القالب -->
        <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 id="wa-form-title" class="text-base font-extrabold text-white">إنشاء قالب رسالة جديد</h3>
            <button id="wa-cancel-edit" onclick="resetWaForm()" class="hidden text-xs font-bold text-slate-400 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg">إلغاء التعديل</button>
          </div>

          <form id="wa-template-form" onsubmit="submitWaTemplate(event)" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-300 mb-1.5">عنوان القالب *</label>
                <input id="wa-title" required type="text" placeholder="مثال: رسالة تأكيد الطلبية"
                  class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-300 mb-1.5">توقيت الإرسال (الحالة)</label>
                <select id="wa-trigger"
                  class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none">
                  ${WA_TRIGGERS.map(t => `<option value="${t.key}">${t.label}</option>`).join('')}
                </select>
              </div>
            </div>

            <!-- أزرار إدراج المتغيرات -->
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-2">إدراج متغيرات تلقائية (اضغط للإضافة):</label>
              <div class="flex flex-wrap gap-1.5">
                ${WA_VARIABLES.map(v => `
                  <button type="button" onclick="insertWaVariable('${v.token}')"
                    class="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition">
                    + ${v.label}
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- نص الرسالة -->
            <div>
              <label class="block text-xs font-bold text-slate-300 mb-1.5">نص الرسالة *</label>
              <textarea id="wa-body" required rows="5" oninput="updateWaPreview()"
                placeholder="مرحباً {customer_name} 👋، شكراً لطلبك {product_name} بقيمة {price} نحو ولاية {wilaya}. هل نؤكد إرسال الطلبية؟"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none leading-relaxed"></textarea>
            </div>

            <div class="flex justify-end">
              <button id="wa-save-btn" type="submit"
                class="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs sm:text-sm px-6 py-2.5 rounded-xl transition shadow-lg shadow-emerald-500/15">
                حفظ القالب
              </button>
            </div>
          </form>
        </div>

        <!-- قائمة القوالب المحفوظة -->
        <div class="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6">
          <h3 class="text-sm font-extrabold text-white mb-4">القوالب المحفوظة</h3>
          <div id="wa-templates-list" class="space-y-3">
            <p class="text-xs text-slate-500 text-center py-6">جاري تحميل القوالب...</p>
          </div>
        </div>
      </div>

      <!-- العمود الأيسر: المعاينة الحية لشاشة واتساب -->
      <div class="lg:col-span-5">
        <div class="sticky top-20 bg-[#111827] border border-slate-800 rounded-2xl p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-sm font-extrabold text-white">معاينة حية (واتساب)</h3>
            <span class="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">مباشر</span>
          </div>

          <!-- إطار الهاتف -->
          <div class="bg-[#0b141a] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <!-- شريط واتساب العلوي -->
            <div class="bg-[#202c33] px-4 py-3 flex items-center gap-3 border-b border-slate-800/60">
              <div class="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-extrabold text-sm">M</div>
              <div>
                <p class="text-xs font-bold text-white" id="wa-preview-store">متجر مدار</p>
                <p class="text-[10px] text-emerald-400">حساب تجاري رسمي • متصل الآن</p>
              </div>
            </div>

            <!-- مساحة المحادثة -->
            <div class="p-4 min-h-[260px] flex flex-col justify-end space-y-3" style="background-image: radial-gradient(#1f2c34 1px, transparent 1px); background-size: 16px 16px;">
              <div class="bg-[#005c4b] text-slate-100 text-xs sm:text-sm rounded-2xl rounded-tr-none p-3.5 max-w-[92%] shadow leading-relaxed whitespace-pre-wrap" id="wa-live-preview">
                مرحباً أمين بن علي 👋،
شكراً لطلبك ساعة ذكية Ultra بقيمة 3,500 دج نحو ولاية الجزائر.
يرجى الرد بـ "نعم" لتأكيد الطلبية.
              </div>
              <div class="flex justify-end gap-2">
                <span class="text-[10px] bg-[#202c33] text-emerald-400 px-3 py-1.5 rounded-xl border border-slate-700/60 font-bold">✅ تأكيد الطلب</span>
                <span class="text-[10px] bg-[#202c33] text-rose-400 px-3 py-1.5 rounded-xl border border-slate-700/60 font-bold">❌ إلغاء</span>
              </div>
            </div>
          </div>

          <p class="text-[11px] text-slate-500 mt-3 text-center">يتم استبدال المتغيرات تلقائياً ببيانات كل زبون عند الإرسال.</p>
        </div>
      </div>

    </div>
  `;

  // تحديث اسم المتجر في المعاينة
  const storeName = document.getElementById('store-name-display')?.textContent;
  if (storeName && storeName !== 'جاري التحميل...') {
    document.getElementById('wa-preview-store').textContent = storeName;
  }
}

async function fetchWhatsappTemplates() {
  const { data, error } = await window.supabaseClient
    .from('whatsapp_templates')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    document.getElementById('wa-templates-list').innerHTML =
      `<p class="text-xs text-red-400 text-center py-4">خطأ في جلب القوالب: ${error.message}</p>`;
    return;
  }

  whatsappState.templates = data || [];
  renderWhatsappList();
}

function renderWhatsappList() {
  const listEl = document.getElementById('wa-templates-list');
  if (!listEl) return;

  if (whatsappState.templates.length === 0) {
    listEl.innerHTML = `<p class="text-xs text-slate-500 text-center py-6">لم تقم بإنشاء أي قالب بعد. ابدأ بإنشاء أول قالب في الأعلى.</p>`;
    return;
  }

  listEl.innerHTML = whatsappState.templates.map(tpl => {
    const triggerLabel = WA_TRIGGERS.find(t => t.key === tpl.trigger_status)?.label || tpl.trigger_status;
    return `
      <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h4 class="text-sm font-bold text-white">${tpl.title}</h4>
            <span class="inline-block mt-1 text-[11px] font-semibold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md">${triggerLabel}</span>
          </div>
          <button onclick="toggleWaTemplate('${tpl.id}', ${!tpl.is_active})"
            class="text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${tpl.is_active ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'}">
            ${tpl.is_active ? 'مفعّل' : 'متوقف'}
          </button>
        </div>

        <p class="text-xs text-slate-300 bg-[#0b141a] p-3 rounded-lg whitespace-pre-wrap leading-relaxed">${tpl.message_body}</p>

        <div class="flex items-center justify-end gap-2 pt-1">
          <button onclick="editWaTemplate('${tpl.id}')" class="text-xs font-bold text-slate-300 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg">تعديل</button>
          <button onclick="deleteWaTemplate('${tpl.id}')" class="text-xs font-bold text-red-400 hover:bg-red-500/20 bg-red-500/10 px-3 py-1.5 rounded-lg">حذف</button>
        </div>
      </div>
    `;
  }).join('');
}

window.insertWaVariable = function (token) {
  const textarea = document.getElementById('wa-body');
  if (!textarea) return;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  textarea.value = text.substring(0, start) + token + text.substring(end);
  textarea.focus();
  textarea.selectionStart = textarea.selectionEnd = start + token.length;
  updateWaPreview();
};

window.updateWaPreview = function () {
  const raw = document.getElementById('wa-body')?.value || '';
  const previewEl = document.getElementById('wa-live-preview');
  if (!previewEl) return;

  if (!raw.trim()) {
    previewEl.textContent = 'اكتب نص الرسالة لترى المعاينة الحية هنا...';
    return;
  }

  let formatted = raw;
  WA_VARIABLES.forEach(v => {
    formatted = formatted.split(v.token).join(v.sample);
  });
  previewEl.textContent = formatted;
};

window.submitWaTemplate = async function (e) {
  e.preventDefault();
  const btn = document.getElementById('wa-save-btn');
  btn.disabled = true;
  btn.textContent = 'جاري الحفظ...';

  const payload = {
    user_id: window.currentUser.id,
    title: document.getElementById('wa-title').value.trim(),
    trigger_status: document.getElementById('wa-trigger').value,
    message_body: document.getElementById('wa-body').value.trim()
  };

  let error;
  if (whatsappState.editingId) {
    const res = await window.supabaseClient
      .from('whatsapp_templates')
      .update(payload)
      .eq('id', whatsappState.editingId);
    error = res.error;
  } else {
    const res = await window.supabaseClient
      .from('whatsapp_templates')
      .insert([payload]);
    error = res.error;
  }

  btn.disabled = false;
  btn.textContent = 'حفظ القالب';

  if (error) {
    alert('حدث خطأ أثناء الحفظ: ' + error.message);
    return;
  }

  resetWaForm();
  await fetchWhatsappTemplates();
};

window.editWaTemplate = function (id) {
  const tpl = whatsappState.templates.find(t => t.id === id);
  if (!tpl) return;

  whatsappState.editingId = id;
  document.getElementById('wa-form-title').textContent = 'تعديل القالب';
  document.getElementById('wa-cancel-edit').classList.remove('hidden');
  document.getElementById('wa-save-btn').textContent = 'تحديث القالب';

  document.getElementById('wa-title').value = tpl.title;
  document.getElementById('wa-trigger').value = tpl.trigger_status;
  document.getElementById('wa-body').value = tpl.message_body;
  updateWaPreview();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.resetWaForm = function () {
  whatsappState.editingId = null;
  document.getElementById('wa-template-form')?.reset();
  document.getElementById('wa-form-title').textContent = 'إنشاء قالب رسالة جديد';
  document.getElementById('wa-cancel-edit').classList.add('hidden');
  document.getElementById('wa-save-btn').textContent = 'حفظ القالب';
  updateWaPreview();
};

window.toggleWaTemplate = async function (id, newState) {
  const { error } = await window.supabaseClient
    .from('whatsapp_templates')
    .update({ is_active: newState })
    .eq('id', id);

  if (error) {
    alert('فشل تحديث الحالة: ' + error.message);
    return;
  }
  await fetchWhatsappTemplates();
};

window.deleteWaTemplate = async function (id) {
  if (!confirm('هل أنت متأكد من حذف هذا القالب؟')) return;
  const { error } = await window.supabaseClient
    .from('whatsapp_templates')
    .delete()
    .eq('id', id);

  if (error) {
    alert('فشل الحذف: ' + error.message);
    return;
  }
  await fetchWhatsappTemplates();
};
