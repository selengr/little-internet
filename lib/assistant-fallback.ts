/** Offline guide when the LLM upstream is down or the API key is invalid. */

export function localAssistantReply(lastUser: string): string {
  const t = lastUser.trim()
  const lower = t.toLowerCase()

  if (/^crypto$|bitcoin|btc|ethereum|نرخ|ارز|کریپتو|بیت/.test(lower) || /crypto/.test(lower)) {
    return (
      'برای بازار: /crypto (قیمت زنده)، /charts (نمودار)، /gold (طلا)، /convert (تبدیل ارز). ' +
      'این راهنماها آموزشی‌اند، نه توصیه سرمایه‌گذاری.'
    )
  }

  if (/^books?$|book|reading|کتاب|خواندن/.test(lower)) {
    return 'برای کتاب و خوندن: /books (لیست پیشنهادی)، /blog (نوشته‌ها)، /studio (تلفظ انگلیسی).'
  }

  if (/poetry|poem|شعر|poet|شاعر/.test(lower)) {
    return 'برای شعر: /poetry — حالت mood و جستجو با PoetryDB (نویسنده یا عنوان).'
  }

  if (/game|arcade|games|بازی|گیم/.test(lower)) {
    return (
      'برای بازی: /games (۷ میز، ?help=1 برای میانبرها) و /games-v2 (دوئل کارت). ' +
      'برای سرگرمی: /jokes، /cat-facts، /dog-facts، /photos.'
    )
  }

  if (/something fun|fun|حوصل|سرگرم/.test(lower)) {
    return (
      'چندتا ایده: /games، /jokes، /poetry، /cat-facts و /dog-facts، /photos، /studio، /qr. ' +
      'هر کدوم یک اتاق کوچک روی Little Internet است.'
    )
  }

  if (/location|where|کجا|مکان|ip/.test(lower)) {
    return 'مکان و IP: /location — نقشه و دادهٔ تقریبی از IP یا GPS.'
  }

  if (/weather|آب.?وهوا|هوا/.test(lower)) {
    return 'برای آب‌وهوا الان صفحهٔ جدا نداریم؛ /location برای شهر و مختصات مفید است.'
  }

  if (/hello|hi|سلام|درود/.test(lower)) {
    return (
      'سلام! من راهنمای Little Internet هستم. بپرس دربارهٔ books، crypto، games، poetry — ' +
      'یا یکی از chipهای پایین را بزن.'
    )
  }

  return (
    'الان به مدل هوش مصنوعی وصل نیستم (کلید InferX رد شد یا تنظیم نشده). ' +
    'همچنان می‌تونی از منوی سایت استفاده کنی: /books، /crypto، /games، /poetry، /location. ' +
    'برای تعمیر چت: کلید inference جدید از console.inferx.net → INFERX_API_KEY در .env.local و Vercel، بعد restart dev.'
  )
}