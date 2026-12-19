/**
 * داشبورد این‌لاین مالک — چهار بخش اصلی
 */
import { sanitizeMarkup } from 'lib/keyboards';
import { DEFAULT_CHANNELS } from 'lib/config';

export function ownerPanelHomeText() {
  return (
    'پنل مدیریت مالک\n\n' +
    'چهار بخش اصلی:\n' +
    '• نظارت و بررسی\n' +
    '• مدیریت نیروها\n' +
    '• آمار و گزارش‌ها\n' +
    '• تنظیمات سیستم\n\n' +
    'یک بخش را انتخاب کنید.'
  );
}

export function ownerPanelHomeKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [
        { text: 'نظارت و بررسی', callback_data: 'op:review', style: 'primary' },
        { text: 'مدیریت نیروها', callback_data: 'op:staff', style: 'primary' },
      ],
      [
        { text: 'آمار و گزارش‌ها', callback_data: 'op:stats', style: 'primary' },
        { text: 'تنظیمات سیستم', callback_data: 'op:settings', style: 'primary' },
      ],
    ],
  });
}

export function ownerPanelBackHome() {
  return sanitizeMarkup({
    inline_keyboard: [[{ text: 'بازگشت به منوی اصلی', callback_data: 'op:home', style: 'primary' }]],
  });
}

export function ownerPanelReviewKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: 'پیام‌های در انتظار', callback_data: 'op:pending', style: 'success' }],
      [{ text: 'جستجوی پیام / کاربر', callback_data: 'op:search', style: 'primary' }],
      [{ text: 'پیام کاربران (فیدبک)', callback_data: 'op:feedback', style: 'primary' }],
      [{ text: 'بازگشت', callback_data: 'op:home', style: 'primary' }],
    ],
  });
}

export function ownerPanelStaffKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: 'ادمین‌ها', callback_data: 'staff:admins', style: 'primary' }],
      [{ text: 'ساب‌لیدرها', callback_data: 'staff:subleaders', style: 'primary' }],
      [{ text: 'شیفت‌ها', callback_data: 'op:shifts', style: 'primary' }],
      [{ text: 'آمار ادمین‌ها', callback_data: 'op:adminstats', style: 'primary' }],
      [{ text: 'بازگشت', callback_data: 'op:home', style: 'primary' }],
    ],
  });
}

export function ownerPanelStatsKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: 'داشبورد آماری', callback_data: 'op:dash', style: 'primary' }],
      [{ text: 'آمار ادمین‌ها', callback_data: 'op:adminstats', style: 'primary' }],
      [{ text: 'بازگشت', callback_data: 'op:home', style: 'primary' }],
    ],
  });
}

export function ownerPanelSettingsKeyboard() {
  return sanitizeMarkup({
    inline_keyboard: [
      [{ text: 'ابزار ربات / تنظیمات', callback_data: 'op:tools', style: 'primary' }],
      [{ text: 'بازگشت', callback_data: 'op:home', style: 'primary' }],
    ],
  });
}

export function ownerPanelReviewText() {
  return (
    'نظارت و بررسی\n\n' +
    'صف پیام‌های در انتظار، جستجو و پیام کاربران.'
  );
}

export function ownerPanelStaffText() {
  return (
    'مدیریت نیروها\n\n' +
    'ادمین‌ها، ساب‌لیدرها، شیفت‌ها و عملکرد نیروها.'
  );
}

export function ownerPanelStatsText() {
  return (
    'آمار و گزارش‌ها\n\n' +
    'داشبورد کلی و آمار ادمین‌ها (بر اساس داده‌های موجود).'
  );
}

export function ownerPanelSettingsText() {
  return (
    'تنظیمات سیستم\n\n' +
    'ابزار ربات، عضویت اجباری، ساعت کاری و بن.'
  );
}
