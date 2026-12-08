import { sqliteTable, integer, text, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const users = sqliteTable("users", {
  userId: integer("user_id").primaryKey(),
  username: text("username"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  role: text("role").notNull().default("user"),
  blocked: integer("blocked").notNull().default(0),
  started: integer("started").notNull().default(1),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
  lastSeen: integer("last_seen", { mode: "timestamp" }).default(sql`(unixepoch())`),
}, (t) => ({ roleUserIdIdx: index("idx_users_role_user_id").on(t.role, t.userId) }));

export const channelAdmins = sqliteTable("channel_admins", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  channelKey: text("channel_key").notNull(),
}, (t) => ({
  channelUserIdIdx: index("idx_channel_admins_channel_user_id").on(t.channelKey, t.id, t.userId),
  userChannelIdx: index("idx_channel_admins_user_channel").on(t.userId, t.channelKey),
}));

export const channels = sqliteTable("channels", {
  key: text("key").primaryKey(),
  title: text("title").notNull(),
  link: text("link"),
  enabled: integer("enabled").notNull().default(1),
  workStart: text("work_start").default("00:00"),
  workEnd: text("work_end").default("23:59"),
});

export const shifts = sqliteTable("shifts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  channelKey: text("channel_key").notNull(),
  adminId: integer("admin_id").notNull(),
  shiftDate: text("shift_date").notNull(),
  startHm: text("start_hm").notNull(),
  endHm: text("end_hm").notNull(),
  status: text("status").notNull().default("active"),
}, (t) => ({
  adminChannelStatusIdx: index("idx_shifts_admin_channel_status").on(t.adminId, t.channelKey, t.status),
  adminStatusIdIdx: index("idx_shifts_admin_status_id").on(t.adminId, t.status, t.id),
  channelIdIdx: index("idx_shifts_channel_id").on(t.channelKey, t.id),
  channelStatusIdIdx: index("idx_shifts_channel_status_id").on(t.channelKey, t.status, t.id),
  channelDateStatusIdIdx: index("idx_shifts_channel_date_status_id").on(t.channelKey, t.shiftDate, t.status, t.id),
  adminDateStatusIdIdx: index("idx_shifts_admin_date_status_id").on(t.adminId, t.shiftDate, t.status, t.id),
}));

export const messages = sqliteTable("messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  content: text("content").notNull(),
  channelKey: text("channel_key").notNull(),
  status: text("status").notNull().default("pending"),
  rejectReason: text("reject_reason"),
  reviewedBy: integer("reviewed_by"),
  submittedAt: integer("submitted_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
  reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
}, (t) => ({
  reviewerChannelIdIdx: index("idx_messages_reviewer_channel_id").on(t.reviewedBy, t.channelKey, t.id),
  userIdIdIdx: index("idx_messages_user_id_id").on(t.userId, t.id),
  channelStatusIdIdx: index("idx_messages_channel_status_id").on(t.channelKey, t.status, t.id),
  channelIdIdx: index("idx_messages_channel_id").on(t.channelKey, t.id),
  statusIdIdx: index("idx_messages_status_id").on(t.status, t.id),
  submittedAtIdIdx: index("idx_messages_submitted_at_id").on(t.submittedAt, t.id),
  reviewedAtIdIdx: index("idx_messages_reviewed_at_id").on(t.reviewedAt, t.id),
}));

export const feedback = sqliteTable("feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  content: text("content").notNull(),
  status: text("status").notNull().default("open"),
  ownerReply: text("owner_reply"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
}, (t) => ({ statusIdIdx: index("idx_feedback_status_id").on(t.status, t.id) }));

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value"),
});

export const subLeaders = sqliteTable("sub_leaders", {
  userId: integer("user_id").primaryKey(),
  channelKey: text("channel_key").notNull(),
  status: text("status").notNull().default("active"),
  createdBy: integer("created_by"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
}, (t) => ({ statusChannelUserIdx: index("idx_sub_leaders_status_channel_user").on(t.status, t.channelKey, t.userId) }));

export const anonymousSettings = sqliteTable("anonymous_settings", {
  userId: integer("user_id").primaryKey(),
  receiveEnabled: integer("receive_enabled").notNull().default(1),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});

export const anonymousConversations = sqliteTable("anonymous_conversations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userAId: integer("user_a_id").notNull(),
  userBId: integer("user_b_id").notNull(),
  status: text("status").notNull().default("active"),
  currentSenderId: integer("current_sender_id"),
  messagesInTurn: integer("messages_in_turn").notNull().default(0),
  turnNumber: integer("turn_number").notNull().default(1),
  deletedByA: integer("deleted_by_a").notNull().default(0),
  deletedByB: integer("deleted_by_b").notNull().default(0),
  lastMessageAt: integer("last_message_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});

export const anonymousMessages = sqliteTable("anonymous_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  conversationId: integer("conversation_id").notNull(),
  senderId: integer("sender_id").notNull(),
  receiverId: integer("receiver_id").notNull(),
  messageText: text("message_text").notNull(),
  messageType: text("message_type").notNull().default("text"),
  channelMessageId: integer("channel_message_id"),
  replyToInternalId: integer("reply_to_internal_id"),
  status: text("status").notNull().default("sent"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
  readAt: integer("read_at", { mode: "timestamp" }),
});

export const anonymousBlocks = sqliteTable("anonymous_blocks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  blockerId: integer("blocker_id").notNull(),
  blockedId: integer("blocked_id").notNull(),
  status: text("status").notNull().default("active"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});

export const botAnnouncements = sqliteTable("bot_announcements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  entitiesJson: text("entities_json"),
  status: text("status").notNull().default("draft"),
  eligibleCount: integer("eligible_count").notNull().default(0),
  deliveredCount: integer("delivered_count").notNull().default(0),
  failCount: integer("fail_count").notNull().default(0),
  createdBy: integer("created_by"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
  activatedAt: integer("activated_at", { mode: "timestamp" }),
  cancelledAt: integer("cancelled_at", { mode: "timestamp" }),
});

export const botAnnouncementReceipts = sqliteTable("bot_announcement_receipts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  announcementId: integer("announcement_id").notNull(),
  userId: integer("user_id").notNull(),
  status: text("status").notNull().default("delivered"),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});
