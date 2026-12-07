// الإعدادات المركزية لربط منصة مَدار مع Supabase
const SUPABASE_URL = 'https://cvlgcvbealcmhatmbshw.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9IP_1QIYxpgWRfFqr3FI2w_khbQ_bLp';

window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

window.madarAuthError = function (message) {
  const msg = String(message || '').toLowerCase();
  if (msg.includes('invalid login credentials')) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  if (msg.includes('user already registered')) return 'هذا البريد مسجّل مسبقًا، جرّب تسجيل الدخول.';
  if (msg.includes('password should be at least')) return 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.';
  if (msg.includes('email not confirmed')) return 'يرجى تأكيد بريدك الإلكتروني أولاً.';
  if (msg.includes('invalid email')) return 'صيغة البريد الإلكتروني غير صحيحة.';
  if (msg.includes('rate limit')) return 'محاولات كثيرة متتالية، انتظر قليلًا ثم أعد المحاولة.';
  return 'حدث خطأ: ' + message;
};
