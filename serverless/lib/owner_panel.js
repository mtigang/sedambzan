/**
 * پنل این‌لاین مالک — منوی تخت دوتایی
 * پیام‌های در انتظار و پیام کاربران فقط در کیبورد اصلی هستند.
 */
import { sanitizeMarkup } from 'lib/keyboards';

export function ownerPanelHomeText() {
  return (
    'پنل مالک\n\n' +
    'امکانات مدیریتی زیر:\n' +
    '• صف و پیام کاربران از کیبورد اصلی\n' +
    '• جستجو، نیروها، شیفت و آمار از این منو'
  );
}

export function ownerPanelHomeKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: '🔎 جستجو', callback_data: 'op:search', style: 'primary' },
        { text: 'مدیریت ادمین‌ها', callback_data: 'op:admins', style: 'primary' },
      ],
      [
        { text: 'ساب‌لیدرها', callback_data: 'op:subleaders', style: 'primary' },
        { text: 'شیفت‌ها', callback_data: 'op:shifts', style: 'primary' },
      ],
      [
        { text: 'آمار ادمین‌ها', callback_data: 'op:adminstats', style: 'primary' },
        { text: 'داشبورد آماری', callback_data: 'op:dash', style: 'primary' },
      ],
      [{ text: 'ابزار ربات', callback_data: 'op:tools', style: 'primary' }],
    ],
  });
}

export function ownerPanelBackHome() {
  return sanitizeMarkup({
    inline_keyboard: [[{ text: 'بازگشت به پنل مالک', callback_data: 'op:home', style: 'primary' }]],
  });
}

export function ownerPanelReviewKeyboard() {
  return ownerPanelHomeKeyboard();
}
export function ownerPanelStaffKeyboard() {
  return ownerPanelHomeKeyboard();
}
export function ownerPanelStatsKeyboard() {
  return ownerPanelHomeKeyboard();
}
export function ownerPanelSettingsKeyboard() {
  return ownerPanelHomeKeyboard();
}
export function ownerPanelReviewText() {
  return ownerPanelHomeText();
}
export function ownerPanelStaffText() {
  return ownerPanelHomeText();
}
export function ownerPanelStatsText() {
  return ownerPanelHomeText();
}
export function ownerPanelSettingsText() {
  return ownerPanelHomeText();
}
