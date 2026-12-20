import { api, db } from 'sdk';
import { eq, desc, and, sql } from 'sdk/db';
import { messages, feedback, shifts, users, channelAdmins } from 'schema';
import {
  WELCOME_TEXT,
  RULES_TEXT,
  BOT_DISABLED_TEXT,
  FEEDBACK_HINT,
  DEFAULT_CHANNELS,
  OWNER_IDS,
  ADMIN_GROUP_IDS,
  CHANNEL_IDS,
  CHANNEL_USERNAMES,
} from 'lib/config';
import {
  userKeyboard,
  adminKeyboard,
  ownerKeyboard,
  dbExportContinueInline,
  ownerCancelShiftsInline,
  backKeyboard,
  settingsKeyboard,
  recentUserMsgsInline,
  channelPickFlagsInline,
  disableModesInline,
  forceJoinInline,
  forceJoinOwnerInline,
  staffPickInline,
  dataAnalysisChannelInline,
  searchKeyboard,
  channelAdminPickKeyboard,
  shiftChannelPickKeyboard,
  postChannelInline,
  sendDestInline,
  activeShiftChannelsInline,
  reviewInline,
  ownerReviewInline,
  searchMsgActionsInline,
  feedbackInline,
  bannedListInline,
  userOpenInline,
  shiftSlotsInline,
  shiftModePickInline,
  adminListInline,
  announceTargetInline,
  userSearchActionsInline,
  msgSearchActionsInline,
  adminFbReplyInline,
  ownerShiftMenuInline,
  ownerShiftChannelPickInline,
  subLeaderShiftDayNavInline,
  reviewNextInline,
  subLeaderKeyboard,
  adminPerfInline,
  adminHelpConfirmInline,
  ownerSubLeaderMenuKeyboard,
  subLeaderPickChannelInline,
  subLeaderListInline,
  subLeaderManageInline,
  subLeaderAnnounceConfirmInline,
  subLeaderAdminsInline,
  flushChannelPickInline,
  purgeUserConfirmInline,
  purgeUserProgressInline,
  sanitizeMarkup,
  btnText,
  flushProgressInline,
  flushConfirmInline,
} from 'lib/keyboards';
// sanitize imported below
import { validateAndFix, normalizeBody, exactBodyKey, bodyIndexSettingKey } from 'lib/validation';
import { setState, getState, clearState } from 'lib/state';
import {
  anonMainKeyboard,
  anonConfirmInline,
  anonRecvInline,
  anonConvActionsInline,
  anonNotifyInline,
  ensureAnonSettings,
  setAnonReceiveEnabled,
  resolveAnonTarget,
  isAnonBlockedEither,
  setAnonBlock,
  clearAnonBlock,
  listAnonBlocks,
  sendAnonymousMessage,
  getAnonMessage,
  getConversation,
  peerIdOfConv,
  isParticipant,
  softDeleteConversationForUser,
  listInbox,
  listConversationsForUser,
  listMessagesInConv,
  markAnonRead,
  reportAnonMessage,
  ANON_TURN_LIMIT,
} from 'lib/anonymous';
import { tehranNow, inRange, hmToMin, periodDateStr, isWorkHours, formatTsJalali, toJalaliDisplay, workHoursClosedText, toFaDigits, buildOwnerShiftSlots, normHm, sortShiftsByPeriod, periodOrd, setWorkHoursConfig, getWorkHoursConfig, buildAvailableShiftSlots, getShiftDayMode } from 'lib/time';
// work hours: setWorkHoursConfig/getWorkHoursConfig exported from same module
// normHm via time
import { resolveUserId, channelMessageLink, channelPublicBase } from 'lib/resolve';
import { buildShiftBoard, formatShiftBoardMessages, buildOwnerChannelDayReport, formatOwnerChannelDayReport, shiftCalendarDate } from 'lib/owner_analytics';
import { setBlocked, listBlockedUsers } from 'lib/users';
import { DB_EXPORT_OWNER_ID, initDbExportJob, processDbExportBatch } from 'lib/db_export';
import {
  getSubLeaderChannel,
  upsertSubLeader,
  deactivateSubLeader,
  listAllSubLeaders,
  listActiveSubLeaders,
  notifySubLeaderAppointed,
  notifySubLeaderChannelChange,
  notifySubLeaderRemoved,
  subLeaderAdmins,
  channelStatsFor,
  assertSubLeaderChannel,
} from 'lib/subleader';
import {
  requireSubLeaderChannel,
  slpMainKeyboard,
  buildHomeText,
} from 'lib/subleader_panel';
import {
  ownerPanelHomeText,
  ownerPanelHomeKeyboard,
} from 'lib/owner_panel';
import {
  adminPanelHomeText,
  adminPanelHomeKeyboard,
} from 'lib/admin_panel';
import {
  ensureChannelsSeeded,
  maybeDeliverPassiveAnnounce,
  activateUserAnnouncement,
  cancelAnnouncement,
  countEligibleAnnounceUsers,
  listAnnouncementsByStatus,
  getAnnouncement,
  countReceipts,
  formatAnnouncementStats,
  announceManageKeyboard,
  announceActivateConfirmInline,
  announceCapPickInline,
  announceDetailInline,
  announceCancelConfirmInline,
  getChannels,
  getChannel,
  isBotOn,
  isChannelOpen,
  isChannelAdMode,
  isFridayMode,
  setFridayMode,
  isQueueBusyMode,
  userNeedsFbGate,
  completeFbGateFeedback,
  FB_GATE_PROMPT_TEXT,
  fbGateWriteKeyboard,
  syncAutoQueueBusy,
  QUEUE_BUSY_TEXT,
  queueBusyUserText,
  forceJoinNeedGate,
  getForceJoinCampaign,
  getForceJoinHistory,
  getForceJoinQueue,
  enqueueForceJoinCampaign,
  clearForceJoinQueue,
  promoteNextForceJoinFromQueue,
  saveForceJoinCampaign,
  getActiveShadowCampaign,
  saveShadowForceJoinState,
  getShadowForceJoinState,
  parseChannelLinkInput,
  inspectChannelForForceJoin,
  forceJoinChannelList,
  forceJoinTitlesText,
  FRIDAY_MODE_TEXT,
  setChannelEnabled,
  setChannelAdMode,
  nextShiftAfterNow,
  activeShiftAdmins,
  settingSet,
  getPassiveUserAnnounce,
  clearPassiveUserAnnounce,
  isOwner,
  upsertUser,
  getUser,
  getRole,
  adminChannels,
  addChannelAdmin,
  recoverAdminsFromHistory,
  purgeOldestMessages,
  findChannelMessageByInternalId,
  shiftPickChannels,
  normalizeChannelKey,
  isUserChannelAdmin,
  canManageOthersShifts,
  getActiveSubLeaderChannel,
  checkReviewAccess,
  dropMessageFromAllReviewBatches,
  dropMessageFromReviewBatch,
  toBoldHtml,
  rememberChannelMessage,
  deleteChannelMessageSafe,

  activeShiftChannelKeys,
  checkInactiveShiftAndCancel,
  restoreMistakenlyCancelledShifts,
  getStatsDashboardText,
  loadUserMessages,
  estimateQueueAhead,
  rememberUserMessageId,
  setPublishStickerFileId,
  getPublishStickerFileId,
  findBodyDuplicate,
  loadWorkHoursFromSettings,
  saveWorkHours,
  saveShiftDayMode,
  getShiftDayModeSetting,
  dedupeActiveShifts,
  cancelAllPermanentShifts,
  cancelInvalidShifts,
  filterPeriodShifts,
  acquireLock,
  releaseLock,
  listAdminsByChannel,
  listAdminsByChannelPage,
  removeChannelAdmin,
  syncAdminsFromGroup,
  syncAllAdminGroups,
  notifyShiftAdmins,
  createReviewBatch,
  adminShiftCard,
  maybeGreetShiftStart,
  pruneReviewBatchToPending,
  clearReviewBatch,
  sendReviewBatch,
  decideMessage,
  finishReviewBatchIfComplete,
  buildAdminStatsPayload,
  testChannels,
  displayName,
  formatReviewerLabel,
  settingGet,
} from 'lib/dbutil';
import { drainAnnouncePiggyback, loadAnnounceJob } from 'lib/announce_drain';
import { drainHolePiggyback, getHoleJob } from 'lib/hole_drain';

async function checkRateLimit(uid) {
  const key = 'rate:' + uid;
  const raw = await settingGet(key, '[]');
  let arr = [];
  try { arr = JSON.parse(raw) || []; } catch (_e) { arr = []; }
  const now = Date.now();
  arr = arr.filter((t) => now - t < 10 * 60 * 1000);
  if (arr.length >= 6) return { ok: false, left: arr.length };
  arr.push(now);
  await settingSet(key, JSON.stringify(arr));
  return { ok: true, left: arr.length };
}

/** آیا الان شیفت فعالی روی حداقل یک کانال هست؟ (برای اجازه ارسال خارج از ساعت کاری) */
async function hasAnyActiveShiftNow() {
  try {
    for (const ck of Object.keys(DEFAULT_CHANNELS || {})) {
      const ads = await activeShiftAdmins(ck);
      if (ads && ads.length) return true;
    }
  } catch (_e) {}
  return false;
}

async function roleKb(uid) {
  const r = await getRole(uid);
  let kb =
    r === 'owner'
      ? ownerKeyboard(uid)
      : r === 'subleader'
        ? subLeaderKeyboard()
        : r === 'admin'
          ? adminKeyboard()
          : userKeyboard();
  return sanitizeMarkup(kb);
}


function extractMedia(message) {
  if (!message) return null;
  if (message.photo && message.photo.length) {
    return { type: 'photo', fileId: message.photo[message.photo.length - 1].file_id };
  }
  if (message.video) return { type: 'video', fileId: message.video.file_id };
  if (message.voice) return { type: 'voice', fileId: message.voice.file_id };
  if (message.audio) return { type: 'audio', fileId: message.audio.file_id };
  if (message.document) return { type: 'document', fileId: message.document.file_id };
  if (message.video_note) return { type: 'video_note', fileId: message.video_note.file_id };
  if (message.sticker) return { type: 'sticker', fileId: message.sticker.file_id };
  return null;
}

function cloneMessageEntities(message) {
  try {
    const raw = (message && (message.entities || message.caption_entities)) || null;
    if (!Array.isArray(raw) || !raw.length) return null;
    return raw.map(function (e) {
      const o = { type: e.type, offset: e.offset, length: e.length };
      if (e.url) o.url = e.url;
      if (e.language) o.language = e.language;
      if (e.custom_emoji_id) o.custom_emoji_id = e.custom_emoji_id;
      if (e.user && e.user.id) o.user = { id: e.user.id };
      return o;
    });
  } catch (_e) {
    return null;
  }
}

async function copyOrSendContent(api, toChatId, message) {
  // اول copyMessage تا بولد/کوچک/لینک/کپشن عیناً حفظ شود
  try {
    await api.copyMessage({
      chat_id: toChatId,
      from_chat_id: message.chat.id,
      message_id: message.message_id,
    });
    return;
  } catch (e) {
    console.error('copyMessage', e);
  }
  const media = extractMedia(message);
  const caption = message.caption || message.text || '';
  const ents = cloneMessageEntities(message);
  if (!media) {
    if (caption) {
      const payload = { chat_id: toChatId, text: caption };
      if (ents) payload.entities = ents;
      await api.sendMessage(payload);
    }
    return;
  }
  const withCap = { chat_id: toChatId };
  if (caption) withCap.caption = caption;
  if (ents && caption) withCap.caption_entities = ents;
  if (media.type === 'photo') await api.sendPhoto(Object.assign({ photo: media.fileId }, withCap));
  else if (media.type === 'video') await api.sendVideo(Object.assign({ video: media.fileId }, withCap));
  else if (media.type === 'voice') {
    await api.sendVoice({ chat_id: toChatId, voice: media.fileId });
    if (caption) {
      const payload = { chat_id: toChatId, text: caption };
      if (ents) payload.entities = ents;
      await api.sendMessage(payload);
    }
  } else if (media.type === 'audio') await api.sendAudio(Object.assign({ audio: media.fileId }, withCap));
  else if (media.type === 'document') await api.sendDocument(Object.assign({ document: media.fileId }, withCap));
  else if (media.type === 'video_note') await api.sendVideoNote({ chat_id: toChatId, video_note: media.fileId });
  else if (media.type === 'sticker') await api.sendSticker({ chat_id: toChatId, sticker: media.fileId });
}



async function sendRecentUserMessages(chatId, offset) {
  const PAGE = 50;
  const off = Math.max(0, Number(offset) || 0);
  let rows = [];
  try {
    rows = (await db.select().from(feedback).all()) || [];
  } catch (e) {
    console.error('recent feedback select', e);
    rows = [];
  }
  rows.sort(function (a, b) {
    return Number(b.id) - Number(a.id);
  });
  const slice = rows.slice(off, off + PAGE);
  const statusLabel = {
    open: '🟡 باز',
    replied: '🟢 پاسخ‌داده‌شده',
    closed: '⚫️ بسته',
  };
  let body =
    '📋 پیام‌های اخیر کاربران (انتقاد/پیشنهاد)\n' +
    'از #' +
    (off + 1) +
    ' تا #' +
    (off + slice.length) +
    ' (جدید→قدیم)\n' +
    'کل: ' +
    rows.length +
    '\n────────────\n';
  if (!slice.length) {
    body += 'هنوز پیامی از طریق انتقادات/پیشنهادات ثبت نشده.';
  } else {
    for (const r of slice) {
      const st = String(r.status || 'open');
      const lab = statusLabel[st] || st;
      let line =
        '#' +
        r.id +
        ' ' +
        lab +
        ' | u:' +
        r.userId +
        '\n';
      line += '💬 ' + String(r.content || '').replace(/\s+/g, ' ').slice(0, 90);
      const reply = r.ownerReply ?? r.owner_reply;
      if (reply) {
        line += '\n↳ پاسخ مالک: ' + String(reply).replace(/\s+/g, ' ').slice(0, 90);
      } else if (st === 'closed') {
        line += '\n↳ بسته شد (بدون متن پاسخ)';
      } else {
        line += '\n↳ هنوز پاسخ داده نشده';
      }
      line += '\n────────────\n';
      if ((body + line).length > 3900) {
        body += '…\n';
        break;
      }
      body += line;
    }
  }
  const nextOff = off + PAGE;
  const hasMore = nextOff < rows.length;
  const markup = hasMore
    ? recentUserMsgsInline(nextOff)
    : sanitizeMarkup({
        inline_keyboard: [[{ text: 'پایان لیست', callback_data: 'recent_msgs_end', style: 'primary' }]],
      });
  await api.sendMessage({
    chat_id: chatId,
    text: body,
    reply_markup: markup,
  });
}


