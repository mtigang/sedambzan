/**
 * داشبورد این‌لاین ادمین عادی
 */
import { sanitizeMarkup } from 'lib/keyboards';

export function adminPanelHomeText() {
  return (
    'پنل ادمین\n\n' +
    'فقط امکانات مربوط به وظایف شما:\n' +
    'بررسی پیام، شیفت، عملکرد، فراخوان و پشتیبانی.'
  );
}

export function adminPanelHomeKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: 'پیام‌های در انتظار', callback_data: 'ap:pending', style: 'primary' }],
      [
        { text: 'شیفت من', callback_data: 'ap:shift', style: 'primary' },
        { text: 'عملکرد من', callback_data: 'ap:perf', style: 'primary' },
      ],
      [
        { text: 'فراخوان کانال', callback_data: 'ap:call', style: 'primary' },
        { text: 'حذف پیام کانال', callback_data: 'ap:del', style: 'primary' },
      ],
      [
        { text: 'درخواست کمک', callback_data: 'ap:help', style: 'primary' },
        { text: 'گزارش مشکل', callback_data: 'ap:bug', style: 'primary' },
      ],
      [{ text: 'ارسال به‌عنوان کاربر عادی', callback_data: 'ap:senduser', style: 'primary' }],
    ],
  });
}
