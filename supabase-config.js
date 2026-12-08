// إعدادات الاتصال بـ Supabase لمنصة مدار (MADAR OS)
const SUPABASE_URL = 'https://cvlgcvbealcmhatmbshw.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9IP_1QIYxpgWRfFqr3FI2w_khbQ_bLp';

// تهيئة عميل Supabase بشكل موحّد لجميع الصفحات
window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// دالة مساعدة للتحقق من جلسة المستخدم في الصفحات المحمية
window.requireAuth = async function () {
  const { data: { session }, error } = await window.supabaseClient.auth.getSession();
  if (error || !session) {
    window.location.href = 'auth.html';
    return null;
  }
  return session.user;
};

// دالة تسجيل الخروج
window.logoutUser = async function () {
  await window.supabaseClient.auth.signOut();
  window.location.href = 'auth.html';
};