export default async function (message) {
  let idemKeyFinal = null;
  try {
    if (!message?.chat) return;
    const chatId = message.chat.id;
    const userId = message.from?.id;
    const text = (message.text || '').trim();

    // گروه: هیچ ثبت ادمین خودکاری نیست
    if (message.chat.type && message.chat.type !== 'private') return;
    if (!userId) return;

    // —— ضد پردازش دوباره (retry تلگرام / timeout)
    const telegramMsgId = message.message_id;
    const idemKey =
      telegramMsgId != null ? 'idem:tg:' + chatId + ':' + telegramMsgId : null;
    if (idemKey) {
      try {
        const already = await settingGet(idemKey, '');
        if (already === '1' || already === 'pending') {
          console.log('skip duplicate telegram message', idemKey, already);
          return;
        }
        // قفل زودهنگام تا retry موازی insert نزند
        await settingSet(idemKey, 'pending');
        idemKeyFinal = idemKey;
      } catch (e) {
        console.error('idempotency', e);
      }
    }

    await ensureChannelsSeeded();
    try { await loadWorkHoursFromSettings(); } catch (_e) {}
    try {
      await upsertUser(message.from);
    } catch (e) {
      console.error('upsert', e);
    }

    // همگام‌سازی خودکار حذف شد — فقط از دکمه مالک (برای جلوگیری از تایم‌اوت)

    const u = await getUser(userId);
    if (u?.blocked && !isOwner(userId)) {
      await api.sendMessage({
        chat_id: chatId,
        text:
          '🚫 از ربات مسدود شدی.\n\nامکان استفاده از هیچ‌کدام از خدمات ربات وجود ندارد.',
      });
      return;
    }

    const owner = isOwner(userId);
    const role = await getRole(userId);

    // اطلاعیهٔ کاربران عادی: با هر تعامل یک‌بار ارسال + سنجاق (بدون ارسال انبوه)
    if (!owner && role === 'user') {
      try {
        await maybeDeliverPassiveAnnounce(userId, chatId);
      } catch (_pa) {}
    }

    // تحویل خودکار Pending حذف شد: فقط با دکمه «📥 پیام‌های در انتظار» (Batch)

    let state = null;
    try {
      state = await getState(userId);
    } catch (_) {}

    // —— عضویت اجباری: فقط کاربر عادی؛ هر دکمه/استارت ——
    // مالک در حال تنظیم کمپین (state) از گیت رد شود
    const ownerFjSetup =
      owner &&
      state &&
      (state.kind === 'force_join_link' ||
        state.kind === 'force_join_count' ||
        state.kind === 'force_join_need_id' ||
        state.kind === 'force_join_hidden_link' ||
        state.kind === 'force_join_hidden_count' ||
        state.kind === 'force_join_hidden_need_id');
    if (!ownerFjSetup) {
      try {
        const campGate = await forceJoinNeedGate(userId);
        if (campGate) {
          const tname = forceJoinTitlesText(campGate);
          await api.sendMessage({
            chat_id: chatId,
            text: '🔐 برای استفاده از ربات عضو «' + tname + '» شوید، بعد تأیید کنید.',
            reply_markup: sanitizeMarkup(forceJoinInline(campGate)),
          });
          return;
        }
      } catch (e) {
        console.error('forceJoin gate', e);
      }
    }

    // مالک: تنظیم استیکر انتشار — استیکر را با کپشن/متن «ستیکر انتشار» بفرست
    if (owner && (text === 'ستیکر انتشار' || text === '/sticker_publish')) {
      await setState(userId, 'set_publish_sticker', {});
      await api.sendMessage({
        chat_id: chatId,
        text:
          'الان همان استیکری که بعد از انتشار برای کاربر می‌رود را بفرست.\n' +
          '(Document ID کلاینت کافی نیست — باید خود استیکر را برای همین ربات بفرستی.)',
        reply_markup: await roleKb(userId),
      });
      return;
    }

    // مالک: تنظیم استیکر انتشار — استیکر را با کپشن/متن «ستیکر انتشار» بفرست
    if (owner && message.sticker && message.sticker.file_id) {
      const cap = String(message.caption || text || '').trim();
      const want =
        cap === 'ستیکر انتشار' ||
        cap === '/sticker_publish' ||
        cap === 'set_publish_sticker' ||
        (state && state.kind === 'set_publish_sticker');
      if (want) {
        try {
          await setPublishStickerFileId(message.sticker.file_id);
          await clearState(userId);
          await api.sendMessage({
            chat_id: chatId,
            text:
              '✅ استیکر انتشار ذخیره شد.\n' +
              'از این به بعد بعد از تأیید پیام، همین استیکر برای کاربر ارسال می‌شود.\n' +
              'file_id:\n<code>' +
              String(message.sticker.file_id).replace(/</g, '') +
              '</code>',
            parse_mode: 'HTML',
            reply_markup: await roleKb(userId),
          });
        } catch (e) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'خطا در ذخیره استیکر: ' + String((e && e.message) || e).slice(0, 120),
            reply_markup: await roleKb(userId),
          });
        }
        return;
      }
    }

    if (text === '/start' || text.startsWith('/start ')) {
      try {
        await db
          .update(users)
          .set({
            started: 1,
            username: message.from?.username || null,
            firstName: message.from?.first_name || null,
            lastName: message.from?.last_name || null,
            lastSeen: new Date(),
          })
          .where(eq(users.userId, userId))
          .run();
      } catch (e) {
        console.error('mark started', e);
      }
      try {
        await clearState(userId);
      } catch (_) {}
      try {
        await api.setMyCommands({
          commands: [{ command: 'start', description: 'راه‌اندازی مجدد ربات' }],
        });
      } catch (e) {
        console.error('setMyCommands', e);
      }
      let startText = WELCOME_TEXT;
      if (owner) {
        try {
          const fri = await isFridayMode();
          const botOn = await isBotOn();
          const lines = ['📡 وضعیت لحظه‌ای ربات'];
          if (!botOn) lines.push('🔴 ربات خاموش است');
          else if (fri) lines.push('🌙 حالت جمعه فعال است');
          else lines.push('🟢 ربات فعال است');
          for (const [ck, conf] of Object.entries(DEFAULT_CHANNELS || {})) {
            let on = true;
            try { on = await isChannelOpen(ck); } catch (_e) {}
            lines.push('• ' + (conf.title || ck) + ': ' + (on ? 'روشن' : 'خاموش'));
          }
          startText = lines.join('\n') + '\n\n' + WELCOME_TEXT;
        } catch (_e) {}
      }
      // منوی کامندها (سه خط کنار کادر تایپ). web_app و commands همزمان نمی‌شوند — مینی‌اپ حذف شد.
      try {
        await api.setChatMenuButton({
          chat_id: chatId,
          menu_button: { type: 'commands' },
        });
      } catch (e) {
        console.error('setChatMenuButton commands', e);
      }
      await api.sendMessage({
        chat_id: chatId,
        text: startText,
        reply_markup: await roleKb(userId),
      });
      return;
    }

    if (text === '◀️ بازگشت') {
      const sk = state && state.kind ? String(state.kind) : '';
      // جستجو: یک مرحله عقب → منوی نوع جستجو (نه منوی اصلی)
      if (
        owner &&
        (sk === 'search_msg' ||
          sk === 'search_user' ||
          sk === 'search_msg_wait' ||
          sk === 'search_user_wait')
      ) {
        try {
          await clearState(userId);
        } catch (_) {}
        await api.sendMessage({
          chat_id: chatId,
          text: 'نوع جستجو:',
          reply_markup: searchKeyboard(),
        });
        return;
      }
      if (owner && sk === 'announce_wait_text') {
        try {
          await clearState(userId);
        } catch (_) {}
        await api.sendMessage({
          chat_id: chatId,
          text: 'برگشتی به منوی اصلی 🪼',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      try {
        await clearState(userId);
      } catch (_) {}
      await api.sendMessage({
        chat_id: chatId,
        text: 'برگشتی به منوی اصلی 🪼',
        reply_markup: await roleKb(userId),
      });
      return;
    }


    // ——— مالک: دریافت متن/مدیا برای ارسال به کانال (اولویت بالا) ———
    if (owner && state && state.kind === 'post_text') {
      const hasContent =
        !!(text && String(text).trim()) ||
        !!(message.photo || message.video || message.voice || message.audio ||
          message.document || message.video_note || message.sticker);
      if (!hasContent) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'متن یا مدیا بفرستید، یا ◀️ بازگشت.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }
      const media = extractMedia(message);
      const chKey = String(state.channelKey || '');
      let postEntities = null;
      try {
        postEntities = cloneMessageEntities(message);
      } catch (_e) {}
      await setState(userId, 'post_confirm', {
        channelKey: chKey,
        postText: text || message.caption || '',
        postEntities: postEntities,
        media: media,
        fromChatId: chatId,
        fromMsgId: message.message_id,
      });
      const preview =
        media && media.type
          ? '[' + media.type + '] ' + (text || message.caption || '')
          : text || '(مدیا)';
      await api.sendMessage({
        chat_id: chatId,
        text:
          'ارسال به «' +
          ((DEFAULT_CHANNELS[chKey] && DEFAULT_CHANNELS[chKey].title) || chKey) +
          '»:\n\n' +
          String(preview).slice(0, 3500) +
          '\n\nتأیید می‌کنید؟',
        reply_markup: sanitizeMarkup({
          inline_keyboard: [
            [
              { text: '✅ تأیید ارسال', callback_data: 'post_yes', style: 'success' },
              { text: '❌ انصراف', callback_data: 'post_no', style: 'danger' },
            ],
          ],
        }),
      });
      return;
    }


    // ========== USER ==========
    
    // ——— فراخوان کانال (ادمین / ساب‌لیدر با شیفت فعال) ———
    // ——— حذف پیام کانال (ادمین/ساب‌لیدر فقط در شیفت، فقط پیام‌های تأیید خودشان، حداکثر ۱۰) ———
    if ((role === 'admin' || role === 'subleader') && text === '🗑 حذف پیام کانال') {
      try {
        const keys = await activeShiftChannelKeys(userId);
        if (!keys || !keys.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: '⏰ فقط در زمان شیفت فعال می‌توانید پیام کانال را حذف کنید.\nالان شیفت فعالی ندارید.',
            reply_markup: await roleKb(userId),
          });
          return;
        }
        const titles = keys
          .map(function (k) {
            return (DEFAULT_CHANNELS[k] && DEFAULT_CHANNELS[k].title) || k;
          })
          .join('، ');
        await setState(userId, 'admin_del_ch');
        await api.sendMessage({
          chat_id: chatId,
          text:
            '🗑 حذف پیام کانال\n\n' +
            '• فقط پیام‌هایی که خودتان تأیید کرده‌اید\n' +
            '• فقط کانال شیفت فعلی: ' +
            titles +
            '\n' +
            '• حداکثر ۱۰ لینک در هر ارسال\n\n' +
            'لینک عمومی پیام(ها) را بفرستید (هر خط یک لینک):\n' +
            'مثال:\nhttps://t.me/callMeAraIl/12345',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('admin del btn', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا',
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }

    if ((role === 'admin' || role === 'subleader') && state?.kind === 'admin_del_ch' && text) {
      try {
        const keys = await activeShiftChannelKeys(userId);
        if (!keys || !keys.length) {
          await clearState(userId);
          await api.sendMessage({
            chat_id: chatId,
            text: '⏰ شیفت شما تمام شده؛ حذف لغو شد.',
            reply_markup: await roleKb(userId),
          });
          return;
        }
        const allowCh = {};
        for (const k of keys) {
          allowCh[String(k)] = true;
          const nk = normalizeChannelKey(k);
          if (nk) allowCh[nk] = true;
        }
        const unameToKey = {};
        for (const [k, u] of Object.entries(CHANNEL_USERNAMES || {})) {
          unameToKey[String(u).toLowerCase()] = k;
        }
        const idToChat = {};
        for (const [k, cid] of Object.entries(CHANNEL_IDS || {})) {
          idToChat[String(cid)] = k;
          idToChat[String(cid).replace(/^-100/, '')] = k;
        }
        const lines = String(text)
          .split(/[\n\r]+/)
          .map(function (l) {
            return String(l || '').trim();
          })
          .filter(Boolean);
        if (!lines.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'حداقل یک لینک بفرستید.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        if (lines.length > 10) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'حداکثر ۱۰ لینک در هر بار. الان ' + lines.length + ' خط فرستادید.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        const results = [];
        for (const line of lines) {
          let channelKey = null;
          let chatIdCh = null;
          let msgId = null;
          const pub = line.match(/t\.me\/([A-Za-z0-9_]+)\/(\d+)/i);
          const priv = line.match(/t\.me\/c\/(\d+)\/(\d+)/i);
          if (pub) {
            channelKey = unameToKey[String(pub[1]).toLowerCase()] || null;
            msgId = Number(pub[2]);
            if (channelKey && CHANNEL_IDS[channelKey]) chatIdCh = CHANNEL_IDS[channelKey];
          } else if (priv) {
            const bare = String(priv[1]);
            msgId = Number(priv[2]);
            channelKey = idToChat[bare] || idToChat['-100' + bare] || null;
            if (channelKey && CHANNEL_IDS[channelKey]) chatIdCh = CHANNEL_IDS[channelKey];
          }
          if (!channelKey || !chatIdCh || !msgId) {
            results.push('❌ نامعتبر: ' + line.slice(0, 60));
            continue;
          }
          if (!allowCh[channelKey] && !allowCh[normalizeChannelKey(channelKey) || '']) {
            results.push('❌ خارج از شیفت شما: ' + ((DEFAULT_CHANNELS[channelKey] && DEFAULT_CHANNELS[channelKey].title) || channelKey));
            continue;
          }
          let internalId = null;
          try {
            const mapVal = await settingGet('chmsg:' + channelKey + ':' + msgId, '');
            if (mapVal) internalId = Number(String(mapVal).split('|')[0]) || Number(mapVal);
          } catch (_e) {}
          if (internalId) {
            let row = null;
            try {
              const rows =
                (await db
                  .select()
                  .from(messages)
                  .where(eq(messages.id, internalId))
                  .all()) || [];
              row = rows[0] || null;
            } catch (_e) {}
            if (row) {
              if (String(row.status) !== 'approved') {
                results.push('❌ #' + internalId + ' تأییدشده نیست');
                continue;
              }
              if (Number(row.reviewedBy) !== Number(userId)) {
                results.push(
                  '❌ #' + internalId + ' را شما تأیید نکرده‌اید (فقط تأییدکننده می‌تواند حذف کند)'
                );
                continue;
              }
            }
          }
          try {
            const delResAdm = await deleteChannelMessageSafe(chatIdCh, msgId);
            if (!delResAdm.ok) throw new Error(delResAdm.error || 'delete failed');
            results.push(
              '✅ از کانال حذف شد · «' +
                ((DEFAULT_CHANNELS[channelKey] && DEFAULT_CHANNELS[channelKey].title) || channelKey) +
                '» · #' +
                msgId +
                (internalId ? ' (داخلی #' + internalId + ')' : '')
            );
          } catch (e) {
            const em = (e && (e.description || e.message)) || String(e);
            results.push('❌ حذف #' + msgId + ' · ' + String(em).slice(0, 100));
          }
        }
        await api.sendMessage({
          chat_id: chatId,
          text:
            '🗑 نتیجه حذف\n────────────\n' +
            results.join('\n') +
            '\n\nلینک بعدی را بفرستید یا ◀️ بازگشت.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('admin_del_ch', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در حذف: ' + ((e && (e.message || e.description)) || e),
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      }
      return;
    }

    if ((role === 'admin' || role === 'subleader') && (text === '📌 فراخوان کانال' || text === '📢 فراخوان کانال')) {
      try {
        const keys = await activeShiftChannelKeys(userId);
        if (!keys || !keys.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: '⏰ الان در هیچ کانالی شیفت فعال ندارید.\nوقتی شیفت‌تان شروع شد دوباره امتحان کنید.',
            reply_markup: await roleKb(userId),
          });
          return;
        }
        const chans = keys.map(function (k) {
          return { key: k, title: (DEFAULT_CHANNELS[k] && DEFAULT_CHANNELS[k].title) || k };
        });
        await api.sendMessage({
          chat_id: chatId,
          text: '📌 فراخوان در کدام کانال ارسال و سنجاق شود؟\n(فقط کانال‌هایی که همین الان شیفت دارید)',
          reply_markup: sanitizeMarkup(activeShiftChannelsInline(chans)),
        });
      } catch (e) {
        console.error('callout menu', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا: ' + (e && e.message ? e.message : String(e)),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }

    // گزارش مشکل ادمین → مالک
    if (state?.kind === 'admin_bug' && text && text !== '/start' && text !== '◀️ بازگشت') {
      try {
        const me = await getUser(userId);
        const who = displayName(me, userId);
        const payload =
          '🐞 گزارش ادمین\nاز: ' +
          who +
          ' | ' +
          userId +
          '\n\n' +
          String(text).slice(0, 3500);
        for (const oid of OWNER_IDS || []) {
          try {
            await api.sendMessage({ chat_id: Number(oid), text: payload });
          } catch (_e) {}
        }
        await clearState(userId);
        await api.sendMessage({
          chat_id: chatId,
          text: '✅ گزارش برای مالک ارسال شد. ممنون.',
          reply_markup: await roleKb(userId),
        });
      } catch (e) {
        console.error('admin_bug', e);
        await api.sendMessage({ chat_id: chatId, text: 'ارسال گزارش ناموفق', reply_markup: await roleKb(userId) });
      }
      return;
    }

        // ویرایش پیام توسط ادمین
    if (state && state.kind === 'edit_msg' && text && text !== '◀️ بازگشت') {
      const mid = Number(state.msgId);
      await clearState(userId);
      try {
        const rows = (await db.select().from(messages).where(eq(messages.id, mid)).all()) || [];
        const row = rows[0];
        if (!row || String(row.status) !== 'pending') {
          await api.sendMessage({
            chat_id: chatId,
            text: 'این پیام دیگر در انتظار نیست.',
            reply_markup: await roleKb(userId),
          });
          return;
        }
        // دسترسی
        if (!isOwner(userId)) {
          const acc = await checkReviewAccess(userId, row);
          if (!acc.ok) {
            await api.sendMessage({ chat_id: chatId, text: acc.text || 'دسترسی ندارید', reply_markup: await roleKb(userId) });
            return;
          }
        }
        let newText = String(text).trim().replace(/\s*[.]\s*$/, '').replace(/\s+$/, '') + ' .';
        const conf = DEFAULT_CHANNELS[row.channelKey];
        if (!conf || !conf.chatId) {
          await api.sendMessage({ chat_id: chatId, text: 'کانال پیکربندی نشده', reply_markup: await roleKb(userId) });
          return;
        }
        // رزرو + انتشار
        try {
          await db.update(messages).set({ status: 'publishing' }).where(and(eq(messages.id, mid), eq(messages.status, 'pending'))).run();
        } catch (_e) {}
        let sent = null;
        try {
          sent = await api.sendMessage({
            chat_id: conf.chatId,
            text: toBoldHtml(newText),
            parse_mode: 'HTML',
          });
        } catch (e) {
          try { await db.update(messages).set({ status: 'pending' }).where(eq(messages.id, mid)).run(); } catch (_e) {}
          await api.sendMessage({ chat_id: chatId, text: 'ارسال ناموفق: ' + (e.message || e), reply_markup: await roleKb(userId) });
          return;
        }
        await db.update(messages).set({
          status: 'approved',
          content: newText,
          reviewedBy: Number(userId),
          reviewedAt: new Date(),
        }).where(eq(messages.id, mid)).run();
        try { await dropMessageFromReviewBatch(userId, mid); } catch (_e) {}
        try { dropMessageFromAllReviewBatches(mid).catch(function(){}); } catch (_e) {}
        const link = channelMessageLink(conf.chatId, sent && sent.message_id, row.channelKey);
        await api.sendMessage({
          chat_id: chatId,
          text: '✅ ویرایش و منتشر شد #' + mid + (link ? '\n' + link : ''),
          reply_markup: await roleKb(userId),
        });
        try {
          await api.sendMessage({
            chat_id: row.userId,
            text: 'پیامت بعد ویرایش رفت رو کانال 🎉' + (link ? '\n\nببینش:\n' + link : ''),
          });
        } catch (_e) {}
      } catch (e) {
        console.error('edit_msg', e);
        await api.sendMessage({ chat_id: chatId, text: 'خطا در ویرایش', reply_markup: await roleKb(userId) });
      }
      return;
    }


    if ((text === '🗑 حذف پیام‌های خودم' || text === '🗑 حذف پیام')) {
      await setState(userId, 'user_del_own');
      await api.sendMessage({
        chat_id: chatId,
        text:
          '🗑 می‌خوای یکی از پیام‌های منتشرشده‌ت رو پاک کنی؟\n\n' +
          'آیدی پیام (#123) یا لینک عمومی کانال رو بفرست 🩵\n' +
          'همون لحظه از کانال حذف می‌شه 🩵',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    if (state?.kind === 'user_del_own' && text && !owner) {
      try {
        let mid = null;
        let channelKey = null;
        let channelMsgId = null;
        const num = String(text).replace(/^#/, '').trim();
        if (/^\d+$/.test(num)) {
          mid = Number(num);
        } else if (text.includes('t.me/')) {
          const pub = text.match(/t\.me\/([A-Za-z0-9_]+)\/(\d+)/i);
          const priv = text.match(/t\.me\/c\/(\d+)\/(\d+)/i);
          if (pub) {
            const uname = String(pub[1]).toLowerCase();
            for (const [k, u] of Object.entries(CHANNEL_USERNAMES || {})) {
              if (String(u).toLowerCase() === uname) channelKey = k;
            }
            channelMsgId = Number(pub[2]);
          } else if (priv) {
            channelMsgId = Number(priv[2]);
            const bare = String(priv[1]);
            for (const [k, cid] of Object.entries(CHANNEL_IDS || {})) {
              if (String(cid).replace(/^-100/, '') === bare || String(cid) === '-100' + bare) channelKey = k;
            }
          }
          if (channelKey && channelMsgId) {
            try {
              const mapVal = await settingGet('chmsg:' + channelKey + ':' + channelMsgId, '');
              if (mapVal) mid = Number(String(mapVal).split('|')[0]) || Number(mapVal);
            } catch (_e) {}
          }
        }
        if (!mid) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'پیام پیدا نشد. آیدی عددی یا لینک معتبر بفرستید.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        const rows = (await db.select().from(messages).where(eq(messages.id, mid)).all()) || [];
        const row = rows[0];
        if (!row || Number(row.userId) !== Number(userId)) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'این پیام متعلق به شما نیست یا یافت نشد.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        if (String(row.status) !== 'approved') {
          await api.sendMessage({
            chat_id: chatId,
            text: 'فقط پیام‌های منتشرشده رو می‌تونی پاک کنی 🌬\nاگه هنوز تو صفه، از «📊 وضعیت پیام من» لغوش کن 🩵',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        // حذف مستقیم از کانال بدون تأیید مالک
        let chatIdCh = null;
        let chMid = channelMsgId;
        const ck = String(row.channelKey || channelKey || '');
        if (ck && CHANNEL_IDS[ck]) chatIdCh = CHANNEL_IDS[ck];
        if (!chMid) {
          try {
            const rev = await settingGet('msgch:' + mid, '');
            if (rev && String(rev).includes(':')) {
              const p = String(rev).split(':');
              chMid = Number(p[1]);
              if (!chatIdCh && p[0] && CHANNEL_IDS[p[0]]) chatIdCh = CHANNEL_IDS[p[0]];
            }
          } catch (_e) {}
        }
        if (!chatIdCh || !chMid) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'این پیام رو تو کانال پیدا نکردم 🌬\nلینک عمومی همون پیام رو بفرست 🩵',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        try {
          const delRes = await deleteChannelMessageSafe(chatIdCh, chMid);
          if (!delRes.ok) {
            // حذف ناموفق → فقط همان پیام کانال را با متن جایگزین ویرایش کن
            let edited = false;
            let editErr = '';
            try {
              await api.editMessageText({
                chat_id: chatIdCh,
                message_id: chMid,
                text: 'محتوا حذف شده است',
              });
              edited = true;
            } catch (eEdit) {
              editErr = String((eEdit && (eEdit.description || eEdit.message)) || eEdit || '').slice(0, 180);
              console.error('user_del fallback edit', eEdit);
            }
            if (edited) {
              try {
                await settingSet('user_del_ok:' + userId, String(delCount + 1));
              } catch (_e) {}
              await clearState(userId);
              await api.sendMessage({
                chat_id: chatId,
                text:
                  'حذف مستقیم ممکن نشد؛ محتوای پیام #' +
                  mid +
                  ' در کانال با «محتوا حذف شده است» جایگزین شد.\n' +
                  'سهمیه باقی‌مونده: ' +
                  (5 - (delCount + 1)) +
                  ' از ۵',
                reply_markup: sanitizeMarkup(backKeyboard()),
              });
              return;
            }
            await api.sendMessage({
              chat_id: chatId,
              text:
                'حذف از کانال ممکن نشد و ویرایش جایگزین هم ناموفق بود 🌬\n' +
                String(delRes.error || '').slice(0, 120) +
                (editErr ? '\nویرایش: ' + editErr : ''),
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
        } catch (eDel) {
          console.error('user_del direct', eDel);
          let edited = false;
          let editErr = '';
          try {
            await api.editMessageText({
              chat_id: chatIdCh,
              message_id: chMid,
              text: 'محتوا حذف شده است',
            });
            edited = true;
          } catch (eEdit) {
            editErr = String((eEdit && (eEdit.description || eEdit.message)) || eEdit || '').slice(0, 180);
            console.error('user_del fallback edit catch', eEdit);
          }
          if (edited) {
            try {
              await settingSet('user_del_ok:' + userId, String(delCount + 1));
            } catch (_e) {}
            await clearState(userId);
            await api.sendMessage({
              chat_id: chatId,
              text:
                'حذف مستقیم ممکن نشد؛ محتوای پیام #' +
                mid +
                ' در کانال با «محتوا حذف شده است» جایگزین شد.\n' +
                'سهمیه باقی‌مونده: ' +
                (5 - (delCount + 1)) +
                ' از ۵',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          await api.sendMessage({
            chat_id: chatId,
            text:
              'حذف از کانال ممکن نشد و ویرایش جایگزین هم ناموفق بود.\n' +
              String((eDel && (eDel.description || eDel.message)) || eDel).slice(0, 120) +
              (editErr ? '\nویرایش: ' + editErr : ''),
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        try {
          await settingSet('user_del_ok:' + userId, String(delCount + 1));
        } catch (_e) {}
        await clearState(userId);
        await api.sendMessage({
          chat_id: chatId,
          text:
            '✅ پیام #' +
            mid +
            ' از کانال پاک شد 🎀\nسهمیه باقی‌مونده: ' +
            (5 - (delCount + 1)) +
            ' از ۵ 💚',
          reply_markup: await roleKb(userId),
        });
      } catch (e) {
        console.error('user_del_own', e);
        await api.sendMessage({ chat_id: chatId, text: 'خطا', reply_markup: await roleKb(userId) });
      }
      return;
    }


    // ادمین: ارسال مثل کاربر عادی — مستقیم در کانال، بدون نیاز به شیفت
        if ((role === 'admin' || role === 'subleader') && text === '📝 ارسال پیام به صورت کاربر عادی') {
      if (!(await isBotOn())) {
        await api.sendMessage({ chat_id: chatId, text: BOT_DISABLED_TEXT, reply_markup: await roleKb(userId) });
        return;
      }
      if (await isFridayMode()) {
        await api.sendMessage({ chat_id: chatId, text: FRIDAY_MODE_TEXT, reply_markup: await roleKb(userId) });
        return;
      }
      await setState(userId, 'admin_as_user');
      await api.sendMessage({
        chat_id: chatId,
        text:
          '📝 ارسال مستقیم به کانال (مثل کاربر عادی)\n\n' +
          'پیامتون با «صدام بزن / این کاربر / تو زندگی بعدی / من فکر میکردم / کاش / دلم میخواد» شروع بشه.\n\n' +
          'سیاسی و بی‌احترامی و حاوی کلمات ناسزا نباشه.\n\n' +
          'پیام شما بدون صف، مستقیم در کانال منتشر می‌شود.\n' +
          '(حتی بدون شیفت — مگر ربات/کانال غیرفعال باشد)\n\n' +
          'با تشکر مدیریت مجموعه آرال',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

if (text === '📝 ارسال پیام') {
      if (!(await isBotOn()) && !owner) {
        await api.sendMessage({ chat_id: chatId, text: BOT_DISABLED_TEXT, reply_markup: await roleKb(userId) });
        return;
      }
      if (!owner && (await isFridayMode())) {
        await api.sendMessage({
          chat_id: chatId,
          text: FRIDAY_MODE_TEXT,
          reply_markup: await roleKb(userId),
        });
        return;
      }
      // صف شلوغ بعد از تشخیص کانال پیام چک می‌شود (نه سراسری)
      if (!owner && !isWorkHours()) {
        // اگر مالک شیفت خارج از ساعت کاری داده و الان فعال است → اجازه بده
        const anyShift = await hasAnyActiveShiftNow();
        if (!anyShift) {
          await api.sendMessage({
            chat_id: chatId,
            text: workHoursClosedText(),
            reply_markup: await roleKb(userId),
          });
          return;
        }
      }
      await setState(userId, 'user_send');
      await api.sendMessage({
        chat_id: chatId,
        text: RULES_TEXT,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    if ((text === '📢 لیست چنل‌های مجموعه آرال' || text === '📢 آرال')) {
      const lines = ['📢 چنل‌های مجموعه آرال 🐳', 'انتخاب کن و سر بزن بهمون', ''];
      for (const c of Object.values(DEFAULT_CHANNELS || {})) {
        lines.push('• ' + c.title);
        const un = CHANNEL_USERNAMES[c.key];
        if (un) lines.push('https://t.me/' + un);
        else {
          const id = String(c.chatId || '');
          if (id.startsWith('-100')) lines.push('https://t.me/c/' + id.slice(4));
        }
        lines.push('');
      }
      await api.sendMessage({
        chat_id: chatId,
        text: lines.join('\n').trim(),
        reply_markup: await roleKb(userId),
      });
      return;
    }

    if ((text === '📊 وضعیت پیام من' || text === '📊 پیگیری پیام')) {
      let list = [];
      try {
        list = await loadUserMessages(userId, 15, { maxScan: 20000, maxRounds: 25 });
      } catch (eSt) {
        console.error('status msgs', eSt);
        await api.sendMessage({
          chat_id: chatId,
          text: 'اوه وضعیت الان بالا نیومد 🌬\nیه لحظه بعد دوباره بزن 🩵',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      if (!list.length) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'هنوز چیزی نفرستادی که پیگیری کنیم 🎀\nاول از «📝 ارسال پیام» یکی بفرست ✨',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      function statusTimeline(st, id) {
        const s = String(st || '');
        // فقط برای پیام‌های در انتظار تایم‌لاین کامل
        if (s === 'pending' || s === 'publishing') {
          let step = s === 'publishing' ? 3 : 2;
          const labels = [
            'ثبت شد',
            'تو صف بررسیه !',
            'ادمین داره می‌بینه',
            'تأیید شد',
            'پیامتو توی چنل گذاشتیم ! 🐳',
          ];
          let t = '📍 #' + id + '\n';
          for (let i = 0; i < labels.length; i++) {
            const mark = i < step ? '●' : '○';
            const tail = i < labels.length - 1 ? '\n│' : '';
            t += mark + ' ' + labels[i] + tail + '\n';
          }
          return t.replace(/\n\|\n/g, '\n│\n');
        }
        // approved / rejected — فقط شناسه
        return '📍 #' + id;
      }
      let body = '📊 پیگیری پیام‌های تو 🫧\n' + list.length + ' تای اخیر\n\n';
      const cancelRows = [];
      for (const row of list) {
        const st = String(row.status || '');
        const short = (row.content || '').replace(/\n/g, ' ').slice(0, 70);
        const when = formatTsJalali(row.submittedAt);
        const badge =
          st === 'approved'
            ? '🟢 منتشر شده'
            : st === 'rejected'
              ? '🔴 رد شده'
              : st === 'publishing'
                ? '⏳ داره می‌ره کانال'
                : '🔵 تو صف';
        let queueLine = '';
        if (st === 'pending' || st === 'publishing') {
          try {
            const qinfo = await estimateQueueAhead(
              String(row.channelKey || row.channel_key || ''),
              Number(row.id),
              12000
            );
            const ahead = Number(qinfo && qinfo.ahead) || 0;
            const pos = ahead + 1;
            const ck = String(row.channelKey || row.channel_key || '');
            const chTitle =
              (DEFAULT_CHANNELS[ck] && DEFAULT_CHANNELS[ck].title) || ck || 'کانال';
            if (ahead > 0) {
              queueLine =
                '\nصبور باش ! تو صف { ' +
                chTitle +
                ' } حدودا نفر ' +
                toFaDigits(String(pos)) +
                ' هستی { یعنی ' +
                toFaDigits(String(ahead)) +
                ' تا جلوتر از توست }';
            } else {
              queueLine =
                '\nصبور باش ! تقریباً اول صف { ' + chTitle + ' } هستی';
            }
          } catch (_eQ) {}
        }
        body +=
          badge +
          '\n' +
          statusTimeline(st, row.id) +
          '\n' +
          short +
          (short.length >= 70 ? '…' : '') +
          '\n🕐 ' +
          when +
          queueLine +
          '\n────────────\n';
        if (st === 'pending') {
          cancelRows.push([
            {
              text: '#' + row.id,
              callback_data: 'ucancel:' + row.id,
              style: 'danger',
            },
          ]);
        }
      }
      if (cancelRows.length) {
        body += '\nاگه منصرف شدی، روی شماره پیام بزن تا از صف بیاد بیرون:';
      }
      const markup = cancelRows.length
        ? sanitizeMarkup({ inline_keyboard: cancelRows.concat([[{ text: 'بستن', callback_data: 'ucancel_close', style: 'primary' }]]) })
        : await roleKb(userId);
      await api.sendMessage({
        chat_id: chatId,
        text: body,
        reply_markup: markup,
      });
      return;
    }

    
    
    // —— سیستم پیام ناشناس ——
    if ((text === '🕶 پیام ناشناس' || text === '🕶 ناشناس به مشترکین آرال')) {
      await clearState(userId);
      await ensureAnonSettings(userId);
      await api.sendMessage({
        chat_id: chatId,
        text:
          '🕶 پیام ناشناس آرال\n\n' +
          'اینجا می‌تونی برای کسانی که ربات رو استارت کردن، ناشناس پیام بفرستی.\n' +
          'اسم و هویتت پیش طرف مقابل مخفی می‌مونه.\n\n' +
          'یک گزینه انتخاب کن:',
        reply_markup: anonMainKeyboard(),
      });
      return;
    }

    if (text === '✉️ ارسال پیام جدید') {
      await setState(userId, 'anon_target', {});
      await api.sendMessage({
        chat_id: chatId,
        text:
          'از طریق آرال می‌تونی به افرادی که ربات رو استارت کردن، به‌صورت ناشناس پیام بدی.\n\n' +
          'آیدی عددی یا نام کاربری تلگرام (@username) شخص موردنظر رو بفرست:',
        reply_markup: anonMainKeyboard(),
      });
      return;
    }

    if (text === '📥 پیام‌های دریافتی') {
      const rows = await listInbox(userId, 15);
      if (!rows.length) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'هنوز پیام ناشناس دریافتی نداری.',
          reply_markup: anonMainKeyboard(),
        });
        return;
      }
      await api.sendMessage({
        chat_id: chatId,
        text: '📥 آخرین پیام‌های دریافتی ناشناس:',
        reply_markup: anonMainKeyboard(),
      });
      for (const m of rows.slice(0, 10)) {
        const mid = Number(m.id);
        const body = String((m.messageText ?? m.message_text) || '').slice(0, 800);
        try {
          await markAnonRead(mid);
        } catch (_e) {}
        await api.sendMessage({
          chat_id: chatId,
          text: '💌 #' + mid + ' · گفت‌وگو #' + (m.conversationId ?? m.conversation_id) + '\n\n' + body,
          reply_markup: anonNotifyInline(mid),
        });
      }
      return;
    }

    if (text === '💬 گفت‌وگوهای من') {
      const convs = await listConversationsForUser(userId, 15);
      if (!convs.length) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'گفت‌وگوی ناشناسی نداری.',
          reply_markup: anonMainKeyboard(),
        });
        return;
      }
      await api.sendMessage({
        chat_id: chatId,
        text: '💬 گفت‌وگوهای ناشناس تو:',
        reply_markup: anonMainKeyboard(),
      });
      for (const c of convs.slice(0, 12)) {
        const cid = Number(c.id);
        const st = String(c.status || 'active');
        const peer = peerIdOfConv(c, userId);
        await api.sendMessage({
          chat_id: chatId,
          text:
            'گفت‌وگو #' +
            cid +
            '\nوضعیت: ' +
            st +
            '\nنوبت ارسال فعلی: ' +
            ((c.currentSenderId ?? c.current_sender_id) || '—') +
            '\nپیام در نوبت: ' +
            ((c.messagesInTurn ?? c.messages_in_turn) || 0) +
            '/' +
            ANON_TURN_LIMIT,
          reply_markup: anonConvActionsInline(cid),
        });
      }
      return;
    }

    if (text === '🚫 افراد مسدودشده') {
      const blocks = await listAnonBlocks(userId);
      if (!blocks.length) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'لیست مسدودخالی است.',
          reply_markup: anonMainKeyboard(),
        });
        return;
      }
      const { InlineKeyboard } = { InlineKeyboard: null };
      const rows = [];
      for (const b of blocks.slice(0, 20)) {
        const bid = Number(b.blockedId ?? b.blocked_id);
        rows.push([
          {
            text: 'رفع مسدود #' + bid,
            callback_data: 'an:ub:' + bid,
            style: 'success',
          },
        ]);
      }
      await api.sendMessage({
        chat_id: chatId,
        text: '🚫 مسدودشده‌ها (ناشناس — شناسه داخلی):\n' + blocks.map(function (b) {
          return '• ' + (b.blockedId ?? b.blocked_id);
        }).join('\n'),
        reply_markup: sanitizeMarkup({ inline_keyboard: rows }),
      });
      return;
    }

    if (text === '⚙️ تنظیمات دریافت پیام') {
      const st = await ensureAnonSettings(userId);
      await api.sendMessage({
        chat_id: chatId,
        text:
          '⚙️ دریافت پیام ناشناس: ' +
          (st.receiveEnabled ? '🟢 فعال' : '🔴 غیرفعال') +
          '\n\nاگر غیرفعال باشد، کسی نمی‌تواند گفت‌وگوی جدید ناشناس با تو شروع کند.',
        reply_markup: anonRecvInline(!!st.receiveEnabled),
      });
      return;
    }


    if ((text === '💬 انتقادات، پیشنهادات، گزارش مشکل' || text === '💬 ارتباط با ما')) {
      await setState(userId, 'feedback');
      await api.sendMessage({
        chat_id: chatId,
        text: FEEDBACK_HINT,
        reply_markup: sanitizeMarkup({
          inline_keyboard: [
            [{ text: '◀️ انصراف', callback_data: 'user_goto:back', style: 'danger' }],
          ],
        }),
        parse_mode: 'Markdown',
      });
      return;
    }


    if (state?.kind === 'feedback' && text) {
      if (/^(صدام بزن|این کاربر|تو زندگی بعدی|من فکر میکردم)/.test(text)) {
        await api.sendMessage({
          chat_id: chatId,
          text:
            '⚠️ این دکمه فقط برای انتقاد/پیشنهاد به مالک است.\n\nبرای کانال از «📝 ارسال پیام» استفاده کنید.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }
      try {
        if (await userNeedsFbGate(userId)) {
          if (String(text || '').trim().length < 15) {
            await api.sendMessage({ chat_id: chatId, text: 'حداقل ۱۵ نویسه بنویسید.' });
            return;
          }
          const res = await completeFbGateFeedback(userId, text);
          if (!res || !res.ok) {
            await api.sendMessage({
              chat_id: chatId,
              text: (res && res.error) || 'ثبت نظر ناموفق بود.',
            });
            return;
          }
          await clearState(userId);
          await api.sendMessage({
            chat_id: chatId,
            text: '✅ نظرتون ثبت شد.\nحالا می‌تونید پیام کانال رو ارسال کنید.',
            reply_markup: await roleKb(userId),
          });
          return;
        }
      } catch (_eGate) {}
      await db.insert(feedback).values({ userId, content: text, status: 'open' }).run();
      await clearState(userId);
      await api.sendMessage({
        chat_id: chatId,
        text: '✅ رسید به دست مالک 🎀\nاز «📬 پیام کاربران» می‌بینه 🩵',
        reply_markup: await roleKb(userId),
      });
      /* فیدبک فقط از پنل «پیام کاربران» */
      return;
    }

    if (state?.kind === 'fb_gate' && text) {
      const body = String(text || '').trim();
      if (body.length < 15) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'حداقل ۱۵ نویسه بنویسید.',
        });
        return;
      }
      const res = await completeFbGateFeedback(userId, body);
      if (!res || !res.ok) {
        await api.sendMessage({
          chat_id: chatId,
          text: (res && res.error) || 'ثبت نظر ناموفق بود.',
        });
        return;
      }
      await clearState(userId);
      await api.sendMessage({
        chat_id: chatId,
        text: '✅ نظرتون ثبت شد.\nحالا می‌تونید پیام کانال رو ارسال کنید.',
        reply_markup: await roleKb(userId),
      });
      return;
    }


    if ((state?.kind === 'user_send' || state?.kind === 'admin_as_user') && text) {
      try {
        // درِ ساعت کاری اینجا برداشته شد؛ بعد از تشخیص کانال، شیفت فعال چک می‌شود
        const [_fri, _botOn] = await Promise.all([isFridayMode(), isBotOn()]);
        if (!owner && _fri) {
          await clearState(userId);
          await api.sendMessage({
            chat_id: chatId,
            text: FRIDAY_MODE_TEXT,
            reply_markup: await roleKb(userId),
          });
          return;
        }
        if (!_botOn) {
          await clearState(userId);
          await api.sendMessage({
            chat_id: chatId,
            text: BOT_DISABLED_TEXT,
            reply_markup: await roleKb(userId),
          });
          return;
        }
        // کمپین یک‌بارمصرف نظرسنجی
        if (!owner && state?.kind === 'user_send' && (await userNeedsFbGate(userId))) {
          try {
            await setState(userId, 'fb_gate', {});
          } catch (_e) {}
          await api.sendMessage({
            chat_id: chatId,
            text: FB_GATE_PROMPT_TEXT,
            reply_markup: sanitizeMarkup(fbGateWriteKeyboard()),
          });
          return;
        }

        const v = validateAndFix(message);
        if (!v.ok) {
          await api.sendMessage({
            chat_id: chatId,
            text: v.error,
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        const chTitle =
          (DEFAULT_CHANNELS[v.channelKey] && DEFAULT_CHANNELS[v.channelKey].title) || v.channelKey;
        // صف شلوغ فقط برای همان کانال
        if (!owner && (await isQueueBusyMode(v.channelKey))) {
          await api.sendMessage({
            chat_id: chatId,
            text: queueBusyUserText(chTitle),
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        const ch = await getChannel(v.channelKey);
        if (!ch || Number(ch.enabled) === 0) {
          await api.sendMessage({
            chat_id: chatId,
            text:
              '🔴 کانال «' +
              chTitle +
              '» غیرفعال است.\nپیام ثبت نشد (عمدی است، نه خرابی ربات).',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        try {
          const [_chOpen, _adMode] = await Promise.all([
            isChannelOpen(v.channelKey),
            isChannelAdMode(v.channelKey),
          ]);
          if (!_chOpen) {
            await api.sendMessage({
              chat_id: chatId,
              text:
                '🔴 دریافت پیام برای «' +
                chTitle +
                '» فعلاً خاموش است.\n\nپیام شما ثبت نشد.\nمالک این کانال را موقتاً بسته — بعداً تلاش کنید.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          if (_adMode) {
            await api.sendMessage({
              chat_id: chatId,
              text:
                '📢 «' +
                chTitle +
                '» الان درگیر تبلیغات یا تبادل است.\n\n' +
                'پیام شما ثبت نشد — ربات سالم است.\n' +
                'کمی بعد دوباره بفرستید.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
        } catch (e) {
          console.error('ch flags', e);
        }

        // —— شیفت فعال برای کانال؟ (معیار اصلی؛ خارج از ساعت کاری هم اگر شیفت باشد مجاز است)
        if (!owner && state?.kind !== 'admin_as_user') {
          let activeAds = [];
          try {
            activeAds = await activeShiftAdmins(v.channelKey);
          } catch (e) {
            console.error('shift gate', e);
            activeAds = [];
          }
          if (!activeAds || !activeAds.length) {
            // بدون شیفت فعال: اگر خارج ساعت کاری بود همان پیام ساعت کاری، وگرنه پیام نبود شیفت
            if (!isWorkHours()) {
              await api.sendMessage({
                chat_id: chatId,
                text: workHoursClosedText(),
                reply_markup: sanitizeMarkup(backKeyboard()),
              });
              return;
            }
            try {
              const now = tehranNow();
              if (ch.workStart && ch.workEnd && !inRange(now.hm, ch.workStart, ch.workEnd)) {
                await api.sendMessage({
                  chat_id: chatId,
                  text:
                    '⏰ ساعت کاری «' +
                    ch.title +
                    '» از ' +
                    ch.workStart +
                    ' تا ' +
                    ch.workEnd +
                    ' است.',
                  reply_markup: sanitizeMarkup(backKeyboard()),
                });
                return;
              }
            } catch (_) {}
            let t =
              '⏰ الان شیفت فعالی برای «' +
              ((DEFAULT_CHANNELS[v.channelKey] && DEFAULT_CHANNELS[v.channelKey].title) || v.channelKey) +
              '» نیست؛ پیام ثبت نمی‌شود.\n';
            try {
              const nxt = await nextShiftAfterNow(v.channelKey);
              if (nxt && nxt.current) {
                t += 'در حال انتقال شیفت… چند لحظه بعد دوباره بفرستید.';
              } else if (nxt && nxt.start) {
                t += 'نزدیک‌ترین شیفت بعدی از ساعت ' + toFaDigits(nxt.start) + ' تا ' + toFaDigits(nxt.end) + ' است.';
              } else {
                t += 'هنوز شیفتی برای ادامه امروز ثبت نشده. لطفاً وقتی شیفت فعال است ارسال کنید.';
              }
            } catch (_e) {
              t += 'لطفاً وقتی شیفت فعال است دوباره تلاش کنید.';
            }
            await api.sendMessage({
              chat_id: chatId,
              text: t,
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
        }
        const bodyKey = exactBodyKey(v.content);
        if (!bodyKey) {
          await api.sendMessage({
            chat_id: chatId,
            text: '⚠️ متن پیام نامعتبر است.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        {
          let dup = null;
          let dupIsPending = false;
          let queuePos = 0;
          const bIdx = bodyIndexSettingKey(v.channelKey, bodyKey);
          let bodyLock = null;
          try {
            bodyLock = await acquireLock('lock:' + bIdx, 6000);
          } catch (_e) {}
          if (!bodyLock) {
            await api.sendMessage({
              chat_id: chatId,
              text: '⏳ همین متن در حال ثبت است. چند ثانیه صبر کنید.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          try {
            const found = await findBodyDuplicate(v.channelKey, bodyKey);
            if (found && found.dup) {
              dup = found.dup;
              dupIsPending = !!found.dupIsPending;
              queuePos = Number(found.queuePos) || 0;
            }
          } catch (e) {
            console.error('dup check', e);
            // fail-open: در خطای چک، مانع ثبت نشو (۵۰k+ timeout)
          } finally {
            try {
              await releaseLock('lock:' + bIdx, bodyLock);
            } catch (_e) {}
          }
          if (dup) {
            let msgText = '';
            if (dupIsPending) {
              msgText =
                '⚠️ این پیام قبلاً ارسال شده و اکنون در صف تأیید است.\n' +
                'تعداد پیام‌های قبل از آن: ' + queuePos + '\n' +
                'شناسه: #' + dup.id;
            } else {
              msgText =
                '⚠️ این پیام قبلاً ارسال شده و تکراری است.\n' +
                'شناسه: #' + dup.id;
              try {
                // تلاش برای ساخت لینک از settings یا کانال
                const conf = DEFAULT_CHANNELS[v.channelKey];
                // message_id کانال ممکن است در settings ذخیره شده باشد (chmsg:key:mid -> id)
                // فعلاً لینک پایه کانال را بفرست
                const base = channelPublicBase(v.channelKey);
                if (base) msgText += '\nلینک کانال: ' + base;
              } catch (_) {}
            }
            await api.sendMessage({
              chat_id: chatId,
              text: msgText + '\n\nپیام دیگری بفرستید یا ◀️ بازگشت.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            try {
              const bl = globalThis.__bodyLock;
              if (bl) {
                await releaseLock(bl.key, bl.token);
                globalThis.__bodyLock = null;
              }
            } catch (_e) {}
            return;
          }
        }

        // —— محدودیت نرخ
        if (!owner) {
          const rl = await checkRateLimit(userId);
          if (!rl.ok) {
            await api.sendMessage({
              chat_id: chatId,
              text:
                '⏳ محدودیت ارسال: حداکثر ۶ پیام در ۱۰ دقیقه.\nلطفاً کمی صبر کنید و دوباره بفرستید.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
        }

        // —— قفل کوتاه ضد double-submit موازی
        const sendLockKey = 'lock:send:' + userId;
        try {
          const lockVal = await settingGet(sendLockKey, '');
          const lockTs = Number(lockVal) || 0;
          if (lockTs && Date.now() - lockTs < 4000) {
            await api.sendMessage({
              chat_id: chatId,
              text: '⏳ درخواست قبلی هنوز در حال ثبت است. چند ثانیه صبر کنید.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          await settingSet(sendLockKey, String(Date.now()));
        } catch (_e) {}

        let msgId = null;
        try {
          // submittedAt را به DB بسپار (default unixepoch) تا خطای timestamp ندهد
          await db
            .insert(messages)
            .values({
              userId,
              content: v.content,
              channelKey: v.channelKey,
              status: 'pending',
            })
            .run();
          try {
            await syncAutoQueueBusy(v.channelKey);
          } catch (_eQB) {}
          // هرگز WHERE user_id روی جدول بزرگ نزن (rows_read limit → «خطا در ارسال»)
          try {
            const lastRows =
              (await db
                .select({
                  id: messages.id,
                  userId: messages.userId,
                  content: messages.content,
                  channelKey: messages.channelKey,
                  status: messages.status,
                })
                .from(messages)
                .orderBy(desc(messages.id))
                .limit(20)
                .all()) || [];
            for (const row of lastRows) {
              if (Number(row.userId ?? row.user_id) !== Number(userId)) continue;
              if (String(row.status) !== 'pending') continue;
              if (String(row.channelKey || row.channel_key) !== String(v.channelKey)) continue;
              if (String(row.content || '') === String(v.content)) {
                msgId = row.id;
                break;
              }
            }
            if (msgId == null) {
              for (const row of lastRows) {
                if (
                  Number(row.userId ?? row.user_id) === Number(userId) &&
                  String(row.status) === 'pending'
                ) {
                  msgId = row.id;
                  break;
                }
              }
            }
            if (msgId == null && lastRows[0]) msgId = lastRows[0].id;
          } catch (eLookup) {
            console.error('msgId lookup after insert', eLookup);
            // insert موفق بوده؛ بدون id هم ادامه بده
          }
          if (msgId != null && bodyKey) {
            try {
              await settingSet(bodyIndexSettingKey(v.channelKey, bodyKey), String(msgId) + '|pending');
              try { await rememberUserMessageId(userId, msgId); } catch (_e) {}
            } catch (_e) {}
          }
          try {
            const { pruneOldestMessageIfOverBudget } = await import('lib/dbutil');
            await pruneOldestMessageIfOverBudget();
          } catch (_e) {}
        } finally {
          try {
            await settingSet(sendLockKey, '0');
          } catch (_e) {}
          try {
            const bl = globalThis.__bodyLock;
            if (bl) {
              await releaseLock(bl.key, bl.token);
              globalThis.__bodyLock = null;
            }
          } catch (_e) {}
        }

        // keep user_send state for continuous
        let ahead = 0;
        let totalPendSeen = 0;
        try {
          if (msgId != null) {
            const qinfo = await estimateQueueAhead(v.channelKey, msgId, 15000);
            ahead = Number(qinfo.ahead) || 0;
            totalPendSeen = Number(qinfo.totalPendingSeen) || 0;
          }
        } catch (_e) {}
        
        // ادمین به‌عنوان کاربر عادی: مستقیم منتشر کن
        if (state?.kind === 'admin_as_user' && msgId != null) {
          try {
            const conf = DEFAULT_CHANNELS[v.channelKey];
            if (!conf || !conf.chatId) throw new Error('channel');
            const sent = await api.sendMessage({
              chat_id: conf.chatId,
              text: toBoldHtml(v.content),
              parse_mode: 'HTML',
            });
            const mid = sent && (sent.message_id || sent.messageId);
            if (mid) {
              try {
                await rememberChannelMessage(v.channelKey, mid, msgId);
              } catch (_e) {}
            }
            try {
              await db
                .update(messages)
                .set({
                  status: 'approved',
                  reviewedBy: Number(userId),
                  reviewedAt: new Date(),
                })
                .where(eq(messages.id, msgId))
                .run();
            } catch (_e) {}
            try {
              const bk2 = exactBodyKey(v.content);
              if (bk2) await settingSet(bodyIndexSettingKey(v.channelKey, bk2), String(msgId) + '|approved');
            } catch (_e) {}
            const link = mid ? channelMessageLink(conf.chatId, mid, v.channelKey) : '';
            await api.sendMessage({
              chat_id: chatId,
              text:
                '✅ پیام مستقیم در «' +
                ((DEFAULT_CHANNELS[v.channelKey] && DEFAULT_CHANNELS[v.channelKey].title) || v.channelKey) +
                '» منتشر شد.\n🆔 #' +
                msgId +
                (link ? '\n' + link : '') +
                '\n\nپیام بعدی را بفرستید یا ◀️ بازگشت',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          } catch (ePub) {
            console.error('admin_as_user publish', ePub);
            await api.sendMessage({
              chat_id: chatId,
              text:
                'ثبت شد اما انتشار مستقیم خطا داد: ' +
                String((ePub && (ePub.description || ePub.message)) || ePub).slice(0, 150),
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
        }

let note =
          'پیامتو ثبت کردم 🐳 !\n' +
          'شناسه پیگیری: #' +
          (msgId != null ? msgId : '?') +
          '\n\n' +
          '📬 مسیر پیام از اینجا به بعد:\n' +
          '● ثبت شد\n' +
          '│\n' +
          '● رفت تو صف بررسی\n' +
          '│\n' +
          '○ نوبت ادمین\n' +
          '│\n' +
          '○ تأیید\n' +
          '│\n' +
          '○ انتشار توی چنل';
        if (ahead > 0) {
          const pos = ahead + 1;
          const chTitle =
            (DEFAULT_CHANNELS[v.channelKey] && DEFAULT_CHANNELS[v.channelKey].title) || '';
          note +=
            '\n\nصبور باش ! تو صف { ' +
            chTitle +
            ' } حدودا نفر ' +
            toFaDigits(String(pos)) +
            ' هستی { یعنی ' +
            toFaDigits(String(ahead)) +
            ' تا جلوتر از توست }';
        } else {
          note += '\n\nصبور باش ! تقریباً اول صف { ' +
            ((DEFAULT_CHANNELS[v.channelKey] && DEFAULT_CHANNELS[v.channelKey].title) || '') +
            ' } هستی';
        }
        note += '\n\nیکی دیگه هم می‌تونی بفرستی، یا ◀️ بازگشت';
        await api.sendMessage({
          chat_id: chatId,
          text: note,
          reply_markup: sanitizeMarkup(backKeyboard()),
        });

        // پیشبرد صف اطلاعیه (سبک، non-blocking)
        try {
          drainAnnouncePiggyback(40).catch(function () {});
        } catch (_e) {}

        // سوراخ پیام: فقط بعد از موفقیت ثبت کاربر
        try {
          await drainHolePiggyback();
        } catch (_e) {}

        // اگر صف خیلی سنگین شد و ادمین شیفت هیچ فعالیتی نداشت → لغو شیفت
        try {
          await checkInactiveShiftAndCancel(v.channelKey);
        } catch (_e) {
          console.error('inactive shift check', _e);
        }

        // batch only
        return;
      } catch (e) {
        console.error('user_send', e);
        const errS = String((e && (e.message || e.description)) || e).slice(0, 120);
        // اگر insert زده شده ولی بعدش ترکیده، پیام گیج‌کننده نده
        await api.sendMessage({
          chat_id: chatId,
          text:
            '⚠️ خطا در ارسال. دوباره تلاش کنید.' +
            (errS && errS.indexOf('rows_read') >= 0
              ? '\n(مشکل موقت دیتابیس — چند ثانیه بعد دوباره بفرستید.)'
              : ''),
          reply_markup: await roleKb(userId),
        });
        return;
      }
    }

    // ========== PENDING ==========

    if ((role === 'admin' || role === 'subleader' || owner) && state?.kind === 'reject_custom' && text) {
      const reason = String(text).trim().slice(0, 30);
      const msgId = Number(state.msgId);
      await clearState(userId);
      if (!msgId) {
        await api.sendMessage({ chat_id: chatId, text: 'خطا', reply_markup: await roleKb(userId) });
        return;
      }
      // شیفت + کانال + عضویت در Batch + pending بودن دوباره از DB بررسی می‌شود
      const dec = await decideMessage(userId, msgId, 'reject', reason);
      if (!dec.ok) {
        await api.sendMessage({ chat_id: chatId, text: dec.text, reply_markup: await roleKb(userId) });
        return;
      }
      const row = dec.row;
      try {
        await api.sendMessage({
          chat_id: row.userId,
          text: '❌ پیام #' + msgId + ' رد شد.\nدلیل: ' + reason,
        });
      } catch (_) {}
      await api.sendMessage({
        chat_id: chatId,
        text: 'رد شد #' + msgId + ' — ' + reason,
        reply_markup: await roleKb(userId),
      });
      const fin = await finishReviewBatchIfComplete(userId, msgId);
      if (fin.inBatch && fin.complete) {
        if (fin.hasMore) {
          await api.sendMessage({
            chat_id: chatId,
            text: '✅ همه‌ی پیام‌های Batch شماره ' + fin.batch.batchNumber + ' بررسی شدند.',
            reply_markup: sanitizeMarkup(reviewNextInline(fin.batch.batchNumber)),
          });
        } else {
          await api.sendMessage({
            chat_id: chatId,
            text: '📭 پیام Pending دیگری برای شیفت شما وجود ندارد.',
          });
        }
      }
      return;
    }

    
    if (owner && (text === '📋 پنل مالک' || text === 'پنل مالک')) {
      await api.sendMessage({
        chat_id: chatId,
        text: ownerPanelHomeText(),
        reply_markup: ownerPanelHomeKeyboard(),
      });
      return;
    }
    if (role === 'admin' && (text === '📋 پنل ادمین' || text === 'پنل ادمین')) {
      await api.sendMessage({
        chat_id: chatId,
        text: adminPanelHomeText(),
        reply_markup: adminPanelHomeKeyboard(),
      });
      return;
    }

if ((role === 'admin' || role === 'subleader' || owner) && text === '📥 پیام‌های در انتظار') {
      // مالک: ابتدا کانال را انتخاب کند
      if (owner) {
        const rows = Object.values(DEFAULT_CHANNELS).map(function (c) {
          return [{
            text: String(c.title || c.key || 'کانال'),
            callback_data: 'own_pend:' + c.key,
            style: 'primary',
          }];
        });
        rows.push([{ text: 'همه کانال‌ها', callback_data: 'own_pend:all', style: 'success' }]);
        await api.sendMessage({
          chat_id: chatId,
          text: 'پیام‌های در انتظار کدام کانال را می‌خواهید ببینید؟',
          reply_markup: sanitizeMarkup({ inline_keyboard: rows }),
        });
        return;
      }
      // ادمین/ساب‌لیدر: ساخت/بازیابی Batch
      // اگر شیفت‌ها اشتباه لغو شده بودند، همان‌هایی که هنوز در بازه ساعت‌شان هستند برگردان
      try {
              } catch (_e) {}
      const res = await createReviewBatch(userId);
      if (res.status === 'no_shift') {
        const isSl = role === 'subleader';
        await api.sendMessage({
          chat_id: chatId,
          text: isSl
            ? '📭 هنوز کانال ساب‌لیدری برای شما فعال نیست یا دسترسی بررسی ثبت نشده.\nاگر تازه منصوب شده‌اید چند لحظه بعد دوباره تلاش کنید.'
            : '⏰ الان داخل بازهٔ شیفت ثبت‌شده نیستید.\n\nاگر تازه شیفت برداشتید، فقط وقتی ساعت شیفت‌تان شروع شود می‌توانید پیام‌های در انتظار را بگیرید.\nاز «⏰ شیفت من» ساعت ثبت‌شده را چک کنید.',
          reply_markup: await roleKb(userId),
        });
        return;
      }
if (res.status === 'busy') {
        await api.sendMessage({
          chat_id: chatId,
          text: '⏳ درخواست قبلی شما در حال پردازش است. چند ثانیه بعد دوباره تلاش کنید.',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      if (res.status === 'held') {
        await api.sendMessage({
          chat_id: chatId,
          text:
            '⏳ ' +
            (res.pendingCount || '') +
            ' پیام در صف کانال شیفت شما هست، ولی فعلاً توسط ادمین دیگر در حال بررسی است.\n' +
            'چند دقیقه بعد دوباره «📥 پیام‌های در انتظار» را بزنید.',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      if (res.status === 'empty') {
        let extra = '';
        try {
          const d = res.diag;
          if (d) {
            const allow = (d.allowed || []).join(', ') || '—';
            const shifts = (d.shiftKeys || []).join(', ') || '—';
            let byAllow = '';
            const pba = d.pendingByAllowed || {};
            const keys = Object.keys(pba);
            for (let i = 0; i < keys.length; i++) {
              byAllow += '\n• ' + keys[i] + ': ' + pba[keys[i]];
            }
            let sample = '';
            const pbs = d.pendingByChannelSample || {};
            const sk = Object.keys(pbs);
            for (let i = 0; i < Math.min(sk.length, 8); i++) {
              sample += '\n• ' + sk[i] + ': ~' + pbs[sk[i]] + ' (نمونه)';
            }
            extra =
              '\n\n—— تشخیص ——\n' +
              'ساعت تهران: ' +
              (d.nowHm || '') +
              ' | تاریخ: ' +
              (d.date || '') +
              '\nشیفت فعال: ' +
              shifts +
              '\nکانال مجاز بررسی: ' +
              allow +
              '\nکل pending (پنجره): ' +
              (d.pendingTotal != null ? d.pendingTotal : '?') +
              '\nقابل دریافت: ' +
              (d.available != null ? d.available : '?') +
              '\nدر دست ادمین دیگر: ' +
              (d.heldByOthers != null ? d.heldByOthers : (d.claimHints != null ? d.claimHints : '?')) +
              (byAllow ? '\npending کانال:' + byAllow : '') +
              (sample ? '\nتوزیع نمونه:' + sample : '');
          }
        } catch (_e) {}
        await api.sendMessage({
          chat_id: chatId,
          text:
            '📭 در حال حاضر پیام در انتظاری برای کانال شیفت فعال شما وجود ندارد.' +
            extra,
          reply_markup: await roleKb(userId),
        });
        return;
      }
      if (res.status === 'incomplete') {
        let sendRes = null;
        try {
          sendRes = await sendReviewBatch(chatId, res.batch, res.messages, {
            adminId: userId,
            resumed: true,
          });
        } catch (eSend) {
          console.error('sendReviewBatch incomplete', eSend);
        }
        if (sendRes && sendRes.sent) return;
        // batch گیر کرده — پاک و از نو
        try {
          await clearReviewBatch(userId);
        } catch (_e) {}
        try {
          const res2 = await createReviewBatch(userId);
          if (res2.status === 'created' || res2.status === 'incomplete') {
            await sendReviewBatch(chatId, res2.batch, res2.messages, {
              adminId: userId,
              resumed: false,
            });
          } else if (res2.status === 'empty') {
            await api.sendMessage({
              chat_id: chatId,
              text: '📭 پیام pending بیشتری برای کانال شیفت شما نیست.',
              reply_markup: await roleKb(userId),
            });
          } else if (res2.status === 'held') {
            await api.sendMessage({
              chat_id: chatId,
              text: '⏳ پیام‌ها در صف هستند ولی claim آزاد نشد. چند دقیقه بعد دوباره بزنید.',
              reply_markup: await roleKb(userId),
            });
          }
        } catch (e2) {
          console.error('recreate batch', e2);
          await api.sendMessage({
            chat_id: chatId,
            text: '⚠️ خطا در ادامه Batch. دوباره تلاش کنید.',
            reply_markup: await roleKb(userId),
          });
        }
        return;
      }
      try {
        await sendReviewBatch(chatId, res.batch, res.messages, { adminId: userId, resumed: false });
      } catch (eSend) {
        console.error('sendReviewBatch created', eSend);
        try {
          await api.sendMessage({
            chat_id: chatId,
            text: '⚠️ خطا در ارسال Batch. دوباره «📥 پیام‌های در انتظار» را بزنید.',
            reply_markup: await roleKb(userId),
          });
        } catch (_e) {}
      }
      return;
    }

    
    // ========== ADMIN: performance ==========
    
    if ((role === 'admin' || role === 'subleader' || owner) && text === '📊 عملکرد من') {
      try {
        const now = tehranNow();
        let shiftHead = '';
        try {
          const card = await adminShiftCard(userId);
          shiftHead = '🧭 وضعیت الان\n';
          if (card.active && card.active.length) {
            for (const a of card.active) {
              shiftHead +=
                '• «' +
                a.title +
                '» ' +
                a.startHm +
                '–' +
                a.endHm +
                ' · باقی‌مانده ~' +
                a.minutesLeft +
                ' دقیقه\n';
            }
            shiftHead += '📥 صف قابل‌بررسی: ' + (card.pendingTotal || 0) + ' پیام\n';
            shiftHead +=
              'امروز شما: 🟢' +
              (card.todayApproved || 0) +
              '  🔴' +
              (card.todayRejected || 0) +
              '\n';
          } else {
            shiftHead += 'الان شیفت فعالی ندارید.\n';
          }
          shiftHead += '────────────\n';
        } catch (_e) {}

        // اسکن PK نزولی — فیلتر reviewedBy در حافظه (بدون rows_read روی WHERE)
        let mine = [];
        try {
          const sample =
            (await db
              .select({
                id: messages.id,
                status: messages.status,
                channelKey: messages.channelKey,
                reviewedAt: messages.reviewedAt,
                reviewedBy: messages.reviewedBy,
              })
              .from(messages)
              .orderBy(desc(messages.id))
              .limit(8000)
              .all()) || [];
          const uidN = Number(userId);
          mine = sample.filter(function (x) {
            return Number(x.reviewedBy ?? x.reviewed_by) === uidN;
          });
        } catch (e1) {
          console.error('perf mine', e1);
          mine = [];
        }

        function isToday(row) {
          const ra = row.reviewedAt ?? row.reviewed_at;
          if (!ra) return false;
          try {
            const dt = ra instanceof Date ? ra : new Date(ra);
            if (isNaN(dt.getTime())) return false;
            const fmt = new Intl.DateTimeFormat('en-GB', {
              timeZone: 'Asia/Tehran',
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            });
            const parts = Object.fromEntries(
              fmt.formatToParts(dt).map(function (p) {
                return [p.type, p.value];
              })
            );
            return parts.year + '-' + parts.month + '-' + parts.day === now.date;
          } catch (_e) {
            return false;
          }
        }

        const mineToday = mine.filter(isToday);
        const keys = await adminChannels(userId);
        const sl = await getActiveSubLeaderChannel(userId);
        const chans = [...new Set([...(keys || []), ...(sl ? [sl] : [])])].map(function (k) {
          return normalizeChannelKey(k);
        }).filter(Boolean);

        const apAll = mine.filter(function (x) { return String(x.status) === 'approved'; }).length;
        const rjAll = mine.filter(function (x) { return String(x.status) === 'rejected'; }).length;
        const apTd = mineToday.filter(function (x) { return String(x.status) === 'approved'; }).length;
        const rjTd = mineToday.filter(function (x) { return String(x.status) === 'rejected'; }).length;

        let body = shiftHead + '📊 عملکرد شما\n';
        body += '📅 ' + now.date + ' — ' + now.hm + '\n';
        body +=
          'کانال‌ها: ' +
          (chans
            .map(function (k) {
              return (DEFAULT_CHANNELS[k] && DEFAULT_CHANNELS[k].title) || k;
            })
            .join('، ') || '—') +
          '\n\n';
        body += '—— کلی ——\n';
        body += '🟢 تأیید کل: ' + apAll + ' | امروز: ' + apTd + '\n';
        body += '🔴 رد کل: ' + rjAll + ' | امروز: ' + rjTd + '\n';
        body += 'Σ بررسی کل: ' + mine.length + ' | امروز: ' + mineToday.length + '\n';

        for (const ck of chans.length ? chans : []) {
          const title = (DEFAULT_CHANNELS[ck] && DEFAULT_CHANNELS[ck].title) || ck;
          const chMine = mine.filter(function (x) {
            return normalizeChannelKey(x.channelKey ?? x.channel_key) === ck;
          });
          const chToday = chMine.filter(isToday);
          body += '\n—— «' + title + '» ——\n';
          body +=
            '🟢' +
            chMine.filter(function (x) { return String(x.status) === 'approved'; }).length +
            ' 🔴' +
            chMine.filter(function (x) { return String(x.status) === 'rejected'; }).length;
          body +=
            ' | امروز 🟢' +
            chToday.filter(function (x) { return String(x.status) === 'approved'; }).length +
            ' 🔴' +
            chToday.filter(function (x) { return String(x.status) === 'rejected'; }).length +
            '\n';
        }

        // ۷ روز اخیر
        try {
          const dayCounts = {};
          for (let i = 0; i < 7; i++) dayCounts[i] = { a: 0, r: 0 };
          for (const msg of mine) {
            const ra = msg.reviewedAt ?? msg.reviewed_at;
            if (!ra) continue;
            let dt;
            try {
              dt = ra instanceof Date ? ra : new Date(ra);
              if (isNaN(dt.getTime())) continue;
            } catch (_e) {
              continue;
            }
            const diff = Math.floor((Date.now() - dt.getTime()) / 86400000);
            if (diff < 0 || diff > 6) continue;
            const st = String(msg.status || '');
            if (st === 'approved') dayCounts[diff].a += 1;
            else if (st === 'rejected') dayCounts[diff].r += 1;
          }
          body += '\n—— ۷ روز اخیر ——\n';
          for (let i = 0; i < 7; i++) {
            body +=
              (i === 0 ? 'امروز' : i + ' روز پیش') +
              ': 🟢' +
              dayCounts[i].a +
              ' 🔴' +
              dayCounts[i].r +
              '\n';
          }
        } catch (_e) {}

        body = String(body || '').split('\n').join(String.fromCharCode(10));
        await api.sendMessage({
          chat_id: chatId,
          text: body.slice(0, 4000),
          reply_markup: await roleKb(userId),
        });
      } catch (e) {
        console.error('perf me', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در آمار عملکرد: ' + (e && e.message ? e.message : 'نامشخص'),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }

    if ((role === 'admin' || role === 'subleader') && text === '🆘 درخواست کمک') {
      try {
        const card = await adminShiftCard(userId);
        if (!card.active || !card.active.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'الان شیفت فعالی ندارید.\nدرخواست کمک فقط داخل شیفت معنا دارد.',
            reply_markup: await roleKb(userId),
          });
          return;
        }
        const a = card.active[0];
        const ck = a.channelKey;
        const title = a.title;
        // جلوگیری از اسپم: یک درخواست باز در هر کانال/دوره
        const pdate = periodDateStr(tehranNow());
        const flagKey = 'help_req:' + ck + ':' + pdate + ':' + userId;
        if ((await settingGet(flagKey, '')) === '1') {
          await api.sendMessage({
            chat_id: chatId,
            text: 'درخواست کمک شما برای این شیفت قبلاً ارسال شده.',
            reply_markup: await roleKb(userId),
          });
          return;
        }
        await settingSet(flagKey, '1');
        const me = await getUser(userId);
        const who = displayName(me, userId);
        const textH =
          '🆘 درخواست کمک\n' +
          'از: ' + who + '\n' +
          'کانال: «' + title + '»\n' +
          'شیفت: ' + a.startHm + '–' + a.endHm + '\n' +
          'صف تقریبی: ' + (card.pendingTotal || 0) + ' پیام\n\n' +
          'اگر می‌توانید وارد شیفت شوید یا پیام‌های در انتظار را بررسی کنید.';
        // فقط ادمین‌ها و ساب‌لیدر همان کانال (نه همه مالک‌ها)
        const targets = new Set();
        const ckN = normalizeChannelKey(ck) || String(ck);
        try {
          const rows = (await db.select().from(channelAdmins).limit(800).all()) || [];
          for (const r of rows) {
            const rck = normalizeChannelKey(r.channelKey ?? r.channel_key);
            if (String(rck) === String(ckN)) {
              const uid = Number(r.userId ?? r.user_id);
              if (uid && uid !== Number(userId)) targets.add(uid);
            }
          }
        } catch (_e) {}
        try {
          const slRows = (await listActiveSubLeaders()) || [];
          for (const r of slRows) {
            const rck = normalizeChannelKey(r.channelKey ?? r.channel_key);
            if (String(rck) === String(ckN)) {
              const uid = Number(r.userId ?? r.user_id);
              if (uid && uid !== Number(userId)) targets.add(uid);
            }
          }
        } catch (_e) {}
        let sent = 0;
        for (const tid of targets) {
          try {
            await api.sendMessage({
              chat_id: tid,
              text: textH,
              reply_markup: sanitizeMarkup(adminHelpConfirmInline(ck, userId)),
            });
            sent += 1;
          } catch (_e) {}
        }
        await api.sendMessage({
          chat_id: chatId,
          text: '✅ درخواست کمک برای «' + title + '» به ' + sent + ' نفر ارسال شد.',
          reply_markup: await roleKb(userId),
        });
      } catch (e) {
        console.error('help req', e);
        await api.sendMessage({ chat_id: chatId, text: 'خطا در ارسال درخواست کمک', reply_markup: await roleKb(userId) });
      }
      return;
    }

    if ((role === 'admin' || role === 'subleader') && text === '🐞 گزارش مشکل') {
      await setState(userId, 'admin_bug');
      await api.sendMessage({
        chat_id: chatId,
        text: 'مشکل را کوتاه بنویسید.\n(مستقیم برای مالک ارسال می‌شود)\n\nبرای انصراف: /start',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    // ========== ADMIN/OWNER: shifts ==========
    if ((role === 'admin' || role === 'subleader' || owner) && text === '⏰ شیفت من') {
      let keys = owner ? Object.keys(DEFAULT_CHANNELS) : await shiftPickChannels(userId);
      keys = (keys || []).map(function (k) { return normalizeChannelKey(k); }).filter(Boolean);
      // یکتا
      keys = keys.filter(function (k, i, a) { return a.indexOf(k) === i; });
      if (!keys.length) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'شما ادمین هیچ کانالی نیستید.\nاگر اخیراً اضافه شده‌اید از مالک بخواهید دوباره اضافه‌تان کند.',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      const chans = keys.map((k) => ({
        key: k,
        title: (DEFAULT_CHANNELS[k] && DEFAULT_CHANNELS[k].title) || k,
      }));
      // کلیدهای مجاز را در state نگه دار تا خواندن دوباره DB خطا ندهد
      await setState(userId, 'pick_shift_ch', { allowedKeys: keys });
      await api.sendMessage({
        chat_id: chatId,
        text: 'کانال شیفت را انتخاب کنید:',
        reply_markup: sanitizeMarkup(shiftChannelPickKeyboard(chans)),
      });
      return;
    }

    if (state?.kind === 'pick_shift_ch' && text.startsWith('شیفت: ')) {
      const title = String(text.replace(/^شیفت:\s*/, '').replace(/^شیفت: /, '')).trim();
      let entry = Object.values(DEFAULT_CHANNELS).find((c) => c.title === title);
      if (!entry) {
        entry = Object.values(DEFAULT_CHANNELS).find(function (c) {
          return title.indexOf(c.title) >= 0 || String(c.title).indexOf(title) >= 0;
        });
      }
      if (!entry) {
        const nk = normalizeChannelKey(title);
        if (nk && DEFAULT_CHANNELS[nk]) entry = DEFAULT_CHANNELS[nk];
      }
      if (!entry) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'کانال نامعتبر. دوباره «⏰ شیفت من» را بزنید.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }
      if (!isOwner(userId)) {
        let allowed = [];
        // اول از state (قابل اعتمادتر)
        if (state.allowedKeys && Array.isArray(state.allowedKeys) && state.allowedKeys.length) {
          allowed = state.allowedKeys.map(function (k) { return normalizeChannelKey(k); });
        }
        if (!allowed.length) {
          try { allowed = (await shiftPickChannels(userId)).map(function (k) { return normalizeChannelKey(k); }); } catch (_e) { allowed = []; }
        }
        const ck = normalizeChannelKey(entry.key);
        let ok = allowed.some(function (x) { return String(x) === String(ck); });
        if (!ok) {
          try { ok = await isUserChannelAdmin(userId, ck); } catch (_e) { ok = false; }
        }
        if (!ok) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'اجازه انتخاب شیفت برای این کانال را ندارید.\nدوباره «⏰ شیفت من» را بزنید.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
      }
            // مستقیم لیست ساعت‌ها — بدون پیام میانی
      try {
        try { await cancelInvalidShifts(); } catch (_e) {}
        const now = tehranNow();
        const date = periodDateStr(now);
        const channelKey = normalizeChannelKey(entry.key);
        let dayShifts = [];
        try {
          dayShifts = (await db.select().from(shifts).where(eq(shifts.channelKey, channelKey)).all()) || [];
        } catch (_e) {
          dayShifts = [];
        }
        const occupied = dayShifts.filter(function (s) {
          if (String(s.status) !== 'active') return false;
          if (String(s.startHm) === String(s.endHm)) return false;
          const sd = String(s.shiftDate || '');
          if (sd === 'perm' || sd === 'permanent') return false;
          if (sd !== date) return false;
          return true;
        });
        const takenMap = {};
        const myStarts = new Set();
        for (const s of occupied) {
          const parts = String(s.startHm || '0').split(':');
          const key = String(Number(parts[0]) || 0).padStart(2, '0') + ':00';
          takenMap[key] = s.adminId;
          if (Number(s.adminId) === Number(userId)) myStarts.add(key);
        }
        await setState(userId, 'pick_shift_slot', { channelKey: channelKey, mode: 'daily' });
        let head =
          '⏰ شیفت‌های «' +
          entry.title +
          '»\nدوره: ' +
          (toJalaliDisplay(date) || date) +
          ' (یک‌بارمصرف)\n🟢 خالی  ·  🔴 پر\n\n';
        if (occupied.length) {
          head += 'اشغال‌شده‌ها:\n';
          for (const s of occupied) {
            let who = Number(s.adminId) === Number(userId) ? 'شما' : String(s.adminId);
            try {
              if (Number(s.adminId) !== Number(userId)) {
                who = displayName(await getUser(s.adminId), s.adminId);
              }
            } catch (_e) {}
            head += '• ' + s.startHm + '–' + s.endHm + ' | ' + who + '\n';
          }
        } else {
          head += 'هنوز شیفتی ثبت نشده — همه خالی‌اند.';
        }
        let manageMode = isOwner(userId);
        try {
          manageMode = manageMode || (await canManageOthersShifts(userId, channelKey));
        } catch (_e) {}
        try { await loadWorkHoursFromSettings(); } catch (_e) {}
        const _slots = buildAvailableShiftSlots();
        const _mode = getShiftDayMode();
        const modeLine = _mode === '24' ? '\nحالت: ۲۴ ساعته' : '\nحالت: ۱۲ ساعته (۱۲:۰۰–۰۰:۰۰)';
        await api.sendMessage({
          chat_id: chatId,
          text: head + modeLine,
          reply_markup: sanitizeMarkup(shiftSlotsInline(channelKey, takenMap, myStarts, _slots, manageMode)),
        });
      } catch (e) {
        console.error('direct shift slots', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در لیست شیفت: ' + String(e.message || e).slice(0, 120),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }

    // دکمه اختصاص شیفت از پنل اصلی حذف شد — فقط داخل شیفت‌ها

    
    if (owner && text === '📌 تخصیص شیفت روزانه') {
      await setState(userId, 'own_assign', { mode: 'daily' });
      await api.sendMessage({
        chat_id: chatId,
        text: 'کانال را انتخاب کنید:',
        reply_markup: shiftChannelPickKeyboard(
          Object.values(DEFAULT_CHANNELS).map((c) => ({ key: c.key, title: c.title }))
        ),
      });
      return;
    }
    if (false && owner && text === '📌 تخصیص شیفت دائمی') {
      await setState(userId, 'own_assign', { mode: 'perm' });
      await api.sendMessage({
        chat_id: chatId,
        text: 'کانال را انتخاب کنید:',
        reply_markup: shiftChannelPickKeyboard(
          Object.values(DEFAULT_CHANNELS).map((c) => ({ key: c.key, title: c.title }))
        ),
      });
      return;
    }

    if (owner && text === '⏰ شیفت‌ها') {
      try {
        try {
          await cancelInvalidShifts();
        } catch (_e) {}
        await api.sendMessage({
          chat_id: chatId,
          text:
            '⏰ گزارش شیفت‌ها\n\n' +
            'ابتدا کانال را انتخاب کنید.\n' +
            'سپس گزارش همان روز (پیش‌فرض: امروز) نمایش داده می‌شود و می‌توانید بین روزها جابه‌جا شوید.',
          reply_markup: sanitizeMarkup(ownerShiftChannelPickInline()),
        });
      } catch (e) {
        console.error('owner shifts menu', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا: ' + String((e && e.message) || e).slice(0, 150),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }



    if (owner && text === '♻️ بازیابی ادمین‌ها از تاریخچه') {
      await api.sendMessage({
        chat_id: chatId,
        text: 'این قابلیت حذف شده است.',
        reply_markup: await roleKb(userId),
      });
      return;
    }


    if (owner && text.startsWith('ادمین‌های ')) {
      const title = text.replace('ادمین‌های ', '').trim();
      const entry = Object.values(DEFAULT_CHANNELS).find((c) => c.title === title);
      if (!entry) {
        await api.sendMessage({ chat_id: chatId, text: 'کانال پیدا نشد: ' + title, reply_markup: ownerKeyboard() });
        return;
      }
      try {
        const pageData = await listAdminsByChannelPage(entry.key, 0);
        const admins = pageData.admins || [];
        await api.sendMessage({
          chat_id: chatId,
          text:
            '👮 ادمین‌های «' + entry.title + '»\n' +
            'صفحه ۱ | نمایش ' + admins.length + ' نفر' +
            (pageData.hasNext ? '\nبرای دیدن بقیه «بعدی» را بزنید.' : ''),
          reply_markup: sanitizeMarkup(adminListInline(admins, entry.key, 0, pageData.hasNext)),
        });
      } catch (e) {
        console.error('admin list page', e);
        await api.sendMessage({
          chat_id: chatId,
          text: '⚠️ خواندن فهرست ادمین‌ها ناموفق بود؛ این خطا به معنی خالی بودن فهرست نیست.\n' +
            String((e && e.message) || e).slice(0, 180),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }

    if (owner && state?.kind === 'add_admin_id' && text) {
      const chKey = normalizeChannelKey(state.channelKey) || state.channelKey;
      if (!chKey) {
        await clearState(userId);
        await api.sendMessage({
          chat_id: chatId,
          text: 'کانال مشخص نیست. دوباره از لیست ادمین‌ها «افزودن ادمین» را بزنید.',
          reply_markup: ownerKeyboard(),
        });
        return;
      }
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      let ok = 0, fail = 0;
      const details = [];
      for (const line of lines) {
        let id = null;
        try { id = await resolveUserId(line); } catch (_) {}
        if (!id) {
          const digits = String(line).replace(/\D/g, '');
          if (/^\d{5,}$/.test(digits)) id = Number(digits);
        }
        if (!id) {
          fail++;
          details.push('❌ ' + line.slice(0, 40) + ' — آیدی نامعتبر');
          continue;
        }
        try {
          const res = await addChannelAdmin(id, chKey);
          if (res && res.ok) {
            ok++;
            details.push(
              '✅ ' + id +
                (res.reason === 'already' || res.reason === 'added_or_exists' ? ' (از قبل موجود)' : ' (ثبت شد)') +
                (res.warning ? ' — هشدار: بروزرسانی نقش کاربر ناموفق بود' : '')
            );
          } else {
            fail++;
            const why = (res && res.reason) || 'خطا';
            const fa =
              why === 'blocked'
                ? 'کاربر بلاک است'
                : why === 'bad_args'
                  ? 'آیدی یا کانال نامعتبر'
                  : why === 'insert_fail'
                    ? 'خطا در ثبت دیتابیس — دوباره تلاش کنید'
                    : why === 'read_fail'
                      ? 'خواندن دیتابیس ناموفق بود — دوباره تلاش کنید'
                      : why;
            details.push('❌ ' + id + ' — ' + fa + ((res && res.detail) ? ' (' + String(res.detail).slice(0, 100) + ')' : ''));
          }
        } catch (e) {
          fail++;
          details.push('❌ ' + id + ' — ' + String((e && e.message) || e).slice(0, 60));
        }
      }
      if (!fail) await clearState(userId);
      await api.sendMessage({
        chat_id: chatId,
        text:
          'نتیجه افزودن ادمین «' +
          ((DEFAULT_CHANNELS[chKey] && DEFAULT_CHANNELS[chKey].title) || chKey) +
          '»\n✅ ' +
          ok +
          ' | ❌ ' +
          fail +
          (details.length ? '\n\n' + details.slice(0, 15).join('\n') : '') +
          (fail ? '\n\nموارد ناموفق را دوباره ارسال کنید؛ مرحله افزودن باز مانده است.' : ''),
        reply_markup: ownerKeyboard(),
      });
      return;
    }

    
    if (owner && (text === '📣 ارسال' || text === '📣 ارسال به کانال')) {
      await api.sendMessage({
        chat_id: chatId,
        text: 'مقصد ارسال را انتخاب کنید:',
        reply_markup: sanitizeMarkup(sendDestInline()),
      });
      return;
    }



    // ========== OWNER: stats / feedback / search / announce / settings ==========

    if (owner && text === '👑 مقامداران') {
      try {
        await clearState(userId);
      } catch (_e) {}
      await api.sendMessage({
        chat_id: chatId,
        text: '👑 مقامداران\nیکی را انتخاب کنید:',
        reply_markup: sanitizeMarkup(staffPickInline()),
      });
      return;
    }



    // ========== OWNER: Sub-Leaders ==========
    
    if (role === 'subleader' && text === '➕ افزودن ادمین') {
      const myCh = await getActiveSubLeaderChannel(userId);
      if (!myCh) {
        await api.sendMessage({ chat_id: chatId, text: 'اسکوپ کانال مشخص نیست.', reply_markup: await roleKb(userId) });
        return;
      }
      await setState(userId, 'sl_add_admin', { channelKey: myCh });
      await api.sendMessage({
        chat_id: chatId,
        text: 'آیدی عددی یا @username ادمین جدید برای «' + (DEFAULT_CHANNELS[myCh]?.title || myCh) + '»:',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    if (role === 'subleader' && state?.kind === 'sl_add_admin' && text) {
      let chKey = normalizeChannelKey(state.channelKey) || state.channelKey;
      if (!chKey) {
        try {
          chKey = (await getSubLeaderChannel(userId)) || (await getActiveSubLeaderChannel(userId));
        } catch (_e) {}
      }
      let id = null;
      try { id = await resolveUserId(text); } catch (_e) {}
      if (!id) {
        const digits = String(text).replace(/\D/g, '');
        if (/^\d{5,}$/.test(digits)) id = Number(digits);
      }
      if (!id || !chKey) {
        await api.sendMessage({
          chat_id: chatId,
          text: !chKey
            ? 'کانال ساب‌لیدر مشخص نیست. دوباره از پنل «افزودن ادمین» را بزنید.'
            : 'آیدی نامعتبر است. آیدی عددی یا @username بفرستید.',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      try {
        const res = await addChannelAdmin(id, chKey);
        await clearState(userId);
        if (res && res.ok) {
          await api.sendMessage({
            chat_id: chatId,
            text:
              '✅ ادمین ' +
              id +
              ' به «' +
              ((DEFAULT_CHANNELS[chKey] && DEFAULT_CHANNELS[chKey].title) || chKey) +
              '» ' +
              (res.reason === 'already' ? 'از قبل بود.' : 'اضافه شد.'),
            reply_markup: await roleKb(userId),
          });
        } else {
          await api.sendMessage({
            chat_id: chatId,
            text: '❌ افزودن ناموفق: ' + (
              (res && res.reason) === 'blocked'
                ? 'کاربر بلاک است'
                : (res && res.reason) === 'insert_fail'
                  ? 'خطا در ثبت دیتابیس — با آیدی عددی دوباره تلاش کنید'
                  : ((res && res.reason) || 'خطا')
            ),
            reply_markup: await roleKb(userId),
          });
        }
      } catch (e) {
        await api.sendMessage({
          chat_id: chatId,
          text: '❌ خطا: ' + String((e && e.message) || e).slice(0, 120),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }


    
    // ——— شیفت‌های کانال ساب‌لیدر (گزارش روزانه مثل مالک، فقط کانال خودش) ———
    if (
      role === 'subleader' &&
      (text === '📋 شیفت‌های کانال' ||
        text === '📋 شیفت‌های ۷ روز' ||
        text === '⏰ مدیریت شیفت‌ها')
    ) {
      try {
        const myCh = await getActiveSubLeaderChannel(userId);
        if (!myCh || !DEFAULT_CHANNELS[myCh]) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'کانال ساب‌لیدری فعال نیست.',
            reply_markup: await roleKb(userId),
          });
          return;
        }
        try {
          await cancelInvalidShifts();
        } catch (_e) {}
        const now = tehranNow();
        const dateStr = now.date;
        const report = await buildOwnerChannelDayReport(myCh, dateStr);
        const body = await formatOwnerChannelDayReport(report);
        const parts = Array.isArray(body) ? body : [body];
        const markup = subLeaderShiftDayNavInline(myCh, dateStr, false);
        for (let pi = 0; pi < parts.length; pi++) {
          await api.sendMessage({
            chat_id: chatId,
            text: String(parts[pi] || '').slice(0, 4000),
            reply_markup: pi === parts.length - 1 ? sanitizeMarkup(markup) : undefined,
          });
        }
      } catch (e) {
        console.error('sl channel shifts', e);
        await api.sendMessage({
          chat_id: chatId,
          text:
            'خطا در گزارش شیفت‌ها: ' +
            (e && (e.description || e.message) ? e.description || e.message : String(e)).slice(0, 200),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }


    if (role === 'subleader' && text === '🔎 جستجوی پیام') {
      await setState(userId, 'sl_search_msg');
      await api.sendMessage({
        chat_id: chatId,
        text: 'آیدی عددی پیام یا لینک کانال خودتان را بفرستید:',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    if (role === 'subleader' && state?.kind === 'sl_search_msg' && text) {
      const myCh = await getActiveSubLeaderChannel(userId);
      // state نگه داشته می‌شود برای جستجوی بعدی
      let id = null;
      const raw = String(text || '').trim();
      const pubLink = raw.match(/(?:https?:\/\/)?t\.me\/([A-Za-z0-9_]+)\/(\d+)/i);
      const privLink = raw.match(/(?:https?:\/\/)?t\.me\/c\/(\d+)\/(\d+)/i);
      const isLink = !!(pubLink || privLink);
      if (isLink) {
        let channelMsgId = null;
        if (pubLink && String(pubLink[1]).toLowerCase() !== 'c') {
          channelMsgId = Number(pubLink[2]);
        } else if (privLink) {
          channelMsgId = Number(privLink[2]);
        }
        if (myCh && channelMsgId) {
          try {
            const mapped = await settingGet('chmsg:' + myCh + ':' + channelMsgId, '');
            if (mapped) {
              const n = Number(String(mapped).split('|')[0]);
              if (Number.isFinite(n) && n > 0) id = n;
            }
          } catch (_e) {}
        }
        // لینک بود → عدد انتهای لینک هرگز آیدی داخلی نیست
      } else if (/^\d+$/.test(raw)) {
        id = Number(raw);
      }
      if (!id) {
        await api.sendMessage({
          chat_id: chatId,
          text: isLink
            ? 'این لینک به پیام داخلی کانال شما map نشده. آیدی داخلی را بفرستید.'
            : 'آیدی نامعتبر',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      const rows = await db.select().from(messages).where(eq(messages.id, id)).all();
      const row = rows && rows[0];
      if (!row || row.channelKey !== myCh) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'پیام در کانال شما یافت نشد.',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      let reviewer = '— (هنوز بررسی نشده)';
      if (row.reviewedBy) {
        try {
          reviewer = formatReviewerLabel(await getUser(row.reviewedBy), row.reviewedBy);
        } catch (_e) {
          reviewer = 'ادمین';
        }
      }
      let senderBlock = '';
      try {
        const suid = Number(row.userId ?? row.user_id);
        const su = await getUser(suid);
        const sname = su
          ? ([su.firstName, su.lastName].filter(Boolean).join(' ').trim() || '—')
          : '—';
        const suname = su && su.username ? '@' + String(su.username).replace(/^@/, '') : '—';
        senderBlock =
          '👤 اطلاعات ارسال‌کننده\nنام: ' +
          sname +
          '\nیوزرنیم: ' +
          suname +
          '\nآیدی عددی: ' +
          suid +
          '\n\n';
      } catch (_e) {}
      const body =
        'شناسه پیام: #' +
        row.id +
        '\nوضعیت: ' +
        row.status +
        '\nبررسی‌کننده: ' +
        reviewer +
        (row.reviewedAt ? '\n🕐 زمان بررسی: ' + formatTsJalali(row.reviewedAt) : '') +
        (row.submittedAt ? '\n🕐 زمان ارسال: ' + formatTsJalali(row.submittedAt) : '') +
        (row.rejectReason ? '\nدلیل رد: ' + row.rejectReason : '') +
        '\n\n' +
        senderBlock +
        String(row.content || '').slice(0, 500);
      await api.sendMessage({ chat_id: chatId, text: body, reply_markup: await roleKb(userId) });
      return;
    }


    if (owner && text === '🛡️ ساب‌لیدرها') {
      await api.sendMessage({
        chat_id: chatId,
        text: '🛡️ مدیریت ساب‌لیدرها',
        reply_markup: sanitizeMarkup(ownerSubLeaderMenuKeyboard()),
      });
      return;
    }
    if (owner && text === '➕ افزودن ساب‌لیدر') {
      await setState(userId, 'sl_add_id');
      await api.sendMessage({
        chat_id: chatId,
        text: 'آیدی عددی یا @username کاربر را بفرستید:',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }
    if (owner && state?.kind === 'sl_add_id' && text) {
      const tid = await resolveUserId(text);
      if (!tid) {
        await api.sendMessage({ chat_id: chatId, text: '❌ کاربر پیدا نشد.', reply_markup: sanitizeMarkup(backKeyboard()) });
        return;
      }
      if (isOwner(tid)) {
        await api.sendMessage({ chat_id: chatId, text: '❌ مالک را نمی‌توان ساب‌لیدر کرد.', reply_markup: sanitizeMarkup(backKeyboard()) });
        return;
      }
      const tu = await getUser(tid);
      if (tu && Number(tu.blocked) === 1) {
        await api.sendMessage({ chat_id: chatId, text: '❌ این کاربر بلاک است.', reply_markup: sanitizeMarkup(backKeyboard()) });
        return;
      }
      await setState(userId, 'sl_add_ch', { targetId: tid });
      await api.sendMessage({
        chat_id: chatId,
        text: 'کانال تحت مدیریت را انتخاب کنید:',
        reply_markup: sanitizeMarkup(subLeaderPickChannelInline()),
      });
      return;
    }
    if (owner && text === '👥 لیست ساب‌لیدرها') {
      const all = await listAllSubLeaders();
      if (!all.length) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'ℹ️ ساب‌لیدری ثبت نشده.',
          reply_markup: sanitizeMarkup(ownerSubLeaderMenuKeyboard()),
        });
        return;
      }
      const items = [];
      for (const r of all) {
        let display = String(r.userId);
        try {
          display = displayName(await getUser(r.userId), r.userId);
        } catch (_e) {}
        items.push({ userId: r.userId, channelKey: r.channelKey, status: r.status, display });
      }
      await api.sendMessage({
        chat_id: chatId,
        text: '👥 لیست ساب‌لیدرها\nروی مورد بزنید:',
        reply_markup: sanitizeMarkup(subLeaderListInline(items)),
      });
      return;
    }

    // ========== SUB-LEADER panel ==========
    if (role === 'subleader') {
      const myCh = await getSubLeaderChannel(userId);
      if (!myCh) {
        await api.sendMessage({
          chat_id: chatId,
          text: '⛔ دسترسی ساب‌لیدری فعال نیست.',
          reply_markup: userKeyboard(),
        });
        return;
      }
      const chTitle = (DEFAULT_CHANNELS[myCh] && DEFAULT_CHANNELS[myCh].title) || myCh;


      if (text === '📋 پنل مدیریت' || text === 'پنل مدیریت') {
        try {
          const body = await buildHomeText(myCh);
          await api.sendMessage({
            chat_id: chatId,
            text: body,
            reply_markup: slpMainKeyboard(),
          });
        } catch (e) {
          console.error('sl panel home', e);
          await api.sendMessage({
            chat_id: chatId,
            text: 'خطا در باز کردن پنل.',
            reply_markup: sanitizeMarkup(subLeaderKeyboard()),
          });
        }
        return;
      }

      if (text === '👥 ادمین‌های من') {
        const { admins, channelKey } = await subLeaderAdmins(userId);
        if (!admins.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'ℹ️ در حال حاضر ادمینی تحت مدیریت شما وجود ندارد.',
            reply_markup: sanitizeMarkup(subLeaderKeyboard()),
          });
          return;
        }
        const chKey = channelKey || myCh || '';
        // لیست متنی کامل (اسم + آیدی) — اسم روی دکمه نمی‌آید
        let listText =
          '👥 ادمین‌های «' +
          chTitle +
          '»\nتعداد: ' +
          admins.length +
          '\n\n';
        for (let i = 0; i < admins.length; i++) {
          const a = admins[i] || {};
          const uid = a.userId != null ? a.userId : a.user_id;
          const nm =
            a.display != null && String(a.display).trim() !== ''
              ? String(a.display)
              : '—';
          listText +=
            i +
            1 +
            '. ' +
            nm +
            '\n   🆔 ' +
            (uid != null ? String(uid) : 'نامشخص') +
            '\n\n';
        }
        listText +=
          '────────────\nدکمه‌های زیر فقط آیدی عددی دارند.\nروی آیدی → جزئیات\nروی حذف → برداشتن از کانال';

        try {
          const built = subLeaderAdminsInline(admins, chKey);
          const markup = built && built.markup ? built.markup : built;
          const skipped = (built && built.skipped) || [];
          if (skipped.length) {
            listText += '\n\n⚠️ ادمین‌های بدون دکمه (داده نامعتبر):\n';
            for (const s of skipped) {
              listText +=
                '• ' +
                String(s.display || '—') +
                ' | 🆔 ' +
                String(s.userId != null ? s.userId : '?') +
                ' | ' +
                String(s.reason || '') +
                '\n';
            }
          }
          await api.sendMessage({
            chat_id: chatId,
            text: listText.slice(0, 4000),
            reply_markup: sanitizeMarkup(markup),
          });
        } catch (e) {
          // گزارش کامل برای تشخیص: خطا + لیست ادمین‌ها
          let errDetail =
            '⚠️ خطا در نمایش دکمه‌های ادمین.\n' +
            String(e && (e.description || e.message) ? e.description || e.message : e) +
            '\n\n📋 لیست ادمین‌ها (متن):\n';
          for (let i = 0; i < admins.length; i++) {
            const a = admins[i] || {};
            const uid = a.userId != null ? a.userId : a.user_id;
            errDetail +=
              i +
              1 +
              '. نام: ' +
              String(a.display != null ? a.display : '—') +
              ' | آیدی: ' +
              String(uid != null ? uid : '?') +
              ' | typeof display=' +
              typeof a.display +
              '\n';
          }
          try {
            await api.sendMessage({
              chat_id: chatId,
              text: errDetail.slice(0, 4000),
              reply_markup: sanitizeMarkup(subLeaderKeyboard()),
            });
          } catch (_e2) {
            console.error('sl admins fallback', _e2);
          }
          console.error('subLeader admins keyboard', e);
        }
        return;
      }


      if (text === '📊 آمار کانال') {
        const st = await channelStatsFor(myCh);
        let extra = '';
        try {
          const day = tehranNow().date;
          const payload = await buildAdminStatsPayload(day, myCh);
          const ch = (payload.channels || [])[0];
          if (ch) {
            extra =
              '\n\n📅 امروز ' +
              day +
              '\nشیفت‌ها: ' +
              ch.shiftCount +
              ' · بررسی امروز: ' +
              ch.reviewTotal;
          }
        } catch (_e) {}
        await api.sendMessage({
          chat_id: chatId,
          text:
            '📊 آمار «' +
            st.title +
            '»\n\n' +
            '📨 کل: ' +
            st.total +
            '\n🟡 در انتظار: ' +
            st.pe +
            '\n🟢 تأیید: ' +
            st.ap +
            '\n🔴 رد: ' +
            st.rj +
            extra +
            '\n\nجزئیات هر ادمین در Quote جدا:',
          reply_markup: sanitizeMarkup(subLeaderKeyboard()),
        });
        try {
          const day = tehranNow().date;
          const payload = await buildAdminStatsPayload(day, myCh);
          const ch = (payload.channels || [])[0];
          if (ch && ch.admins && ch.admins.length) {
            function esc(s) {
              return String(s || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
            }
            for (const sc of ch.admins.slice(0, 20)) {
              let name = String(sc.aid);
              try {
                name = displayName(await getUser(sc.aid), sc.aid);
              } catch (_e) {}
              let shParts = [];
              if (sc.shifts && sc.shifts.length) shParts.push('فعال: ' + sc.shifts.join(' | '));
              if (sc.shiftsCancelled && sc.shiftsCancelled.length)
                shParts.push('لغو: ' + sc.shiftsCancelled.join(' | '));
              const sh = shParts.length ? shParts.join(' · ') : 'بدون شیفت ثبت‌شده';
              const html =
                '<blockquote>👤 ' +
                esc(name) +
                '\n⏰ ' +
                esc(sh) +
                '\n✅ ' +
                sc.ap +
                ' · ❌ ' +
                sc.rj +
                ' · جمع ' +
                sc.total +
                '\n📍 در شیفت: ' +
                (sc.inShift || 0) +
                ' · خارج شیفت: ' +
                (sc.outShift || 0) +
                '</blockquote>';
              try {
                await api.sendMessage({ chat_id: chatId, text: html, parse_mode: 'HTML' });
              } catch (_e) {}
            }
          }
        } catch (_e) {}
        return;
      }

      if (text === 'ℹ️ اطلاعات کانال') {
        await api.sendMessage({
          chat_id: chatId,
          text:
            'ℹ️ کانال تحت مدیریت شما:\n«' +
            chTitle +
            '»\nکلید: `' +
            myCh +
            '`\n\nدسترسی فقط به همین کانال محدود است.',
          parse_mode: 'Markdown',
          reply_markup: sanitizeMarkup(subLeaderKeyboard()),
        });
        return;
      }

      if (text === '📢 اطلاعیه برای ادمین‌ها') {
        await setState(userId, 'sl_ann_text');
        await api.sendMessage({
          chat_id: chatId,
          text: '📢 متن اطلاعیه را برای ادمین‌های «' + chTitle + '» بفرستید:',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }

      if (state?.kind === 'sl_ann_text' && text && text !== '◀️ بازگشت') {
        const { admins } = await subLeaderAdmins(userId);
        if (!admins.length) {
          await clearState(userId);
          await api.sendMessage({
            chat_id: chatId,
            text: 'ℹ️ ادمین فعالی برای ارسال نیست.',
            reply_markup: sanitizeMarkup(subLeaderKeyboard()),
          });
          return;
        }
        await setState(userId, 'sl_ann_confirm', { annText: text, channelKey: myCh });
        await api.sendMessage({
          chat_id: chatId,
          text:
            '📢 پیش‌نمایش اطلاعیه\n\n' +
            text +
            '\n\nارسال برای ' +
            admins.length +
            ' ادمین؟',
          reply_markup: subLeaderAnnounceConfirmInline(),
        });
        return;
      }
    }



    if ((owner || role === 'subleader') && text === '👮 آمار ادمین‌ها') {
      await api.sendMessage({
        chat_id: chatId,
        text: '👮 آمار ادمین‌ها — بازه را انتخاب کنید:',
        reply_markup: sanitizeMarkup({
          inline_keyboard: [
            [{ text: '📅 امروز', callback_data: 'admin_stats:0', style: 'primary' }],
            [{ text: '📅 دیروز', callback_data: 'admin_stats:1', style: 'primary' }],
            [{ text: '📅 ۲ روز پیش', callback_data: 'admin_stats:2', style: 'primary' }],
            [{ text: '📅 ۳ روز پیش', callback_data: 'admin_stats:3', style: 'primary' }],
            [{ text: '📅 ۴ روز پیش', callback_data: 'admin_stats:4', style: 'primary' }],
            [{ text: '📅 ۵ روز پیش', callback_data: 'admin_stats:5', style: 'primary' }],
            [{ text: '📅 ۶ روز پیش', callback_data: 'admin_stats:6', style: 'primary' }],
            [{ text: '📅 ۷ روز پیش', callback_data: 'admin_stats:7', style: 'primary' }],
          ],
        }),
      });
      return;
    }

    if (owner && text === '📊 آمار') {
      try {
        let text = await getStatsDashboardText();
        text = String(text || '').split('\n').join(String.fromCharCode(10));
        await api.sendMessage({
          chat_id: chatId,
          text: text,
        });
      } catch (e) {
        console.error('stats', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در آمار: ' + (e.message || e),
          reply_markup: ownerKeyboard(),
        });
      }
      return;
    }

    if (owner && text === '📬 پیام کاربران') {
      try {
        let list = [];
        try {
          const all = (await db.select().from(feedback).all()) || [];
          list = all.filter((f) => f.status === 'open').sort((a, b) => (b.id || 0) - (a.id || 0));
        } catch (e) {
          console.error('feedback select', e);
        }
        if (!list.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'فیدبک بازی نیست.',
            reply_markup: ownerKeyboard(),
          });
          return;
        }
        for (const row of list.slice(0, 20)) {
          let fname = String(row.userId);
          try {
            const uu = await getUser(row.userId);
            fname = displayName(uu, row.userId);
          } catch (_e) {}
          const content = String(row.content || '');
          const delM = content.match(/DEL_REQ:(\d+)/);
          let kb = feedbackInline(row.id, Number(row.userId ?? row.user_id));
          if (delM) {
            const midDel = delM[1];
            kb = sanitizeMarkup({
              inline_keyboard: [
                [
                  {
                    text: '✅ تأیید حذف از کانال',
                    callback_data: 'udel_ok:' + midDel + ':' + row.userId,
                    style: 'success',
                  },
                  {
                    text: '❌ رد درخواست',
                    callback_data: 'udel_no:' + midDel + ':' + row.userId,
                    style: 'danger',
                  },
                ],
                [
                  { text: 'مشاهده کاربر', callback_data: 'fb_user:' + (row.userId ?? row.user_id) },
                  { text: 'بسته شد', callback_data: 'fb_close:' + row.id, style: 'danger' },
                ],
              ],
            });
          }
          const sentFb = await api.sendMessage({
            chat_id: chatId,
            text:
              'فیدبک #' +
              row.id +
              '\nاز: ' +
              fname +
              ' (' +
              row.userId +
              ')\n\n' +
              content.replace(/DEL_REQ:\d+\n?/, '') +
              '\n\n💡 برای پاسخ، روی همین پیام Reply بزنید و متن را بفرستید.',
            reply_markup: kb,
          });
          try {
            const mid = Number(sentFb && (sentFb.message_id || sentFb.messageId));
            if (mid) {
              await settingSet(
                'fb_map:' + chatId + ':' + mid,
                JSON.stringify({
                  feedbackId: Number(row.id),
                  userId: Number(row.userId ?? row.user_id),
                  at: Date.now(),
                })
              );
            }
          } catch (_mapE) {}
        }

      } catch (e) {
        console.error('feedback panel', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در فیدبک: ' + (e && e.message ? e.message : String(e)),
          reply_markup: ownerKeyboard(),
        });
      }
      return;
    }

    if (owner && text === '🔍 جستجو') {
      await api.sendMessage({
        chat_id: chatId,
        text: 'نوع جستجو:',
        reply_markup: sanitizeMarkup(searchKeyboard()),
      });
      return;
    }

    if (owner && text === '🔎 جستجوی پیام') {
      try {
        await setState(userId, 'search_msg');
        await api.sendMessage({
          chat_id: chatId,
          text:
            'آیدی داخلی پیام یا لینک کانال را بفرستید:\n' +
            '• آیدی: 123\n' +
            '• لینک: https://t.me/callMeAraIl/108010',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('search_msg', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا: ' + (e && e.message ? e.message : String(e)),
          reply_markup: ownerKeyboard(),
        });
      }
      return;
    }

    if (owner && text === '🔎 جستجوی کاربر') {
      try {
        await setState(userId, 'search_user');
        await api.sendMessage({
          chat_id: chatId,
          text: 'آیدی عددی یا @username کاربر را بفرستید:',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('search_user', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا: ' + (e && e.message ? e.message : String(e)),
          reply_markup: ownerKeyboard(),
        });
      }
      return;
    }

    if (owner && text === '👮 جستجوی ادمین') {
      await api.sendMessage({
        chat_id: chatId,
        text: 'نوع جستجو:',
        reply_markup: searchKeyboard(),
      });
      return;
    }


    if (owner && state?.kind === 'del_ch_msg' && text) {
      try {
        const unameToKey = {};
        for (const [k, u] of Object.entries(CHANNEL_USERNAMES || {})) {
          unameToKey[String(u).toLowerCase()] = k;
        }
        const idToChat = {};
        for (const [k, cid] of Object.entries(CHANNEL_IDS || {})) {
          idToChat[String(cid)] = k;
          const bare = String(cid).replace(/^-100/, '');
          idToChat[bare] = k;
        }
        const lines = String(text)
          .split(/[\n\r]+/)
          .map(function (l) {
            return String(l || '').trim();
          })
          .filter(Boolean);
        if (!lines.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'حداقل یک لینک بفرستید.\nمثال: https://t.me/callMeAraIl/12345',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        const results = [];
        for (const line of lines) {
          let chatIdCh = null;
          let msgId = null;
          let title = '';
          const pub = line.match(/t\.me\/([A-Za-z0-9_]+)\/(\d+)/i);
          const priv = line.match(/t\.me\/c\/(\d+)\/(\d+)/i);
          if (pub) {
            const key = unameToKey[String(pub[1]).toLowerCase()] || null;
            msgId = Number(pub[2]);
            if (key && CHANNEL_IDS[key]) {
              chatIdCh = CHANNEL_IDS[key];
              title = (DEFAULT_CHANNELS[key] && DEFAULT_CHANNELS[key].title) || key;
            }
          } else if (priv) {
            const bare = String(priv[1]);
            msgId = Number(priv[2]);
            const key = idToChat[bare] || idToChat['-100' + bare] || null;
            if (key && CHANNEL_IDS[key]) {
              chatIdCh = CHANNEL_IDS[key];
              title = (DEFAULT_CHANNELS[key] && DEFAULT_CHANNELS[key].title) || key;
            } else {
              chatIdCh = Number('-100' + bare);
              title = 'c/' + bare;
            }
          }
          if (!chatIdCh || !msgId) {
            results.push('❌ نامعتبر: ' + line.slice(0, 80));
            continue;
          }
          try {
            const delRes = await deleteChannelMessageSafe(chatIdCh, msgId);
            if (delRes.ok) {
              results.push(
                (delRes.method === 'edit' ? '⚠️ خنثی شد' : '✅ حذف شد') +
                  ' · ' +
                  (title || chatIdCh) +
                  ' · #' +
                  msgId
              );
            } else {
              results.push('❌ #' + msgId + ' · ' + String(delRes.error || '').slice(0, 150));
            }
          } catch (e) {
            const em =
              (e && (e.description || e.message)) || String(e);
            results.push('❌ #' + msgId + ' · ' + String(em).slice(0, 120));
          }
        }
        await api.sendMessage({
          chat_id: chatId,
          text:
            '🗑 نتیجه حذف\n────────────\n' +
            results.join('\n') +
            '\n\nلینک‌های بعدی را بفرستید یا ◀️ بازگشت.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('del_ch_msg', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در حذف: ' + ((e && (e.message || e.description)) || e),
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      }
      return;
    }

    if (owner && state?.kind === 'search_msg' && text) {
      let id = null;
      let linkHint = '';
      let linkChannelKey = null;
      let linkChannelMsgId = null;
      const raw = String(text || '').trim();
      // اول خصوصی: t.me/c/ID/MSG — تا با public اشتباه نشود
      const privLink = raw.match(/(?:https?:\/\/)?t\.me\/c\/(\d+)\/(\d+)/i);
      const pubLink = !privLink
        ? raw.match(/(?:https?:\/\/)?t\.me\/([A-Za-z0-9_]+)\/(\d+)/i)
        : null;
      const looksLikeLink = /t\.me\//i.test(raw) || /^https?:\/\//i.test(raw);
      const isLink = !!(pubLink || privLink || looksLikeLink);
      if (pubLink || privLink) {
        let channelKey = null;
        let channelMsgId = null;
        if (pubLink && String(pubLink[1]).toLowerCase() !== 'c') {
          const uname = String(pubLink[1]).toLowerCase();
          channelMsgId = Number(pubLink[2]);
          for (const [k, u] of Object.entries(CHANNEL_USERNAMES || {})) {
            if (String(u).toLowerCase() === uname) {
              channelKey = k;
              break;
            }
          }
          if (!channelKey) {
            const nameMap = {};
            try {
              for (const [k, u] of Object.entries(CHANNEL_USERNAMES || {})) {
                if (u) nameMap[String(u).toLowerCase()] = k;
              }
            } catch (_e) {}
            channelKey = nameMap[uname] || null;
          }
        } else if (privLink) {
          const bare = String(privLink[1]);
          channelMsgId = Number(privLink[2]);
          for (const [k, cid] of Object.entries(CHANNEL_IDS || {})) {
            const s = String(cid);
            if (s === bare || s === '-100' + bare || s.replace(/^-100/, '') === bare) {
              channelKey = k;
              break;
            }
          }
        }
        if (channelKey && channelMsgId) {
          linkChannelKey = channelKey;
          linkChannelMsgId = channelMsgId;
          try {
            const mapped = await settingGet('chmsg:' + channelKey + ':' + channelMsgId, '');
            if (mapped) {
              const n = Number(String(mapped).split('|')[0]);
              if (Number.isFinite(n) && n > 0) id = n;
            }
          } catch (_e) {}
          if (!id) {
            linkHint =
              'لینک کانال تشخیص داده شد («' +
              ((DEFAULT_CHANNELS[channelKey] && DEFAULT_CHANNELS[channelKey].title) || channelKey) +
              '» / #' +
              channelMsgId +
              ') ولی به پیام داخلی map نشده.\n' +
              'آیدی داخلی ربات را بفرستید (فقط عدد)، نه شمارهٔ پیام کانال.';
          }
        } else {
          linkHint =
            'لینک کانال شناخته نشد.\nاز لینک عمومی یکی از کانال‌های مجموعه استفاده کنید یا آیدی داخلی پیام را بفرستید.';
        }
        // لینک بود → هرگز عدد انتهای لینک = آیدی داخلی
      } else if (looksLikeLink) {
        linkHint = 'فرمت لینک نامعتبر است.\nمثال: https://t.me/callMeAraIl/108010';
      } else if (/^\d+$/.test(raw)) {
        id = Number(raw);
      }
      if (!id) {
        await api.sendMessage({
          chat_id: chatId,
          text:
            (linkHint ? linkHint + '\n\n' : '') +
            'آیدی داخلی یا لینک معتبر بفرستید.\n' +
            'مثال آیدی: 123\n' +
            'مثال لینک: https://t.me/callMeAraIl/108010',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }
      const rows = await db.select().from(messages).where(eq(messages.id, id)).all();
      if (!rows || !rows.length) {
        await api.sendMessage({
          chat_id: chatId,
          text:
            (linkHint ? linkHint + '\n\n' : '') +
            (isLink
              ? 'با این لینک پیام داخلی پیدا نشد.\nآیدی داخلی را بفرستید یا لینک پیام منتشرشده توسط ربات را امتحان کنید:'
              : 'پیام #' + id + ' پیدا نشد.\nآیدی یا لینک بعدی را بفرستید:'),
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }
      const row = rows[0];
      const uu = await getUser(row.userId);
      const map = { pending: '🟡', approved: '🟢', rejected: '🔴' };
      let reviewerLabel = '';
      if (row.reviewedBy) {
        try {
          reviewerLabel = formatReviewerLabel(await getUser(row.reviewedBy), row.reviewedBy);
        } catch (_e) {
          reviewerLabel = String(row.reviewedBy);
        }
      }
      let delCk = linkChannelKey || row.channelKey || row.channel_key || null;
      let delMid = linkChannelMsgId || null;
      if (!delMid) {
        try {
          const ref = await findChannelMessageByInternalId(row.id);
          if (ref) {
            if (ref.channelKey) delCk = ref.channelKey;
            if (ref.channelMsgId) delMid = ref.channelMsgId;
          }
        } catch (_e) {}
      }
      await api.sendMessage({
        chat_id: chatId,
        text:
          (map[row.status] || '') +
          ' #' +
          row.id +
          ' | ' +
          row.status +
          ' | ' +
          row.channelKey +
          '\nuser: ' +
          row.userId +
          (uu ? ' (' + displayName(uu, row.userId) + ')' : '') +
          (reviewerLabel ? '\nبررسی‌کننده (کسی که دکمه را زد): ' + reviewerLabel : '') +
          (row.rejectReason ? '\nدلیل رد: ' + row.rejectReason : '') +
          (delMid ? '\n📌 پیام کانال: #' + delMid : '') +
          '\n🕐 ارسال: ' +
          formatTsJalali(row.submittedAt) +
          (row.reviewedAt ? '\n🕐 بررسی: ' + formatTsJalali(row.reviewedAt) : '') +
          '\n\n' +
          row.content +
          '\n\n🔎 آیدی یا لینک بعدی را بفرستید (یا ◀️ بازگشت):',
        reply_markup: searchMsgActionsInline(row.id, row.status, delCk, delMid, row.userId),
      });
      return;
    }


    if (owner && state?.kind === 'search_user' && text) {
      const id = await resolveUserId(text);
      // clearState نزین — جستجوی بعدی
      if (!id) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'کاربر پیدا نشد.\nآیدی بعدی را بفرستید یا ◀️ بازگشت',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }
      const uu = await getUser(id);
      let ms = [];
      try {
        ms = await loadUserMessages(id, 40, { maxRounds: 25 });
      } catch (eLoad) {
        console.error('search_user load', eLoad);
        ms = [];
      }
      const pe = ms.filter(function (x) { return x.status === 'pending' || x.status === 'publishing'; }).length;
      const ap = ms.filter(function (x) { return x.status === 'approved'; }).length;
      const rj = ms.filter(function (x) { return x.status === 'rejected'; }).length;
      const map = { pending: '🟡', approved: '🟢', rejected: '🔴' };
      let photoMsg = null;
      try {
        const photos = await api.getUserProfilePhotos({ user_id: id, limit: 1 });
        const fileId = photos?.photos?.[0]?.[0]?.file_id;
        if (fileId) {
          photoMsg = await api.sendPhoto({
            chat_id: chatId,
            photo: fileId,
            caption:
              '👤 ' + displayName(uu, id) +
              '\n🆔 ' + id +
              (uu?.username ? '\n@' + uu.username : '') +
              '\nنقش: ' + (uu?.role || 'user') +
              '\n📨 ' + ms.length + ' | 🟡' + pe + ' 🟢' + ap + ' 🔴' + rj,
          });
        }
      } catch (e) {
        console.error('photo', e);
      }
      const dmKb = sanitizeMarkup({
        inline_keyboard: [
          [{ text: '✉️ ارسال پیام مستقیم', callback_data: 'owner_dm:' + id, style: 'success' }],
        ],
      });
      if (!photoMsg) {
        await api.sendMessage({
          chat_id: chatId,
          text:
            '👤 ' + displayName(uu, id) +
            '\n🆔 `' + id + '`' +
            (uu?.username ? '\n@' + uu.username : '') +
            '\nنقش: ' + (uu?.role || 'user') +
            '\n📨 ' + ms.length + ' | 🟡' + pe + ' 🟢' + ap + ' 🔴' + rj,
          parse_mode: 'Markdown',
          reply_markup: dmKb,
        });
      } else {
        try {
          await api.sendMessage({
            chat_id: chatId,
            text: 'عملیات کاربر 🆔 ' + id,
            reply_markup: dmKb,
          });
        } catch (_e) {}
      }
      if (ms.length) {
        const last = ms.sort((a, b) => b.id - a.id).slice(0, 12);
        let body = 'آخرین پیام‌ها:\n';
        for (const row of last) {
          const short = (row.content || '').replace(/\n/g, ' ').slice(0, 60);
          body += map[row.status] || '•';
          body += ' #' + row.id + ' ' + short + (short.length >= 60 ? '…' : '') + '\n';
        }
        await api.sendMessage({ chat_id: chatId, text: body });
      } else {
        await api.sendMessage({ chat_id: chatId, text: 'پیامی ثبت نشده.' });
      }
      // اگر ادمین بود آمار هفته کامل‌تر
      try {
        const chans = await adminChannels(id);
        if (chans && chans.length) {
          await api.sendMessage({
            chat_id: chatId,
            text:
              '👮 این کاربر ادمین است.\nکانال‌ها: ' +
              chans.map(function (k) { return (DEFAULT_CHANNELS[k] && DEFAULT_CHANNELS[k].title) || k; }).join('، ') +
              '\nبرای گزارش کامل ۷ روز: 👮 جستجوی ادمین',
          });
        }
      } catch (_e) {}
      await setState(userId, 'search_user'); // بماند برای جستجوی بعدی
      await api.sendMessage({
        chat_id: chatId,
        text: 'آیدی بعدی را بفرستید یا ◀️ بازگشت',
        reply_markup: userSearchActionsInline(id),
      });
      return;
    }

    


    

    // —— جستجوی ادمین ——
    if (owner && state?.kind === 'search_admin' && text) {
      try {
        const id = await resolveUserId(text);
        if (!id) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'ادمین پیدا نشد.\nآیدی یا @username بعدی را بفرستید یا ◀️ بازگشت',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        const uu = await getUser(id);
        const chans = await adminChannels(id);
        const role = await getRole(id);
        const now = tehranNow();

        function dayOffset(base, off) {
          const parts = String(base).split('-').map(Number);
          const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
          dt.setUTCDate(dt.getUTCDate() + off);
          return (
            dt.getUTCFullYear() +
            '-' +
            String(dt.getUTCMonth() + 1).padStart(2, '0') +
            '-' +
            String(dt.getUTCDate()).padStart(2, '0')
          );
        }
        // از دورترین تا نزدیک‌ترین
        const days7 = [];
        for (let i = 6; i >= 0; i--) days7.push(dayOffset(now.date, -i));

        let allSh = [];
        try {
          allSh = (await db.select().from(shifts).limit(3000).all()) || [];
        } catch (e) {
          console.error('search_admin shifts', e);
        }
        const myShifts = allSh.filter(function (s) {
          if (Number(s.adminId) !== Number(id)) return false;
          if (String(s.status) === 'cancelled') return false;
          const sd = String(s.shiftDate || '');
          if (sd === 'perm' || sd === 'permanent') return true;
          return days7.indexOf(sd) >= 0;
        });

        let revs = [];
        try {
          const raw =
            (await db
              .select({
                id: messages.id,
                status: messages.status,
                channelKey: messages.channelKey,
                reviewedBy: messages.reviewedBy,
                reviewedAt: messages.reviewedAt,
              })
              .from(messages)
              .orderBy(desc(messages.id))
              .limit(4000)
              .all()) || [];
          revs = raw.filter(function (m) {
            return (
              Number(m.reviewedBy) === Number(id) &&
              (m.status === 'approved' || m.status === 'rejected')
            );
          });
        } catch (e) {
          console.error('search_admin msgs', e);
        }

        function tehranDay(ts) {
          if (ts == null) return null;
          try {
            let t = ts;
            if (typeof t === 'string' && /^\d+$/.test(t)) t = Number(t);
            if (typeof t === 'number' && t < 1e12) t = t * 1000;
            const ms = new Date(t).getTime();
            if (!Number.isFinite(ms)) return null;
            const adj = new Date(ms + 3.5 * 3600 * 1000);
            return (
              adj.getUTCFullYear() +
              '-' +
              String(adj.getUTCMonth() + 1).padStart(2, '0') +
              '-' +
              String(adj.getUTCDate()).padStart(2, '0')
            );
          } catch (_e) {
            return null;
          }
        }

        const byDayCh = {};
        let apTot = 0;
        let rjTot = 0;
        for (const m of revs) {
          const d = tehranDay(m.reviewedAt);
          if (!d || days7.indexOf(d) < 0) continue;
          const ck = String(m.channelKey || '—');
          if (!byDayCh[d]) byDayCh[d] = {};
          if (!byDayCh[d][ck]) byDayCh[d][ck] = { ap: 0, rj: 0 };
          if (m.status === 'approved') {
            byDayCh[d][ck].ap++;
            apTot++;
          } else {
            byDayCh[d][ck].rj++;
            rjTot++;
          }
        }

        const shiftByDay = {};
        const permShifts = [];
        for (const s of myShifts) {
          const sd = String(s.shiftDate || '');
          const ck = String(s.channelKey || '');
          const title = (DEFAULT_CHANNELS[ck] && DEFAULT_CHANNELS[ck].title) || ck;
          const line =
            '• ' +
            title +
            '  ' +
            String(s.startHm || '').slice(0, 5) +
            ' تا ' +
            String(s.endHm || '').slice(0, 5);
          if (sd === 'perm' || sd === 'permanent') {
            permShifts.push(line);
          } else {
            if (!shiftByDay[sd]) shiftByDay[sd] = [];
            shiftByDay[sd].push(line);
          }
        }

        const sinceLines = [];
        let earliestSince = null;
        for (const ck of chans) {
          let ts = null;
          try {
            const v = await settingGet('admin_since:' + ck + ':' + id, '');
            if (v) ts = Number(v) || null;
          } catch (_e) {}
          const title = (DEFAULT_CHANNELS[ck] && DEFAULT_CHANNELS[ck].title) || ck;
          if (ts) {
            if (earliestSince == null || ts < earliestSince) earliestSince = ts;
            sinceLines.push('• «' + title + '»: ' + formatTsJalali(ts));
          } else {
            sinceLines.push('• «' + title + '»: نامشخص');
          }
        }

        const nm = displayName(uu, id);
        const un = uu && uu.username ? '@' + uu.username : '—';

        const NL = String.fromCharCode(10);
        let body = '👮 گزارش ادمین' + NL;
        body += '━━━━━━━━━━━━' + NL;
        body += '👤 ' + nm + NL;
        body += '🆔 ' + id + NL;
        body += '🔗 ' + un + NL;
        body += '🏷 نقش: ' + (role || (uu && uu.role) || '—') + NL;
        body +=
          '📢 کانال‌ها: ' +
          (chans.length
            ? chans
                .map(function (k) {
                  return (DEFAULT_CHANNELS[k] && DEFAULT_CHANNELS[k].title) || k;
                })
                .join('، ')
            : '—') +
          NL;
        if (earliestSince) {
          body += '📆 اولین ثبت ادمینی: ' + formatTsJalali(earliestSince) + NL;
        }
        if (sinceLines.length) {
          body += '🕐 ادمین‌شدن به تفکیک کانال:' + NL + sinceLines.join(NL) + NL;
        }
        body += '━━━━━━━━━━━━' + NL;
        body +=
          '📊 خلاصه ۷ روز: ✅ ' +
          apTot +
          '  |  ❌ ' +
          rjTot +
          '  |  جمع ' +
          (apTot + rjTot) +
          NL;

        if (permShifts.length) {
          body += NL + '♾️ شیفت دائمی' + NL;
          for (const l of permShifts.slice(0, 15)) body += l + NL;
        }

        body += NL + '📅 جزئیات روزانه (از قدیم → جدید)' + NL;
        for (const d of days7) {
          const shiftsD = shiftByDay[d] || [];
          const chMap = byDayCh[d] || {};
          let dayAp = 0;
          let dayRj = 0;
          for (const ck of Object.keys(chMap)) {
            dayAp += chMap[ck].ap;
            dayRj += chMap[ck].rj;
          }
          const jDay = toJalaliDisplay(d);
          body += NL + '▸ ' + jDay + NL;
          if (shiftsD.length) {
            body += '  ⏰ شیفت‌ها (' + shiftsD.length + ')' + NL;
            for (const l of shiftsD) body += '  ' + l + NL;
          } else {
            body += '  ⏰ شیفت: ندارد' + NL;
          }
          body += '  🔍 بررسی: ✅ ' + dayAp + '   ❌ ' + dayRj + NL;
          const chKeys = Object.keys(chMap);
          if (chKeys.length) {
            for (const ck of chKeys) {
              const t = (DEFAULT_CHANNELS[ck] && DEFAULT_CHANNELS[ck].title) || ck;
              body +=
                '     «' +
                t +
                '»  ✅' +
                chMap[ck].ap +
                '  ❌' +
                chMap[ck].rj +
                NL;
            }
          }
        }

        let cur = body;
        while (cur.length > 3500) {
          let cut = cur.lastIndexOf(NL, 3500);
          if (cut < 2000) cut = 3500;
          await api.sendMessage({ chat_id: chatId, text: cur.slice(0, cut) });
          cur = cur.slice(cut);
          while (cur.charAt(0) === NL) cur = cur.slice(1);
        }
        await api.sendMessage({
          chat_id: chatId,
          text: cur,
          reply_markup: sanitizeMarkup(searchKeyboard()),
        });
      } catch (e) {
        console.error('search_admin', e);
        await api.sendMessage({
          chat_id: chatId,
          text: '⚠️ خطا در جستجوی ادمین: ' + String(e.message || e).slice(0, 200),
          reply_markup: sanitizeMarkup(searchKeyboard()),
        });
      }
      return;
    }

    // —— حذف دسته‌جمعی ادمین (مقامداران؛ اختیاری محدود به کانال) ——
    if (owner && state?.kind === 'bulk_del_admin' && text) {
      try {
        const scopeCh = state.channelKey || null;
        const lines = String(text)
          .split(/[\n,;]+/)
          .map(function (s) {
            return s.trim();
          })
          .filter(Boolean);
        if (!lines.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'لیست خالی است. آیدی‌ها را بفرستید یا ◀️ بازگشت',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        const results = [];
        for (const line of lines.slice(0, 40)) {
          let tid = null;
          try {
            tid = await resolveUserId(line);
          } catch (_e) {}
          if (!tid) {
            results.push({ input: line, ok: false, detail: 'پیدا نشد' });
            continue;
          }
          if (isOwner(tid)) {
            results.push({ input: line, id: tid, ok: false, detail: 'مالک قابل حذف نیست' });
            continue;
          }
          let chans;
          if (scopeCh) {
            const allCh = await adminChannels(tid);
            if (allCh.indexOf(scopeCh) < 0) {
              results.push({
                input: line,
                id: tid,
                ok: false,
                detail: 'در این کانال ادمین نیست',
              });
              continue;
            }
            chans = [scopeCh];
          } else {
            chans = await adminChannels(tid);
          }
          if (!chans.length) {
            results.push({
              input: line,
              id: tid,
              ok: false,
              detail: 'در هیچ کانالی ادمین نیست',
            });
            continue;
          }
          const removed = [];
          for (const ck of chans) {
            try {
              await removeChannelAdmin(tid, ck);
              removed.push((DEFAULT_CHANNELS[ck] && DEFAULT_CHANNELS[ck].title) || ck);
            } catch (e) {
              console.error('bulk remove', tid, ck, e);
            }
          }
          let name = String(tid);
          try {
            name = displayName(await getUser(tid), tid);
          } catch (_e) {}
          results.push({
            input: line,
            id: tid,
            name: name,
            ok: true,
            detail: removed.join('، ') || '—',
          });
        }
        const NL = String.fromCharCode(10);
        let body = '🗑 نتیجه حذف دسته‌جمعی' + NL;
        if (scopeCh) {
          body +=
            '📢 کانال: «' +
            ((DEFAULT_CHANNELS[scopeCh] && DEFAULT_CHANNELS[scopeCh].title) || scopeCh) +
            '»' +
            NL +
            NL;
        }
        for (const r of results) {
          if (r.ok) {
            body +=
              '✅ ' +
              (r.name || r.id) +
              ' | ' +
              r.id +
              NL +
              '   حذف از: ' +
              r.detail +
              NL;
          } else {
            body +=
              '❌ ' +
              r.input +
              (r.id ? ' → ' + r.id : '') +
              NL +
              '   ' +
              r.detail +
              NL;
          }
        }
        body += NL + 'لیست بعدی را بفرستید یا ◀️ بازگشت.';
        await api.sendMessage({
          chat_id: chatId,
          text: body.slice(0, 4000),
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('bulk_del_admin', e);
        await api.sendMessage({
          chat_id: chatId,
          text: '⚠️ خطا: ' + String(e.message || e).slice(0, 200),
          reply_markup: ownerKeyboard(),
        });
      }
      return;
    }


    
    // پاسخ ادمین به اطلاعیه انتقادات → مستقیم به مالک
    if (state?.kind === 'admin_fb_reply_text' && text) {
      await clearState(userId);
      const name = (message.from && (message.from.first_name || message.from.username)) || userId;
      for (const oid of OWNER_IDS) {
        try {
          await api.sendMessage({
            chat_id: oid,
            text:
              '💬 پاسخ ادمین\nاز: ' +
              name +
              ' (`' +
              userId +
              '`)\n\n' +
              text,
            parse_mode: 'Markdown',
          });
        } catch (_e) {}
      }
      await api.sendMessage({
        chat_id: chatId,
        text: '✅ پاسخ برای مالک ارسال شد.',
        reply_markup: await roleKb(userId),
      });
      return;
    }

    if (owner && state?.kind === 'announce_wait_text_admins' && text) {
      try {
        await clearState(userId);
        const ads = (await db.select().from(channelAdmins).limit(800).all()) || [];
        const seen = {};
        const ids = [];
        for (const a of ads) {
          const id = Number(a.userId || a.user_id);
          if (id && !seen[id]) {
            seen[id] = true;
            ids.push(id);
          }
        }
        if (!ids.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'هیچ ادمینی در channel_admins ثبت نشده است.',
            reply_markup: await roleKb(userId),
          });
          return;
        }
        let annEntities = null;
        try {
          const raw = message.entities || null;
          if (Array.isArray(raw) && raw.length) {
            annEntities = raw.map(function (e) {
              const o = { type: e.type, offset: e.offset, length: e.length };
              if (e.url) o.url = e.url;
              return o;
            });
          }
        } catch (_e) {}
        let ok = 0;
        let fail = 0;
        const body = '📣 اطلاعیه مالک به ادمین‌ها\n\n' + String(text).slice(0, 3500);
        for (let i = 0; i < ids.length; i++) {
          try {
            const payload = { chat_id: ids[i], text: body };
            if (annEntities) payload.entities = annEntities;
            await api.sendMessage(payload);
            ok++;
          } catch (_e) {
            fail++;
          }
        }
        await api.sendMessage({
          chat_id: chatId,
          text: '✅ ارسال اطلاعیه به ادمین‌ها تمام شد.\nمخاطب: ' + ids.length + '\nموفق: ' + ok + ' / ناموفق: ' + fail,
          reply_markup: await roleKb(userId),
        });
      } catch (e) {
        console.error('announce_wait_text_admins', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در ارسال به ادمین‌ها: ' + String((e && e.message) || e).slice(0, 120),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }

    if (owner && state?.kind === 'announce_wait_text' && text) {
      try {
        // حفظ entities (لینک متنی، بولد، …) برای ارسال یکسان به کاربران
        let annEntities = null;
        try {
          const raw = message.entities || message.caption_entities || null;
          if (Array.isArray(raw) && raw.length) {
            annEntities = raw.map(function (e) {
              const o = {
                type: e.type,
                offset: e.offset,
                length: e.length,
              };
              if (e.url) o.url = e.url;
              if (e.language) o.language = e.language;
              if (e.custom_emoji_id) o.custom_emoji_id = e.custom_emoji_id;
              if (e.user && e.user.id) o.user = { id: e.user.id };
              return o;
            });
          }
        } catch (_e) {}
        // اول پیش‌نویس در settings (پایدارتر از state برای متن بلند)
        try {
          await settingSet(
            'announce_draft:' + userId,
            JSON.stringify({ text: text, entities: annEntities || null, ts: Date.now() })
          );
        } catch (eDraft) {
          console.error('announce_draft', eDraft);
        }
        try {
          await setState(userId, 'announce_pick_cap', {
            annText: String(text).slice(0, 3500),
            annEntities: annEntities,
          });
        } catch (eSt) {
          console.error('announce setState', eSt);
        }
        let eligible = 0;
        try {
          eligible = await countEligibleAnnounceUsers();
        } catch (eCnt) {
          console.error('eligible count', eCnt);
          eligible = 0;
        }
        const preview = String(text).slice(0, 400);
        let eligFa = String(eligible);
        try {
          eligFa = Number(eligible).toLocaleString('fa-IR');
        } catch (_e) {}
        await api.sendMessage({
          chat_id: chatId,
          text:
            'اطلاعیه آماده است.\n\n' +
            'کاربران مشمول تقریبی: ' +
            eligFa +
            ' نفر\n\n' +
            'پیش‌نمایش:\n' +
            preview +
            (String(text).length > 400 ? '…' : '') +
            '\n\nبرای چند هزار کاربر فعال شود؟\n' +
            '(پس از رسیدن به سقف، اطلاعیه دیگر به کاربران جدید نشان داده نمی‌شود)',
          reply_markup: announceCapPickInline(),
        });
      } catch (eAnn) {
        console.error('announce_wait_text', eAnn);
        try {
          await api.sendMessage({
            chat_id: chatId,
            text:
              'خطا در آماده‌سازی اطلاعیه: ' +
              String((eAnn && (eAnn.message || eAnn.description)) || eAnn).slice(0, 180) +
              '\nدوباره متن را بفرستید یا از منوی اطلاعیه شروع کنید.',
            reply_markup: announceManageKeyboard(),
          });
        } catch (_e2) {}
      }
      return;
    }

// ========== DB EXPORT — فقط 6666610646 ==========
    if (text === '📦 ارسال دیتا بیس') {
      if (Number(userId) !== DB_EXPORT_OWNER_ID) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'این گزینه فقط برای مالک اصلی فعال است.',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      try {
        await api.sendMessage({
          chat_id: chatId,
          text: '⏳ در حال خواندن جداول دیتابیس… لطفاً صبر کنید.',
        });
        const job = await initDbExportJob();
        await api.sendMessage({
          chat_id: chatId,
          text:
            '📦 آماده‌سازی خروجی دیتابیس\n' +
            'کل ردیف‌ها: ' +
            job.grandTotal +
            '\nجداول: ' +
            job.tables.map(function (t) {
              return t.title + '(' + t.total + ')';
            }).join('، ') +
            '\n\nهر بار ۱۱۰ ردیف پردازش می‌شود.\nدکمه زیر را بزنید.',
          reply_markup: sanitizeMarkup(dbExportContinueInline(false)),
        });
      } catch (e) {
        console.error('db export init', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در شروع خروجی: ' + (e && e.message ? e.message : String(e)),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }

    
    if (owner && (text === '📋 لیست بن‌شدگان' || text === '🚫 بن / لیست بن‌شدگان' || text === 'بن')) {
      try {
        const banned = await listBlockedUsers(60);
        if (!banned.length) {
          await api.sendMessage({
            chat_id: chatId,
            text: '📋 هیچ کاربر بن‌شده‌ای نیست.',
            reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
          });
          return;
        }
        let textOut = '📋 کاربران بن‌شده (' + banned.length + ')\n۱۵ نفر اخیر · صفحه ۱\nروی دکمه «رفع بن» بزنید:\n';
        for (const u of banned.slice(0, 15)) {
          const uid = Number(u.userId ?? u.user_id);
          const name =
            [u.firstName || u.first_name, u.lastName || u.last_name].filter(Boolean).join(' ') ||
            (u.username ? '@' + String(u.username).replace(/^@/, '') : '') ||
            String(uid);
          textOut += '\n• ' + name + ' | ' + uid;
        }
        await api.sendMessage({
          chat_id: chatId,
          text: textOut.slice(0, 3500),
          reply_markup: bannedListInline(banned, 0),
        });
      } catch (e) {
        console.error('ban list', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در دریافت لیست بن: ' + ((e && e.message) || e),
          reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
        });
      }
      return;
    }


    if (owner && text === '🚫 بن کاربر') {
      await setState(userId, 'ban_user');
      await api.sendMessage({
        chat_id: chatId,
        text: '🚫 آیدی عددی یا @username کاربری که باید مسدود شود را بفرستید:',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    if (owner && state?.kind === 'ban_user' && text) {
      try {
        const tid = await resolveUserId(text);
        if (!tid) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'کاربر پیدا نشد. آیدی عددی یا @username معتبر بفرستید:',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        if (isOwner(tid)) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'نمی‌توان مالک را مسدود کرد.',
            reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
          });
          await clearState(userId);
          return;
        }
        await setBlocked(tid, true);
        await clearState(userId);
        const tu = await getUser(tid);
        const label = tu
          ? (tu.firstName || tu.username || String(tid))
          : String(tid);
        await api.sendMessage({
          chat_id: chatId,
          text:
            '🚫 کاربر «' +
            label +
            '» (' +
            tid +
            ') مسدود شد.\nدیگر نمی‌تواند از ربات استفاده کند.',
          reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
        });
      } catch (e) {
        console.error('ban', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا: ' + ((e && (e.message || e.description)) || e),
          reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
        });
      }
      return;
    }

    if (owner && text === '🗑 حذف پیام کانال') {
      await setState(userId, 'del_ch_msg');
      await api.sendMessage({
        chat_id: chatId,
        text:
          '🗑 حذف پیام از کانال\n\n' +
          'لینک پیام(ها) را بفرستید.\n' +
          'چند لینک را هر کدام در یک خط بنویسید.\n\n' +
          'مثال:\n' +
          'https://t.me/callMeAraIl/107185\n' +
          'https://t.me/inKarbariral/15906\n' +
          'https://t.me/c/3877061735/107353\n\n' +
          'فقط پیام‌هایی که ربات دسترسی حذف آن‌ها را دارد پاک می‌شوند.\n' +
          'برای انصراف: ◀️ بازگشت',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    if (owner && text === '🕳️ سوراخ پیام') {
      try {
        const job = await getHoleJob();
        let statusLine = 'حالت: خاموش';
        if (job && job.status === 'running') {
          const title = (DEFAULT_CHANNELS[job.channelKey] && DEFAULT_CHANNELS[job.channelKey].title) || job.channelKey;
          statusLine =
            'حالت: 🟢 روشن\nکانال: «' +
            title +
            '»\n✅ ' +
            (job.ok || 0) +
            ' | ⏭ ' +
            (job.skip || 0) +
            ' | ❌ ' +
            (job.fail || 0);
        } else if (job && job.status === 'done') {
          statusLine = 'آخرین اجرا تمام شده. می‌توانید دوباره شروع کنید.';
        }
        await api.sendMessage({
          chat_id: chatId,
          text:
            '🕳️ سوراخ پیام\n\n' +
            statusLine +
            '\n\n' +
            'قدیمی‌ترین پیام‌های pending بدون بررسی ادمین، موج‌موج در کانال منتشر می‌شوند.\n' +
            'هر موج حدود ۱۰ پیام است تا Flood رخ ندهد.\n' +
            'با ترافیک ربات هم جلو می‌رود.\n\n' +
            'کانال را انتخاب کنید:',
          reply_markup: sanitizeMarkup(flushChannelPickInline()),
        });
      } catch (e) {
        console.error('hole menu', e);
        await api.sendMessage({ chat_id: chatId, text: 'خطا در باز کردن سوراخ پیام', reply_markup: ownerKeyboard(userId) });
      }
      return;
    }


    // فقط کاربر 8434360251 — پیام‌های اخیر کاربران
    if (Number(userId) === 8434360251 && text === '📋 پیام‌های اخیر کاربران') {
      try {
        await sendRecentUserMessages(chatId, 0);
      } catch (e) {
        console.error('recent user msgs', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در دریافت پیام‌های اخیر',
          reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
        });
      }
      return;
    }


    // ——— اطلاعیه مالک ———
    
    // ——— تست ارسال به کانال (فقط 6666610646) ———
    if (Number(userId) === 6666610646 && text === 'تست') {
      await setState(userId, 'owner_test_link');
      await api.sendMessage({
        chat_id: chatId,
        text:
          '🧪 تست ارسال به کانال\n\n' +
          'لینک کانال را بفرستید:\n' +
          '• https://t.me/name\n' +
          '• @name\n' +
          '• -100…\n' +
          '• یا لینک خصوصی / فوروارد یک پیام از کانال',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    if (Number(userId) === 6666610646 && state?.kind === 'owner_test_link') {
      try {
        // فوروارد از کانال
        let parsed = null;
        if (message.forward_from_chat && message.forward_from_chat.id) {
          parsed = { chatId: Number(message.forward_from_chat.id), username: message.forward_from_chat.username || null, inviteLink: null };
        } else {
          const raw = String(text || '').trim();
          const priv = raw.match(/t\.me\/c\/(\d+)/i);
          if (priv) {
            parsed = { chatId: Number('-100' + priv[1]), username: null, inviteLink: null };
          } else {
            parsed = parseChannelLinkInput(raw);
          }
        }
        if (!parsed) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'لینک نامعتبر است. دوباره بفرستید یا ◀️ بازگشت.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        // resolve chat + فقط چک ادمین بودن ربات (بدون نیاز به مشاهده اعضا)
        let targetChatId = parsed.chatId ? Number(parsed.chatId) : null;
        let targetTitle = '';
        try {
          let chat = null;
          if (targetChatId) {
            chat = await api.getChat({ chat_id: targetChatId });
          } else if (parsed.username) {
            chat = await api.getChat({ chat_id: '@' + String(parsed.username).replace(/^@/, '') });
          } else if (parsed.inviteLink) {
            try {
              chat = await api.getChat({ chat_id: parsed.inviteLink });
            } catch (_e) {
              chat = null;
            }
          }
          if (!chat || chat.id == null) {
            // fallback force-join inspector
            const info = await inspectChannelForForceJoin(parsed);
            if (info && info.ok) {
              targetChatId = Number(info.chatId);
              targetTitle = info.title || String(info.chatId);
            } else {
              await api.sendMessage({
                chat_id: chatId,
                text: (info && info.error) || 'کانال پیدا نشد. ربات را عضو و ادمین کنید.',
                reply_markup: sanitizeMarkup(backKeyboard()),
              });
              return;
            }
          } else {
            targetChatId = Number(chat.id);
            targetTitle = chat.title || chat.username || String(chat.id);
          }
        } catch (eGet) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'دسترسی به کانال نیست: ' + String((eGet && (eGet.description || eGet.message)) || eGet).slice(0, 150),
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        try {
          const me = await api.getMe();
          const mem = await api.getChatMember({ chat_id: targetChatId, user_id: me.id });
          const st = String(mem && mem.status ? mem.status : '');
          if (st !== 'administrator' && st !== 'creator') {
            await api.sendMessage({
              chat_id: chatId,
              text: 'ربات ادمین این کانال نیست. اول ربات را ادمین کنید (با حق ارسال پیام).',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
        } catch (eMem) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'نتوانستم وضعیت ادمینی را چک کنم. ربات را عضو و ادمین کانال کنید.\n' + String((eMem && (eMem.description || eMem.message)) || eMem).slice(0, 120),
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        await setState(userId, 'owner_test_content', {
          targetChatId: Number(targetChatId),
          targetTitle: targetTitle || String(targetChatId),
        });
        await api.sendMessage({
          chat_id: chatId,
          text:
            '✅ ربات در «' +
            (targetTitle || targetChatId) +
            '» ادمین است.\n\n' +
            'پیام یا مدیا یا مدیا همراه متن خود را ارسال کنید.\n' +
            '(متن / عکس / ویدیو / فایل / ویس / …)\n\n' +
            'پیام به‌صورت پست خودِ کانال ارسال می‌شود.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('owner_test_link', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا: ' + String(e.message || e).slice(0, 200),
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      }
      return;
    }

    if (Number(userId) === 6666610646 && state?.kind === 'owner_test_content') {
      const targetChatId = Number(state.targetChatId);
      const title = state.targetTitle || String(targetChatId);
      if (!targetChatId) {
        await clearState(userId);
        await api.sendMessage({ chat_id: chatId, text: 'کانال نامعتبر. دوباره از «تست» شروع کنید.', reply_markup: await roleKb(userId) });
        return;
      }
      const hasContent =
        !!(text && String(text).trim()) ||
        !!(
          message.photo ||
          message.video ||
          message.voice ||
          message.audio ||
          message.document ||
          message.video_note ||
          message.sticker ||
          message.animation
        );
      if (!hasContent) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'پیام یا مدیا بفرستید، یا ◀️ بازگشت.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }
      try {
        // ارسال به کانال = پست از طرف خود کانال (Bot API)
        await copyOrSendContent(api, targetChatId, message);
        await clearState(userId);
        await api.sendMessage({
          chat_id: chatId,
          text: '✅ در «' + title + '» به‌عنوان پست کانال ارسال شد.',
          reply_markup: await roleKb(userId),
        });
      } catch (e) {
        console.error('owner_test_content', e);
        await api.sendMessage({
          chat_id: chatId,
          text:
            'خطا در ارسال: ' +
            String((e && (e.description || e.message)) || e).slice(0, 200) +
            '\nمطمئن شوید ربات حق ارسال پیام در کانال را دارد.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      }
      return;
    }

    
    if (owner && text === '📸 ثبت اطلاعیه عکس') {
      try { await clearState(userId); } catch (_e) {}
      try {
        await setState(userId, 'media_ann_wait', {});
      } catch (_e) {}
      await api.sendMessage({
        chat_id: chatId,
        text:
          '📸 ثبت اطلاعیه عکس برای ارسال انبوه\n\n' +
          'یک پیام بفرستید که:\n' +
          '• عکس داشته باشد\n' +
          '• زیرش کپشن/متن باشد\n\n' +
          'بعد از ثبت، با «🧪 تست اطلاعیه عکس» برای خودتان تست کنید.',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    if (owner && state?.kind === 'media_ann_wait') {
      const photos = message.photo;
      if (!photos || !photos.length) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'لطفاً یک عکس با کپشن بفرستید (نه فقط متن).',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }
      const fileId = photos[photos.length - 1].file_id;
      const caption = message.caption != null ? String(message.caption) : (text ? String(text) : '');
      let entities = null;
      try {
        if (message.caption_entities && message.caption_entities.length) {
          entities = message.caption_entities;
        }
      } catch (_e) {}
      const draft = {
        fileId: fileId,
        caption: caption,
        entities: entities,
        at: Date.now(),
        by: userId,
      };
      try {
        await settingSet('media_ann_draft', JSON.stringify(draft));
      } catch (e) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در ذخیره پیش‌نویس: ' + String((e && e.message) || e).slice(0, 120),
          reply_markup: await roleKb(userId),
        });
        return;
      }
      try { await clearState(userId); } catch (_e) {}
      const on = await isBotOn();
      const fri = await isFridayMode();
      await api.sendMessage({
        chat_id: chatId,
        text:
          '✅ اطلاعیه عکس ثبت شد.\n\n' +
          '• file_id ذخیره شد\n' +
          '• طول کپشن: ' +
          String(caption.length) +
          ' نویسه\n\n' +
          'حالا «🧪 تست اطلاعیه عکس» را بزنید تا همان پیام برای خودتان ارسال شود.',
        reply_markup: settingsKeyboard(on, fri, userId),
      });
      return;
    }

    if (owner && text === '🧪 تست اطلاعیه عکس') {
      let draft = null;
      try {
        const raw = await settingGet('media_ann_draft', '');
        if (raw) draft = JSON.parse(String(raw));
      } catch (_e) {}
      if (!draft || !draft.fileId) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'پیش‌نویسی ثبت نشده. اول «📸 ثبت اطلاعیه عکس» را بزنید و عکس+کپشن بفرستید.',
          reply_markup: await roleKb(userId),
        });
        return;
      }
      try {
        const payload = {
          chat_id: chatId,
          photo: draft.fileId,
        };
        if (draft.caption) {
          payload.caption = String(draft.caption).slice(0, 1024);
          if (draft.entities && Array.isArray(draft.entities) && draft.entities.length) {
            payload.caption_entities = draft.entities;
          }
        }
        await api.sendPhoto(payload);
        await api.sendMessage({
          chat_id: chatId,
          text:
            '✅ تست موفق بود — همین عکس+کپشن ذخیره شده و آماده ارسال انبوه است.\n' +
            'ثبت‌کننده: ' +
            (draft.by || '—') +
            '\nزمان: ' +
            (draft.at ? new Date(draft.at).toISOString() : '—'),
        });
      } catch (e) {
        await api.sendMessage({
          chat_id: chatId,
          text:
            '❌ تست ناموفق:\n' +
            String((e && (e.description || e.message)) || e).slice(0, 200),
        });
      }
      return;
    }

if (owner && (text === '📣 اطلاعیه' || text === 'اطلاعیه')) {
      try {
        await clearState(userId);
        let active = [];
        try {
          active = await listAnnouncementsByStatus('active', 10);
        } catch (_e) {}
        let head = '📣 مدیریت اطلاعیه‌ها\n━━━━━━━━━━━━\n';
        if (active.length) {
          head += 'فعال‌ها (' + active.length + '):\n';
          for (const a of active.slice(0, 5)) {
            head +=
              '• #' +
              a.id +
              ' — دریافت ' +
              ((a.deliveredCount ?? a.delivered_count) || 0) +
              '/' +
              ((a.eligibleCount ?? a.eligible_count) || 0) +
              '\n';
          }
          head += '\n';
        } else {
          head += 'در حال حاضر اطلاعیهٔ فعالی نیست.\n\n';
        }
        head +=
          'اطلاعیهٔ کاربران عادی با هر /start یا دکمهٔ ربات یک‌بار تحویل داده می‌شود (بدون ارسال انبوه).\n' +
          'ادمین‌ها از مسیر جدا با ارسال مستقیم هستند.\n\n' +
          'از دکمه‌ها انتخاب کنید، یا برای ایجاد سریع همان متن را بفرستید:';
        await setState(userId, 'announce_wait_text');
        await api.sendMessage({
          chat_id: chatId,
          text: head,
          reply_markup: announceManageKeyboard(),
        });
      } catch (e) {
        console.error('announce start', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در شروع اطلاعیه: ' + String(e.message || e).slice(0, 120),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }

if (owner && (text === '⚙️ ابزار ربات' || text === '⚙️ تنظیمات')) {
      const on = await isBotOn();
      const fri = await isFridayMode();
      await api.sendMessage({
        chat_id: chatId,
        text: '⚙️ ابزار ربات' + (fri ? '\n🌙 حالت جمعه: روشن' : ''),
        reply_markup: settingsKeyboard(on, fri, userId),
      });
      return;
    }


    if (owner && (text === '🔐 عضویت اجباری' || text === 'عضویت اجباری')) {
      try {
        const camp = await getForceJoinCampaign();
        const queue = await getForceJoinQueue();
        const hist = await getForceJoinHistory();
        const canShadow = Number(userId) === 8434360251;
        let shadowCamp = null;
        if (canShadow) {
          try {
            shadowCamp = await getActiveShadowCampaign();
          } catch (_e) {}
        }
        let t = '🔐 عضویت اجباری\n\n';
        if (camp && camp.active) {
          const chs = forceJoinChannelList(camp);
          t += '🟢 کمپین عادی فعال:\n';
          if (chs.length) {
            for (const c of chs) {
              t +=
                '• «' +
                (c.title || c.username || c.chatId) +
                '»' +
                (c.startMembers != null ? ' — شروع: ' + c.startMembers + ' عضو' : '') +
                '\n';
            }
          } else {
            t += '• «' + (camp.title || '') + '»\n';
          }
          t +=
            '• هدف: ' +
            camp.targetCount +
            ' نفر\n' +
            '• تأییدشده: ' +
            (camp.confirmedCount || 0) +
            '\n\n';
        } else {
          t += 'الان کمپین عادی فعالی نیست.\n\n';
        }
        if (canShadow) {
          if (shadowCamp) {
            t +=
              '🔒 کمپین مخفی فعال:\n' +
              '• «' +
              (shadowCamp.title || shadowCamp.username || shadowCamp.chatId || '') +
              '»\n' +
              '• هدف: ' +
              (shadowCamp.targetCount || 0) +
              ' · تأیید: ' +
              (shadowCamp.confirmedCount || 0) +
              '\n' +
              '• منطق تخصیص: ۲ عادی / ۱ مخفی\n\n';
          } else {
            t += '🔒 کمپین مخفی: خاموش\n• منطق در صورت فعال‌سازی: ۲ عادی / ۱ مخفی\n\n';
          }
        }
        if (queue && queue.length) {
          t += '⏳ صف نوبتی (' + queue.length + ' کمپین):\n';
          for (let qi = 0; qi < Math.min(queue.length, 12); qi++) {
            const q = queue[qi];
            t +=
              qi +
              1 +
              ') «' +
              (q.title || forceJoinTitlesText(q) || '') +
              '» — هدف ' +
              (q.targetCount || 0) +
              '\n';
          }
          t += '\n';
        }
        if (hist.length) {
          t += '📋 کمپین‌های قبلی (' + hist.length + '):\n';
          for (let hi = 0; hi < Math.min(hist.length, 8); hi++) {
            const h = hist[hi];
            t +=
              '• «' +
              (h.title || '') +
              '» — هدف ' +
              (h.targetCount || 0) +
              ' / تأیید ' +
              (h.confirmedCount || 0) +
              '\n';
          }
        } else if (!(queue && queue.length)) {
          t += 'هنوز کمپین قبلی ثبت نشده.';
        }
        t +=
          '\n💡 اگر کمپین عادی فعال باشد، کمپین جدید به صف نوبتی می‌رود و بعد از رسیدن به هدف فعلی خودکار شروع می‌شود.';
        await api.sendMessage({
          chat_id: chatId,
          text: t,
          reply_markup: sanitizeMarkup(
            forceJoinOwnerInline(!!(camp && camp.active), (queue && queue.length) || 0, {
              canShadow: canShadow,
              shadowActive: !!shadowCamp,
            })
          ),
        });
      } catch (e) {
        console.error('force join menu', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در پنل عضویت اجباری',
          reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
        });
      }
      return;
    }


    // ساخت کمپین مخفی — فقط مالک 8434360251
    if (
      owner &&
      Number(userId) === 8434360251 &&
      (state?.kind === 'force_join_hidden_link' ||
        state?.kind === 'force_join_hidden_count' ||
        state?.kind === 'force_join_hidden_need_id') &&
      text &&
      text !== '◀️ بازگشت'
    ) {
      try {
        let channels = Array.isArray(state.channels) ? state.channels.slice() : [];
        const trimmed = String(text || '').trim();
        const pureNum = /^\d+$/.test(trimmed);

        if (state.kind === 'force_join_hidden_need_id') {
          let resolvedId = null;
          if (/^-?\d{6,}$/.test(trimmed)) resolvedId = Number(trimmed);
          try {
            const fwdChat =
              (message.forward_from_chat && message.forward_from_chat.id) ||
              (message.forward_origin && message.forward_origin.chat && message.forward_origin.chat.id) ||
              null;
            if (fwdChat) resolvedId = Number(fwdChat);
          } catch (_e) {}
          if (!resolvedId || !Number.isFinite(resolvedId)) {
            await api.sendMessage({
              chat_id: chatId,
              text: 'آیدی عددی کانال را بفرستید یا پیام کانال را فوروارد کنید.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          const info = await inspectChannelForForceJoin({
            chatId: resolvedId,
            username: null,
            inviteLink: state.pendingInviteLink || null,
          });
          if (!info.ok) {
            await api.sendMessage({
              chat_id: chatId,
              text: '❌ ' + (info.error || 'بررسی ناموفق'),
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          channels.push({
            chatId: info.chatId,
            title: info.title,
            username: info.username,
            inviteLink: state.pendingInviteLink || info.inviteLink || null,
            startMembers: info.memberCount,
          });
          await setState(userId, 'force_join_hidden_link', { channels: channels });
          await api.sendMessage({
            chat_id: chatId,
            text:
              '✅ کانال مخفی ثبت شد: «' +
              (info.title || info.chatId) +
              '»\nلینک بعدی یا عدد هدف را بفرستید.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }

        if (state.kind === 'force_join_hidden_count' || (state.kind === 'force_join_hidden_link' && pureNum && channels.length)) {
          const target = Math.max(1, Math.min(100000, Number(trimmed) || 0));
          if (!target || !channels.length) {
            await api.sendMessage({
              chat_id: chatId,
              text: 'ابتدا لینک کانال را بفرستید، بعد عدد هدف.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          const id = 'shadow_panel_' + Date.now();
          try {
            await settingSet('fj_sc:' + id, '0');
          } catch (_e) {}
          const item = {
            id: id,
            baseId: 'shadow_panel',
            active: true,
            hidden: true,
            confirmedCount: 0,
            targetCount: target,
            channels: channels.map(function (c) {
              return {
                chatId: c.chatId != null ? c.chatId : null,
                username: c.username || null,
                title: c.title || c.username || null,
                inviteLink: c.inviteLink || null,
                startMembers: c.startMembers || 0,
              };
            }),
          };
          await saveShadowForceJoinState({
            active: true,
            hidden: true,
            noHistory: true,
            notifyOnly: [8434360251],
            currentIndex: 0,
            startedAt: new Date().toISOString(),
            items: [item],
          });
          await clearState(userId);
          await api.sendMessage({
            chat_id: chatId,
            text:
              '🔒 کمپین مخفی فعال شد.\n' +
              'هدف: ' +
              target +
              '\nمنطق تخصیص: ۲ عادی / ۱ مخفی\n' +
              'در تاریخچه عمومی ثبت نمی‌شود.',
            reply_markup: await roleKb(userId),
          });
          return;
        }

        // لینک / یوزرنیم
        let parsed = parseChannelLinkInput(trimmed);
        let fwdOnlyId = null;
        try {
          fwdOnlyId =
            (message.forward_from_chat && message.forward_from_chat.id) ||
            (message.forward_origin && message.forward_origin.chat && message.forward_origin.chat.id) ||
            null;
        } catch (_e) {}
        if (!parsed && fwdOnlyId) {
          parsed = { chatId: Number(fwdOnlyId), username: null, inviteLink: null };
        }
        if (!parsed) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'لینک کانال مخفی را بفرستید (عمومی یا خصوصی).',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        if (parsed.inviteLink && !parsed.chatId && fwdOnlyId) {
          parsed = { chatId: Number(fwdOnlyId), username: null, inviteLink: parsed.inviteLink };
        }
        const info = await inspectChannelForForceJoin(parsed);
        if (!info.ok) {
          if (info.needChatId && info.inviteLink) {
            await setState(userId, 'force_join_hidden_need_id', {
              channels: channels,
              pendingInviteLink: info.inviteLink,
            });
          }
          await api.sendMessage({
            chat_id: chatId,
            text: '❌ ' + info.error,
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        channels.push({
          chatId: info.chatId,
          title: info.title,
          username: info.username,
          inviteLink: info.inviteLink || (info.username ? 'https://t.me/' + String(info.username).replace(/^@/, '') : null),
          startMembers: info.memberCount,
        });
        await setState(userId, 'force_join_hidden_link', { channels: channels });
        await api.sendMessage({
          chat_id: chatId,
          text:
            '✅ «' +
            (info.title || info.username || info.chatId) +
            '» اضافه شد.\nلینک بعدی یا عدد هدف را بفرستید.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('force_join_hidden', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در ساخت کمپین مخفی: ' + String((e && e.message) || e).slice(0, 120),
          reply_markup: await roleKb(userId),
        });
      }
      return;
    }

    // ساخت کمپین: لینک‌های متعدد / لینک خصوصی+آیدی / عدد هدف
    if (
      owner &&
      (state?.kind === 'force_join_link' ||
        state?.kind === 'force_join_count' ||
        state?.kind === 'force_join_need_id') &&
      (text || message.forward_from_chat || (message.forward_origin && message.forward_origin.chat))
    ) {
      try {
        let channels = Array.isArray(state.channels) ? state.channels.slice() : [];
        // سازگاری با state قدیمی تک‌کاناله
        if (!channels.length && state.chatId) {
          channels.push({
            chatId: state.chatId,
            title: state.title,
            username: state.username,
            inviteLink: state.inviteLink,
            startMembers: state.startMembers || 0,
          });
        }

        const trimmed = String(text || '').trim();
        const pureNum = /^\d+$/.test(trimmed);

        // تکمیل لینک خصوصی: آیدی عددی یا فوروارد از کانال
        if (state.kind === 'force_join_need_id') {
          let resolvedId = null;
          if (/^-?\d{6,}$/.test(trimmed)) {
            resolvedId = Number(trimmed);
          }
          try {
            const fwdChat =
              (message.forward_from_chat && message.forward_from_chat.id) ||
              (message.forward_origin &&
                message.forward_origin.chat &&
                message.forward_origin.chat.id) ||
              null;
            if (fwdChat) resolvedId = Number(fwdChat);
          } catch (_e) {}
          if (!resolvedId || !Number.isFinite(resolvedId)) {
            await api.sendMessage({
              chat_id: chatId,
              text:
                'آیدی عددی کانال را بفرستید (مثل -1001234567890)\n' +
                'یا یک پیام از همان کانال را فوروارد کنید.\n\n' +
                'ربات باید از قبل ادمین کانال باشد.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          const info = await inspectChannelForForceJoin({
            chatId: resolvedId,
            username: null,
            inviteLink: state.pendingInviteLink || null,
          });
          if (!info.ok) {
            await api.sendMessage({
              chat_id: chatId,
              text: '❌ ' + (info.error || 'بررسی کانال ناموفق'),
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          if (
            channels.some(function (c) {
              return Number(c.chatId) === Number(info.chatId);
            })
          ) {
            await setState(userId, 'force_join_link', { channels: channels });
            await api.sendMessage({
              chat_id: chatId,
              text: 'این کانال قبلاً اضافه شده. لینک دیگر یا عدد هدف بفرستید.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          let invite = state.pendingInviteLink || info.inviteLink || null;
          if (!invite && info.username) {
            invite = 'https://t.me/' + String(info.username).replace(/^@/, '');
          }
          channels.push({
            chatId: info.chatId,
            title: info.title,
            username: info.username,
            inviteLink: invite,
            startMembers: info.memberCount,
            chatType: info.chatType || null,
            isGroup: !!info.isGroup,
          });
          await setState(userId, 'force_join_link', { channels: channels });
          let listTxt = '';
          for (let i = 0; i < channels.length; i++) {
            const c = channels[i];
            listTxt +=
              i +
              1 +
              ') «' +
              (c.title || c.username || c.chatId) +
              '» — ' +
              (c.startMembers || 0) +
              ' عضو\n';
          }
          await api.sendMessage({
            chat_id: chatId,
            text:
              '✅ کانال خصوصی تأیید شد (ربات ادمین است).\n\n' +
              listTxt +
              '\nلینک بعدی یا عدد هدف (مثلاً 100) را بفرستید.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }

        // عدد هدف وقتی حداقل یک کانال ثبت شده
        if (pureNum && channels.length) {
          const n = parseInt(trimmed, 10);
          if (!n || n < 1 || n > 100000) {
            await api.sendMessage({
              chat_id: chatId,
              text: 'یک عدد معتبر بین ۱ تا ۱۰۰۰۰۰ بفرستید.',
              reply_markup: sanitizeMarkup(backKeyboard()),
            });
            return;
          }
          const titles = channels
            .map(function (c) {
              return c.title || c.username || String(c.chatId);
            })
            .join('، ');
          const camp = {
            id: String(Date.now()),
            active: true,
            channels: channels,
            // فیلدهای سازگاری با نسخه قبلی
            chatId: channels[0].chatId,
            title: titles,
            username: channels[0].username || null,
            inviteLink: channels[0].inviteLink || null,
            startMembers: channels[0].startMembers || 0,
            targetCount: n,
            confirmedCount: 0,
            startedAt: new Date().toISOString(),
          };
          await clearState(userId);
          const existing = await getForceJoinCampaign();
          let body = '';
          if (existing && existing.active) {
            const pos = await enqueueForceJoinCampaign(camp);
            body =
              '⏳ کمپین به صف نوبتی اضافه شد (نوبت ' +
              pos +
              ').\n\n' +
              'تا وقتی کمپین فعلی به هدف برسد، این کمپین شروع نمی‌شود.\n' +
              'کانال/گروه‌ها (' +
              channels.length +
              '):\n';
            for (const c of channels) {
              body +=
                '• «' +
                (c.title || c.username || c.chatId) +
                '»' +
                (c.startMembers != null ? ' — ' + c.startMembers + ' عضو' : '') +
                '\n';
            }
            body += '\nهدف این نوبت: ' + n + ' تأیید';
          } else {
            await saveForceJoinCampaign(camp);
            body =
              '🔐 عضویت اجباری شروع شد.\n\n' +
              'کانال/گروه‌ها (' +
              channels.length +
              '):\n';
            for (const c of channels) {
              body +=
                '• «' +
                (c.title || c.username || c.chatId) +
                '»' +
                (c.startMembers != null ? ' — ' + c.startMembers + ' عضو' : '') +
                '\n';
            }
            body +=
              '\nهدف: ' +
              n +
              ' تأیید از طریق ربات\n' +
              'کاربر باید در همهٔ موارد بالا عضو باشد.\n\n' +
              'می‌توانید کمپین بعدی را هم بسازید تا بعد از اتمام این یکی، خودکار شروع شود.';
          }
          await api.sendMessage({
            chat_id: chatId,
            text: body,
            reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
          });
          return;
        }

        // فوروارد مستقیم از کانال (شناسایی بدون لینک)
        let fwdOnlyId = null;
        try {
          const fc =
            (message.forward_from_chat && message.forward_from_chat.id) ||
            (message.forward_origin &&
              message.forward_origin.chat &&
              message.forward_origin.chat.id) ||
            null;
          if (fc) fwdOnlyId = Number(fc);
        } catch (_e) {}

        // لینک کانال/گروه بعدی — یا فوروارد
        let parsed = null;
        if (fwdOnlyId && Number.isFinite(fwdOnlyId) && !trimmed) {
          parsed = { chatId: fwdOnlyId, username: null, inviteLink: null };
        } else {
          parsed = parseChannelLinkInput(trimmed);
        }
        if (!parsed || (pureNum && !channels.length && !fwdOnlyId)) {
          await api.sendMessage({
            chat_id: chatId,
            text:
              channels.length
                ? 'لینک کانال/گروه بعدی را بفرستید، یا عدد هدف (مثلاً 100).\nبرای کانال خصوصی می‌توانید یک پیام از کانال را فوروارد کنید.'
                : 'لینک نامعتبر است.\nمثال: https://t.me/name یا @name یا -100…\nیا یک پیام از کانال را فوروارد کنید.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        // اگر لینک خصوصی + فوروارد هم‌زمان بود
        if (parsed.inviteLink && !parsed.chatId && fwdOnlyId && Number.isFinite(fwdOnlyId)) {
          parsed = {
            chatId: fwdOnlyId,
            username: null,
            inviteLink: parsed.inviteLink,
          };
        }
        const info = await inspectChannelForForceJoin(parsed);
        if (!info.ok) {
          if (info.needChatId && info.inviteLink) {
            await setState(userId, 'force_join_need_id', {
              channels: channels,
              pendingInviteLink: info.inviteLink,
            });
          }
          await api.sendMessage({
            chat_id: chatId,
            text: '❌ ' + info.error,
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        // جلوگیری از تکراری
        if (
          channels.some(function (c) {
            return Number(c.chatId) === Number(info.chatId);
          })
        ) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'این کانال قبلاً اضافه شده. لینک دیگر یا عدد هدف بفرستید.',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        let invite = info.inviteLink || null;
        if (!invite && info.username) invite = 'https://t.me/' + String(info.username).replace(/^@/, '');
        channels.push({
          chatId: info.chatId,
          title: info.title,
          username: info.username,
          inviteLink: invite,
          startMembers: info.memberCount,
          chatType: info.chatType || null,
          isGroup: !!info.isGroup,
        });
        await setState(userId, 'force_join_link', { channels: channels });
        let listTxt = '';
        for (let i = 0; i < channels.length; i++) {
          const c = channels[i];
          listTxt +=
            i +
            1 +
            ') «' +
            (c.title || c.username) +
            '» — ' +
            (c.startMembers || 0) +
            ' عضو\n';
        }
        await api.sendMessage({
          chat_id: chatId,
          text:
            '✅ اضافه شد.\n\n' +
            listTxt +
            '\nلینک کانال/گروه بعدی را بفرستید،\nیا عدد هدف را بفرستید (مثلاً 100).',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('force_join multi', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا: ' + ((e && (e.message || e.description)) || e),
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      }
      return;
    }

    if (owner && text === '⏰ ساعت کاری') {
      try {
        const wh = await loadWorkHoursFromSettings();
        await setState(userId, 'set_work_hours');
        await api.sendMessage({
          chat_id: chatId,
          text:
            '⏰ ساعت کاری فعلی: ' +
            wh.start +
            ' تا ' +
            wh.end +
            '\n\n' +
            'ساعت شروع و پایان را به این شکل بفرستید:\n' +
            '12:00 00:00\n' +
            'یا\n' +
            '14:00-02:00\n\n' +
            'شیفت ادمین‌ها بر اساس همین بازه نمایش داده می‌شود.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } catch (e) {
        console.error('work hours btn', e);
        await api.sendMessage({ chat_id: chatId, text: 'خطا', reply_markup: await roleKb(userId) });
      }
      return;
    }

    if (owner && state?.kind === 'set_work_hours' && text) {
      try {
        const m = String(text).trim().match(/(\d{1,2}:\d{2})\s*[-–\s]+\s*(\d{1,2}:\d{2})/);
        if (!m) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'فرمت نامعتبر. مثال: 12:00 00:00',
            reply_markup: sanitizeMarkup(backKeyboard()),
          });
          return;
        }
        const a = m[1];
        const b = m[2];
        await saveWorkHours(a, b);
        await clearState(userId);
        await api.sendMessage({
          chat_id: chatId,
          text: '✅ ساعت کاری تنظیم شد: ' + a + ' تا ' + b + '\nلیست شیفت ادمین‌ها با این بازه هم‌خوان می‌شود.',
          reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
        });
      } catch (e) {
        console.error('set_work_hours', e);
        await api.sendMessage({ chat_id: chatId, text: 'خطا در ذخیره', reply_markup: await roleKb(userId) });
      }
      return;
    }

    if (owner && text === '🕐 حالت شیفت ۱۲/۲۴') {
      try {
        const cur = await getShiftDayModeSetting();
        await api.sendMessage({
          chat_id: chatId,
          text:
            '🕐 حالت شیفت فعلی: ' +
            (cur === '24' ? '۲۴ ساعته (تمام روز)' : '۱۲ ساعته (۱۲:۰۰ تا ۰۰:۰۰)') +
            '\n\nیکی را انتخاب کنید:',
          reply_markup: sanitizeMarkup({
            inline_keyboard: [
              [
                { text: '☀️ ۱۲ ساعته (۱۲–۰۰)', callback_data: 'shiftmode:12', style: cur === '12' ? 'success' : 'primary' },
                { text: '🌙 ۲۴ ساعته', callback_data: 'shiftmode:24', style: cur === '24' ? 'success' : 'primary' },
              ],
            ],
          }),
        });
      } catch (e) {
        console.error('shift mode btn', e);
        await api.sendMessage({ chat_id: chatId, text: 'خطا', reply_markup: await roleKb(userId) });
      }
      return;
    }

    if (owner && (text === '🛑 انواع غیرفعال‌سازی' || text === 'غیرفعال‌سازی ربات')) {
      try {
        const [fri, botOn, queue] = await Promise.all([
          isFridayMode(),
          isBotOn(),
          isQueueBusyMode(),
        ]);
        await api.sendMessage({
          chat_id: chatId,
          text:
            '🛑 انواع غیرفعال‌سازی ربات\n\n' +
            'دکمه‌های شیشه‌ای را بزنید؛ وضعیت همان لحظه عوض می‌شود.\n\n' +
            '• 🌙 جمعه: کاربر پیام نمی‌فرستد\n' +
            '• 📢 تب: کاربر برای کانال انتخابی پیام نمی‌فرستد\n' +
            '• 🔴 خاموش: کانال/ربات بسته\n' +
            '• ⏳ صف شلوغ: کاربر پیام نمی‌فرستد، ادمین تأیید می‌کند',
          reply_markup: sanitizeMarkup(
            disableModesInline({ friday: fri, botOn: botOn, queueBusy: queue })
          ),
        });
      } catch (e) {
        console.error('disable modes menu', e);
        await api.sendMessage({
          chat_id: chatId,
          text: 'خطا در باز کردن پنل',
          reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
        });
      }
      return;
    }

    if (owner && (text === '🧪 تست کانال‌ها' || text === 'تست کانال ها')) {
      await api.sendMessage({ chat_id: chatId, text: 'در حال تست کانال‌ها...' });
      const results = await testChannels();
      let t = '🧪 نتیجه تست\n\n';
      for (const r of results) {
        t += (r.ok ? '✅' : '❌') + ' ' + r.title + '\n' + r.detail + '\n\n';
      }
      await api.sendMessage({
        chat_id: chatId,
        text: t,
        reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
      });
      return;
    }

    // همگام‌سازی از گروه حذف شد


    // بازیابی بکاپ حذف شد

    
    
    if (owner && text === '🗑 پاک‌سازی pending کاربر') {

      await api.sendMessage({
        chat_id: chatId,
        text: 'این گزینه حذف شده است.',
        reply_markup: ownerKeyboard(userId),
      });
      return;
      await setState(userId, 'purge_user_wait_id');
      await api.sendMessage({
        chat_id: chatId,
        text: 'آیدی عددی کاربری که pendingهایش پاک شود را بفرستید:',
        reply_markup: sanitizeMarkup(backKeyboard()),
      });
      return;
    }

    if (owner && state?.kind === 'purge_user_wait_id' && text) {
      const tid = Number(String(text).replace(/\D/g, ''));
      if (!tid) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'آیدی عددی نامعتبر است.',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
        return;
      }
      const pending =
        (await db
          .select()
          .from(messages)
          .where(and(eq(messages.userId, tid), eq(messages.status, 'pending')))
          .all()) || [];
      pending.sort(function (a, b) {
        return a.id - b.id;
      });
      await clearState(userId);
      if (!pending.length) {
        await api.sendMessage({
          chat_id: chatId,
          text: 'ℹ️ این کاربر پیام pending ندارد.',
          reply_markup: settingsKeyboard(await isBotOn(), await isFridayMode(), userId),
        });
        return;
      }
      let preview = '';
      for (const row of pending.slice(0, 5)) {
        preview +=
          '#' +
          row.id +
          ' | ' +
          row.channelKey +
          '\n' +
          String(row.content || '').slice(0, 80) +
          '\n────────────\n';
      }
      if (pending.length > 5) preview += '… و ' + (pending.length - 5) + ' مورد دیگر\n';
      await api.sendMessage({
        chat_id: chatId,
        text:
          '🗑 پاک‌سازی pending کاربر\n\n' +
          'کاربر: ' +
          tid +
          '\nتعداد pending: ' +
          pending.length +
          '\n\nنمونه:\n' +
          preview +
          '\nهر بار ۱۵ پیام (از قدیمی‌ترین) رد/پاک می‌شود.',
        reply_markup: purgeUserConfirmInline(tid, pending.length),
      });
      return;
    }

    if (owner && text === '📤 انتشار مستقیم صف') {

      await api.sendMessage({
        chat_id: chatId,
        text: 'این گزینه حذف شده است.',
        reply_markup: ownerKeyboard(userId),
      });
      return;
      await api.sendMessage({
        chat_id: chatId,
        text:
          '📤 انتشار مستقیم صف\n\n' +
          'قدیمی‌ترین پیام‌های در انتظار بدون بررسی ادمین، مستقیم در کانال منتشر می‌شوند.\n' +
          'کانال را انتخاب کنید:',
        reply_markup: sanitizeMarkup(flushChannelPickInline()),
      });
      return;
    }

    
    if (owner && text === '🗑 پاک‌سازی ۱۰هزار پیام اول') {
      await api.sendMessage({
        chat_id: chatId,
        text:
          '⚠️ هشدار\n\n' +
          'با تأیید، حداکثر ۱۰٬۰۰۰ رکورد قدیمی جدول messages (از کوچک‌ترین id) برای همیشه حذف می‌شوند.\n' +
          'این کار برگشت‌ناپذیر است و فقط روی جدول پیام‌ها اثر دارد.\n\n' +
          'برای ادامه دکمه تأیید را بزنید:',
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '✅ تأیید حذف ۱۰هزار پیام',
                callback_data: 'purge_msg:confirm',
                style: 'danger',
              },
            ],
            [{ text: '❌ انصراف', callback_data: 'purge_msg:cancel', style: 'primary' }],
          ],
        },
      });
      return;
    }


    if (owner && text === '🧹 پاک‌سازی صف') {

      await api.sendMessage({
        chat_id: chatId,
        text: 'این گزینه حذف شده است.',
        reply_markup: ownerKeyboard(userId),
      });
      return;
      await setState(userId, 'clear_q');
      await api.sendMessage({
        chat_id: chatId,
        text: 'برای تأیید پاک‌سازی صف، دکمه زیر را بزنید یا بنویسید: بله',
        reply_markup: {
          keyboard: [[{ text: 'بله پاک کن' }], [{ text: '◀️ بازگشت', style: 'danger' }]],
          resize_keyboard: true,
        },
      });
      return;
    }

    if (owner && state?.kind === 'clear_q' && (text === 'بله' || text === 'بله پاک کن')) {
      const pend =
        (await db.select().from(messages).where(eq(messages.status, 'pending')).all()) ||
        [];
      for (const row of pend) {
        await db
          .update(messages)
          .set({ status: 'rejected', rejectReason: 'پاک‌سازی صف' })
          .where(eq(messages.id, row.id))
          .run();
        // بدون اطلاع به کاربر
      }
      await clearState(userId);
      await api.sendMessage({
        chat_id: chatId,
        text: '🧹 ' + pend.length + ' پیام پاک شد',
        reply_markup: ownerKeyboard(),
      });
      return;
    }


    // مالک → پیام مستقیم به کاربر
    if (owner && state?.kind === 'owner_dm_target' && text) {
      const tid = await resolveUserId(text);
      if (!tid) {
        await api.sendMessage({ chat_id: chatId, text: '❌ کاربر پیدا نشد. آیدی عددی یا @username بفرستید.', reply_markup: sanitizeMarkup(backKeyboard()) });
        return;
      }
      const tu = await getUser(tid);
      if (!tu) {
        await api.sendMessage({
          chat_id: chatId,
          text: '⚠️ این کاربر هنوز ربات را استارت نکرده. باز هم می‌توانید پیام بفرستید (ممکن است به او نرسد).\nآیدی: ' + tid + '\n\nحالا متن/عکس/ویس/ویدیو را بفرستید:',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      } else {
        await api.sendMessage({
          chat_id: chatId,
          text: '✅ مقصد: ' + displayName(tu, tid) + ' (' + tid + ')\nحالا متن، عکس، ویس، ویدیو یا فایل را بفرستید:',
          reply_markup: sanitizeMarkup(backKeyboard()),
        });
      }
      await setState(userId, 'owner_dm_content', { targetId: tid });
      return;
    }

    if (owner && state?.kind === 'owner_dm_content' && (text || message.photo || message.video || message.voice || message.audio || message.document || message.video_note || message.sticker)) {
      if (text === '◀️ بازگشت') {
        await clearState(userId);
        await api.sendMessage({ chat_id: chatId, text: 'برگشتی به منوی اصلی 🪼', reply_markup: ownerKeyboard() });
        return;
      }
      const tid = Number(state.targetId);
      try {
        await api.sendMessage({ chat_id: tid, text: '📩 پیام از مدیریت:' });
        await copyOrSendContent(api, tid, message);
        await clearState(userId);
        await api.sendMessage({ chat_id: chatId, text: '✅ ارسال شد به ' + tid, reply_markup: ownerKeyboard() });
      } catch (e) {
        console.error('owner_dm', e);
        await api.sendMessage({
          chat_id: chatId,
          text: '❌ ارسال ناموفق: ' + (e.message || e) + '\nکاربر باید ربات را استارت کرده باشد.',
          reply_markup: ownerKeyboard(),
        });
        await clearState(userId);
      }
      return;
    }

    
    // —— state پیام ناشناس ——
    if (state?.kind === 'anon_target' && text && text !== '◀️ بازگشت') {
      const menuSkip = {
        '✉️ ارسال پیام جدید': 1,
        '📥 پیام‌های دریافتی': 1,
        '💬 گفت‌وگوهای من': 1,
        '🚫 افراد مسدودشده': 1,
        '⚙️ تنظیمات دریافت پیام': 1,
        '🕶 پیام ناشناس': 1,
        '🕶 ناشناس به مشترکین آرال': 1,
        '📝 ارسال پیام': 1,
      };
      if (menuSkip[text]) {
        /* fall through to menu handlers only if ordered before - clear and ignore here */
      } else {
        const resolved = await resolveAnonTarget(text);
        if (!resolved.ok) {
          await api.sendMessage({ chat_id: chatId, text: resolved.text, reply_markup: anonMainKeyboard() });
          return;
        }
        if (Number(resolved.userId) === Number(userId)) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'نمی‌تونی به خودت پیام ناشناس بفرستی.',
            reply_markup: anonMainKeyboard(),
          });
          return;
        }
        if (await isAnonBlockedEither(userId, resolved.userId)) {
          await api.sendMessage({
            chat_id: chatId,
            text: 'امکان ارسال پیام به این کاربر وجود ندارد.',
            reply_markup: anonMainKeyboard(),
          });
          return;
        }
        await setState(userId, 'anon_compose', { toId: resolved.userId });
        await api.sendMessage({
          chat_id: chatId,
          text: 'گیرنده تأیید شد ✅\nحالا متن پیام ناشناس‌ت رو بنویس (فقط متن):',
          reply_markup: anonMainKeyboard(),
        });
        return;
      }
    }

    if (state?.kind === 'anon_compose' && text && text !== '◀️ بازگشت') {
      const toId = Number(state.toId);
      const body = String(text).trim();
      if (!body || body.length < 1) {
        await api.sendMessage({ chat_id: chatId, text: 'متن خالی نمی‌تونی بفرستی.' });
        return;
      }
      await setState(userId, 'anon_confirm', { toId: toId, body: body.slice(0, 3500) });
      await api.sendMessage({
        chat_id: chatId,
        text: 'پیش‌نمایش پیام ناشناس:\n\n' + body.slice(0, 1500) + '\n\nارسال بشه؟',
        reply_markup: anonConfirmInline(),
      });
      return;
    }

    if (state?.kind === 'anon_reply' && text && text !== '◀️ بازگشت') {
      const convId = Number(state.convId);
      const replyTo = state.replyToMsgId ? Number(state.replyToMsgId) : null;
      const conv = await getConversation(convId);
      if (!conv || !isParticipant(conv, userId)) {
        await clearState(userId);
        await api.sendMessage({
          chat_id: chatId,
          text: 'گفت‌وگو نامعتبر است.',
          reply_markup: anonMainKeyboard(),
        });
        return;
      }
      const peer = peerIdOfConv(conv, userId);
      const res = await sendAnonymousMessage(userId, peer, text, {
        conversationId: convId,
        replyToInternalId: replyTo,
      });
      await clearState(userId);
      if (!res.ok) {
        await api.sendMessage({
          chat_id: chatId,
          text: res.text || 'ارسال نشد.',
          reply_markup: anonMainKeyboard(),
        });
        return;
      }
      await api.sendMessage({
        chat_id: chatId,
        text:
          '✅ پاسخت ارسال شد.\n' +
          (res.delivered ? 'طرف مقابل مطلع شد.' : 'ثبت شد؛ اعلان ممکن است با تأخیر برسد.') +
          '\nباقی‌مانده نوبت: ' +
          (res.remainingInTurn != null ? res.remainingInTurn : '—') +
          ' پیام',
        reply_markup: anonMainKeyboard(),
      });
      return;
    }


    
    // پاسخ فیدبک با Reply مستقیم روی پیام (بدون دکمه)
    if (
      owner &&
      message.reply_to_message &&
      !state?.kind
    ) {
      try {
        const rtm = message.reply_to_message;
        const rmid = Number(rtm.message_id || rtm.messageId);
        if (rmid) {
          const rawMap = await settingGet('fb_map:' + chatId + ':' + rmid, '');
          if (rawMap) {
            let map = null;
            try {
              map = JSON.parse(String(rawMap));
            } catch (_e) {}
            const fid = map && Number(map.feedbackId);
            const targetUid = map && Number(map.userId);
            if (fid && targetUid) {
              const replyNote = text || message.caption || '(مدیا)';
              try {
                await db
                  .update(feedback)
                  .set({ status: 'replied', ownerReply: String(replyNote).slice(0, 500) })
                  .where(eq(feedback.id, fid))
                  .run();
              } catch (_e) {}
              try {
                await api.sendMessage({
                  chat_id: targetUid,
                  text: '💬 پاسخ مدیریت:',
                });
                await copyOrSendContent(api, targetUid, message);
                await api.sendMessage({
                  chat_id: targetUid,
                  text: 'با تشکر — مجموعه آرال',
                });
              } catch (eSend) {
                console.error('fb reply-to send', eSend);
                try {
                  await api.sendMessage({
                    chat_id: targetUid,
                    text: '💬 پاسخ مدیریت:\n\n' + String(replyNote).slice(0, 3000) + '\n\nبا تشکر — مجموعه آرال',
                  });
                } catch (_e2) {}
              }
              await api.sendMessage({
                chat_id: chatId,
                text: '✅ پاسخ برای کاربر ' + targetUid + ' ارسال شد (فیدبک #' + fid + ')',
              });
              return;
            }
          }
        }
      } catch (eFbR) {
        console.error('fb reply-to', eFbR);
      }
    }


    if (owner && state?.kind === 'fb_reply' && (text || message.photo || message.video || message.voice || message.audio || message.document || message.video_note || message.sticker)) {
      const rows = await db
        .select()
        .from(feedback)
        .where(eq(feedback.id, state.feedbackId))
        .all();
      const row = rows?.[0];
      if (row) {
        const replyNote = text || message.caption || '(مدیا)';
        try {
          await db
            .update(feedback)
            .set({ status: 'replied', ownerReply: String(replyNote).slice(0, 500) })
            .where(eq(feedback.id, state.feedbackId))
            .run();
        } catch (_e) {}
        try {
          await api.sendMessage({
            chat_id: row.userId,
            text: '💬 پاسخ مدیریت:',
          });
          await copyOrSendContent(api, row.userId, message);
          await api.sendMessage({
            chat_id: row.userId,
            text: 'با تشکر — مجموعه آرال',
          });
        } catch (e) {
          console.error('fb_reply send', e);
          try {
            await api.sendMessage({
              chat_id: row.userId,
              text: '💬 پاسخ مدیریت:\n\n' + (text || '') + '\n\nبا تشکر — مجموعه آرال',
            });
          } catch (_e2) {}
        }
        // آرشیو در کانال لاگ پاسخ‌ها
        try {
          const uidFb = Number(row.userId || row.user_id) || 0;
          let uname = '';
          try {
            const u = await getUser(uidFb);
            if (u) {
              uname =
                (u.firstName || u.first_name || '') +
                (u.username ? ' @' + u.username : '');
            }
          } catch (_e) {}
          const userBody = String(row.content || '').slice(0, 3000);
          const ownerBody = String(replyNote || '').slice(0, 3000);
          const logText =
            '📬 پاسخ به پیام کاربر\n' +
            '━━━━━━━━━━━━\n' +
            '🆔 فیدبک: #' +
            (state.feedbackId || row.id) +
            '\n👤 کاربر: ' +
            (uname || uidFb) +
            ' | ' +
            uidFb +
            '\n\n📝 پیام کاربر:\n' +
            userBody +
            '\n\n💬 پاسخ مالک:\n' +
            ownerBody;
          await api.sendMessage({
            chat_id: -1004496298706,
            text: logText.slice(0, 4000),
            disable_web_page_preview: true,
          });
        } catch (eLog) {
          console.error('fb_reply channel log', eLog);
          try {
            await api.sendMessage({
              chat_id: -1004496298706,
              text:
                '📬 پاسخ فیدبک #' +
                (state.feedbackId || '') +
                '\nکاربر: ' +
                (row.userId || '') +
                '\n\nپیام:\n' +
                String(row.content || '').slice(0, 1500) +
                '\n\nپاسخ:\n' +
                String(replyNote || '').slice(0, 1500),
            });
          } catch (_e3) {}
        }
      }
      await clearState(userId);
      await api.sendMessage({
        chat_id: chatId,
        text: '✅ پاسخ ارسال شد',
        reply_markup: ownerKeyboard(),
      });
      return;
    }

    if (text) {
      await api.sendMessage({
        chat_id: chatId,
        text: 'از منو انتخاب کنید یا /start',
        reply_markup: await roleKb(userId),
      });
    }
  } catch (e) {
    console.error('fatal', e);
    try {
      if (message?.chat?.id) {
        await api.sendMessage({
          chat_id: message.chat.id,
          text: '⚠️ خطا: ' + (e && e.message ? e.message : 'unknown') + '\n/start',
        });
      }
    } catch (_) {}
  } finally {
    if (idemKeyFinal) {
      try {
        await settingSet(idemKeyFinal, '1');
      } catch (_e) {}
    }
    try {
      // کاربران عادی منتظر نمانند؛ برای حذف کانال / بن هم صف اطلاعیه را block نکن
      const uid = message && message.from && message.from.id;
      let stKind = '';
      try {
        const st = await getState(uid);
        stKind = st && st.kind ? String(st.kind) : '';
      } catch (_e) {}
      if (
        stKind === 'admin_del_ch' ||
        stKind === 'del_ch_msg' ||
        stKind === 'ban_user'
      ) {
        // skip
      } else {
        const staff =
          uid &&
          (isOwner(uid) ||
            (await getUser(uid)
              .then(function (u) {
                return u && (u.role === 'admin' || u.role === 'subleader' || u.role === 'owner');
              })
              .catch(function () {
                return false;
              })));
        // همه کاربران/ادمین‌ها: صف اطلاعیه را کمی جلو ببر
        drainAnnouncePiggyback(staff ? 45 : 30).catch(function () {});
      }
    } catch (_d) {}
  }
}
