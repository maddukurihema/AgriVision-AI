import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface AttentionRegion {
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  radius: number; // percentage 5-40
  intensity: number; // 0.1-1.0
  label: string;
}

export interface RagSourceRef {
  id: string;
  title: string;
  category: string;
  publisher: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  fullName: text('full_name').notNull(),
  farmLocation: text('farm_location').default('Guntur, Andhra Pradesh'),
  primaryCrops: text('primary_crops').default('Tomato, Rice, Chilli'),
  passwordHash: text('password_hash'),
  authProvider: text('auth_provider').notNull().default('google'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const crops = pgTable('crops', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  cropName: text('crop_name').notNull(),
  variety: text('variety').default('Standard'),
  sowingDate: text('sowing_date').notNull(),
  farmLocation: text('farm_location').notNull(),
  growthStage: text('growth_stage').notNull().default('Vegetative'),
  healthStatus: text('health_status').notNull().default('Healthy'),
  acreage: doublePrecision('acreage').default(1.0),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const detections = pgTable('detections', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  cropId: integer('crop_id').references(() => crops.id, { onDelete: 'set null' }),
  cropType: text('crop_type').notNull(),
  imageName: text('image_name').notNull(),
  imageDataUrl: text('image_data_url').notNull(),
  predictedDisease: text('predicted_disease').notNull(),
  status: text('status').notNull(), // Healthy | Infected | Uncertain
  confidence: doublePrecision('confidence').notNull(),
  uncertaintyWarning: boolean('uncertainty_warning').notNull().default(false),
  severity: text('severity').notNull().default('None'),
  description: text('description').notNull(),
  symptoms: jsonb('symptoms').$type<string[]>().notNull().default([]),
  nextSteps: jsonb('next_steps').$type<string[]>().notNull().default([]),
  attentionRegions: jsonb('attention_regions').$type<AttentionRegion[]>().notNull().default([]),
  modelUsed: text('model_used').notNull().default('gemini-4-hydrogen'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  sessionId: text('session_id').notNull().default('default'),
  role: text('role').notNull(), // user | assistant
  language: text('language').notNull().default('en'),
  content: text('content').notNull(),
  sources: jsonb('sources').$type<RagSourceRef[]>().notNull().default([]),
  guidanceTier: text('guidance_tier').notNull().default('educational'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const passwordResets = pgTable('password_resets', {
  id: serial('id').primaryKey(),
  email: text('email').notNull(),
  resetCodeHash: text('reset_code_hash').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  used: boolean('used').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  crops: many(crops),
  detections: many(detections),
  chatMessages: many(chatMessages),
}));

export const cropsRelations = relations(crops, ({ one, many }) => ({
  owner: one(users, {
    fields: [crops.userId],
    references: [users.id],
  }),
  detections: many(detections),
}));

export const detectionsRelations = relations(detections, ({ one }) => ({
  owner: one(users, {
    fields: [detections.userId],
    references: [users.id],
  }),
  crop: one(crops, {
    fields: [detections.cropId],
    references: [crops.id],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  owner: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));
