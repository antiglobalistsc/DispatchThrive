import { sql, relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  boolean,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  password: varchar("password").notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  businessName: varchar("business_name", { length: 255 }),
  role: varchar("role", { length: 20 }).default("user"), // admin, user
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  contactCredits: integer("contact_credits").default(0),
  // Trial and subscription management
  operationsTrialEnds: timestamp("operations_trial_ends"),
  crmTrialEnds: timestamp("crm_trial_ends"),
  operationsAccess: varchar("operations_access", { length: 20 }).default("trial"), // trial, active, expired
  crmAccess: varchar("crm_access", { length: 20 }).default("trial"), // trial, active, expired
  accountStatus: varchar("account_status", { length: 20 }).default("active"), // active, suspended
  // Admin-granted privileges
  adminGrantedOperations: boolean("admin_granted_operations").default(false),
  adminGrantedCrm: boolean("admin_granted_crm").default(false),
  adminGrantedCredits: integer("admin_granted_credits").default(0),
  adminGrantedFullAccess: boolean("admin_granted_full_access").default(false), // Bypass all credit requirements
  grantedBy: varchar("granted_by").references(() => users.id), // Admin who granted privileges
  grantedAt: timestamp("granted_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User subscriptions table
export const userSubscriptions = pgTable("user_subscriptions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  subscriptionType: varchar("subscription_type", { length: 20 }).notNull(), // dispatch, crm, both
  status: varchar("status", { length: 20 }).default("active"), // active, cancelled, expired
  monthlyPrice: decimal("monthly_price", { precision: 10, scale: 2 }).notNull(),
  billingCycle: varchar("billing_cycle", { length: 20 }).default("monthly"), // monthly, yearly
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  // Admin-granted free subscription
  isAdminGranted: boolean("is_admin_granted").default(false),
  grantedBy: varchar("granted_by").references(() => users.id), // Admin who granted this
  grantedAt: timestamp("granted_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Contact purchases table
export const contactPurchases = pgTable("contact_purchases", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  purchaseType: varchar("purchase_type", { length: 50 }).notNull(), // basic, phone, email, state_specific, phone_email, phone_state, email_state, premium
  quantity: integer("quantity").notNull(), // Number of contacts purchased
  volumeTier: varchar("volume_tier", { length: 20 }).notNull(), // 100, 1000, 2500, 5000, 10000
  unitPrice: decimal("unit_price", { precision: 5, scale: 3 }).notNull(), // Price per contact (supports cents)
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(), // Total purchase amount
  filters: jsonb("filters"), // Store the search filters used
  contactIds: text("contact_ids").array(), // Array of purchased contact IDs
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  status: varchar("status", { length: 20 }).default("completed"), // pending, completed, failed
  createdAt: timestamp("created_at").defaultNow(),
});

// Owner operator contacts table (for CRM purchases)
export const ownerOperatorContacts = pgTable("owner_operator_contacts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  dotNumber: varchar("dot_number", { length: 20 }).notNull().unique(),
  legalName: varchar("legal_name", { length: 255 }),
  dbaName: varchar("dba_name", { length: 255 }),
  phyStreet: varchar("phy_street", { length: 255 }),
  phyCity: varchar("phy_city", { length: 100 }),
  phyState: varchar("phy_state", { length: 2 }),
  phyZip: varchar("phy_zip", { length: 10 }),
  mailingStreet: varchar("mailing_street", { length: 255 }),
  mailingCity: varchar("mailing_city", { length: 100 }),
  mailingState: varchar("mailing_state", { length: 2 }),
  mailingZip: varchar("mailing_zip", { length: 10 }),
  telephone: varchar("telephone", { length: 20 }),
  fax: varchar("fax", { length: 20 }),
  emailAddress: varchar("email_address", { length: 255 }),
  driverTotal: integer("driver_total"),
  isAvailable: boolean("is_available").default(true),
  purchasedBy: varchar("purchased_by").references(() => users.id),
  purchasedAt: timestamp("purchased_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Clients (Owner-Operators) table
export const clients = pgTable("clients", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  dotNumber: varchar("dot_number", { length: 20 }).notNull().unique(),
  companyName: varchar("company_name", { length: 255 }).notNull(),
  contactName: varchar("contact_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).default("6.00"),
  status: varchar("status", { length: 20 }).default("active"), // active, inactive, suspended
  portalToken: varchar("portal_token", { length: 64 }).unique(),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Loads table
export const loads = pgTable("loads", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  loadNumber: varchar("load_number", { length: 50 }).notNull().unique(),
  clientId: uuid("client_id").references(() => clients.id).notNull(),
  pickupLocation: varchar("pickup_location", { length: 255 }).notNull(),
  deliveryLocation: varchar("delivery_location", { length: 255 }).notNull(),
  pickupDate: timestamp("pickup_date"),
  deliveryDate: timestamp("delivery_date"),
  loadAmount: decimal("load_amount", { precision: 10, scale: 2 }).notNull(),
  commissionAmount: decimal("commission_amount", { precision: 10, scale: 2 }),
  status: varchar("status", { length: 20 }).default("posted"), // posted, assigned, in_transit, delivered, cancelled
  notes: text("notes"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Documents table
export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: uuid("client_id").references(() => clients.id),
  loadId: uuid("load_id").references(() => loads.id),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  originalName: varchar("original_name", { length: 255 }).notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  category: varchar("category", { length: 50 }).notNull(), // bol, insurance, permit, contract, invoice
  filePath: varchar("file_path", { length: 500 }).notNull(),
  expirationDate: timestamp("expiration_date"),
  uploadedBy: varchar("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Messages table
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  fromUserId: varchar("from_user_id").references(() => users.id),
  toClientId: uuid("to_client_id").references(() => clients.id),
  subject: varchar("subject", { length: 255 }),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Revenue tracking table
export const revenue = pgTable("revenue", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  loadId: uuid("load_id").references(() => loads.id).notNull(),
  clientId: uuid("client_id").references(() => clients.id).notNull(),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  commissionAmount: decimal("commission_amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const clientsRelations = relations(clients, ({ many, one }) => ({
  loads: many(loads),
  documents: many(documents),
  messages: many(messages),
  revenue: many(revenue),
  createdByUser: one(users, {
    fields: [clients.createdBy],
    references: [users.id],
  }),
}));

export const loadsRelations = relations(loads, ({ one, many }) => ({
  client: one(clients, {
    fields: [loads.clientId],
    references: [clients.id],
  }),
  documents: many(documents),
  revenue: many(revenue),
  createdByUser: one(users, {
    fields: [loads.createdBy],
    references: [users.id],
  }),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  client: one(clients, {
    fields: [documents.clientId],
    references: [clients.id],
  }),
  load: one(loads, {
    fields: [documents.loadId],
    references: [loads.id],
  }),
  uploadedByUser: one(users, {
    fields: [documents.uploadedBy],
    references: [users.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  fromUser: one(users, {
    fields: [messages.fromUserId],
    references: [users.id],
  }),
  toClient: one(clients, {
    fields: [messages.toClientId],
    references: [clients.id],
  }),
}));

export const revenueRelations = relations(revenue, ({ one }) => ({
  load: one(loads, {
    fields: [revenue.loadId],
    references: [loads.id],
  }),
  client: one(clients, {
    fields: [revenue.clientId],
    references: [clients.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  createdClients: many(clients),
  createdLoads: many(loads),
  uploadedDocuments: many(documents),
  sentMessages: many(messages),
  subscriptions: many(userSubscriptions),
  contactPurchases: many(contactPurchases),
  purchasedContacts: many(ownerOperatorContacts),
}));

export const userSubscriptionsRelations = relations(userSubscriptions, ({ one }) => ({
  user: one(users, {
    fields: [userSubscriptions.userId],
    references: [users.id],
  }),
}));

export const contactPurchasesRelations = relations(contactPurchases, ({ one }) => ({
  user: one(users, {
    fields: [contactPurchases.userId],
    references: [users.id],
  }),
}));

export const ownerOperatorContactsRelations = relations(ownerOperatorContacts, ({ one }) => ({
  purchasedByUser: one(users, {
    fields: [ownerOperatorContacts.purchasedBy],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  portalToken: true,
});

export const insertLoadSchema = createInsertSchema(loads).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  loadNumber: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
  isRead: true,
});

// Insert schemas for new tables
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserSubscriptionSchema = createInsertSchema(userSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertContactPurchaseSchema = createInsertSchema(contactPurchases).omit({
  id: true,
  createdAt: true,
});

export const insertOwnerOperatorContactSchema = createInsertSchema(ownerOperatorContacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type InsertUserSubscription = z.infer<typeof insertUserSubscriptionSchema>;
export type ContactPurchase = typeof contactPurchases.$inferSelect;
export type InsertContactPurchase = z.infer<typeof insertContactPurchaseSchema>;
export type OwnerOperatorContact = typeof ownerOperatorContacts.$inferSelect;
export type InsertOwnerOperatorContact = z.infer<typeof insertOwnerOperatorContactSchema>;

// CRM Owner Operators table
export const ownerOperators = pgTable("owner_operators", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: varchar("company_name").notNull(),
  contactName: varchar("contact_name"),
  email: varchar("email"),
  phone: varchar("phone"),
  address: varchar("address"),
  city: varchar("city"),
  state: varchar("state"),
  zipCode: varchar("zip_code"),
  dotNumber: varchar("dot_number"),
  mcNumber: varchar("mc_number"),
  authority: varchar("authority"),
  equipmentType: varchar("equipment_type"),
  status: varchar("status").notNull().default("prospect"), // prospect, contacted, qualified, converted, rejected
  leadSource: varchar("lead_source"),
  estimatedValue: varchar("estimated_value"),
  priority: varchar("priority").default("medium"), // low, medium, high
  assignedTo: varchar("assigned_to"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// CRM Carriers table
export const carriers = pgTable("carriers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: varchar("company_name").notNull(),
  contactName: varchar("contact_name"),
  email: varchar("email"),
  phone: varchar("phone"),
  address: varchar("address"),
  city: varchar("city"),
  state: varchar("state"),
  zipCode: varchar("zip_code"),
  dotNumber: varchar("dot_number"),
  mcNumber: varchar("mc_number"),
  authority: varchar("authority"),
  fleetSize: varchar("fleet_size"),
  equipmentTypes: text("equipment_types").array(),
  serviceAreas: text("service_areas").array(),
  status: varchar("status").notNull().default("prospect"), // prospect, contacted, qualified, active, inactive
  leadSource: varchar("lead_source"),
  estimatedVolume: varchar("estimated_volume"),
  priority: varchar("priority").default("medium"), // low, medium, high
  assignedTo: varchar("assigned_to"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Notes tables for tracking interactions
export const ownerOperatorNotes = pgTable("owner_operator_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerOperatorId: varchar("owner_operator_id").notNull().references(() => ownerOperators.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title"),
  content: varchar("content").notNull(),
  noteType: varchar("note_type").default("general"), // call, email, meeting, general, follow_up
  nextFollowUp: timestamp("next_follow_up"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const carrierNotes = pgTable("carrier_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  carrierId: varchar("carrier_id").notNull().references(() => carriers.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title"),
  content: varchar("content").notNull(),
  noteType: varchar("note_type").default("general"), // call, email, meeting, general, follow_up
  nextFollowUp: timestamp("next_follow_up"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations for CRM
export const ownerOperatorsRelations = relations(ownerOperators, ({ many }) => ({
  notes: many(ownerOperatorNotes),
}));

export const ownerOperatorNotesRelations = relations(ownerOperatorNotes, ({ one }) => ({
  ownerOperator: one(ownerOperators, {
    fields: [ownerOperatorNotes.ownerOperatorId],
    references: [ownerOperators.id],
  }),
  user: one(users, {
    fields: [ownerOperatorNotes.userId],
    references: [users.id],
  }),
}));

export const carriersRelations = relations(carriers, ({ many }) => ({
  notes: many(carrierNotes),
}));

export const carrierNotesRelations = relations(carrierNotes, ({ one }) => ({
  carrier: one(carriers, {
    fields: [carrierNotes.carrierId],
    references: [carriers.id],
  }),
  user: one(users, {
    fields: [carrierNotes.userId],
    references: [users.id],
  }),
}));

// CRM Insert schemas
export const insertOwnerOperatorSchema = createInsertSchema(ownerOperators).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOwnerOperatorNoteSchema = createInsertSchema(ownerOperatorNotes).omit({
  id: true,
  createdAt: true,
});

export const insertCarrierSchema = createInsertSchema(carriers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCarrierNoteSchema = createInsertSchema(carrierNotes).omit({
  id: true,
  createdAt: true,
});

export type OwnerOperator = typeof ownerOperators.$inferSelect;
export type InsertOwnerOperator = z.infer<typeof insertOwnerOperatorSchema>;
export type OwnerOperatorNote = typeof ownerOperatorNotes.$inferSelect;
export type InsertOwnerOperatorNote = z.infer<typeof insertOwnerOperatorNoteSchema>;
export type Carrier = typeof carriers.$inferSelect;
export type InsertCarrier = z.infer<typeof insertCarrierSchema>;
export type CarrierNote = typeof carrierNotes.$inferSelect;
export type InsertCarrierNote = z.infer<typeof insertCarrierNoteSchema>;

// Backward compatibility - define prospects as actual table, not alias
export const prospects = pgTable("prospects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: varchar("company_name").notNull(),
  contactName: varchar("contact_name"),
  email: varchar("email"),
  phone: varchar("phone"),
  address: varchar("address"),
  city: varchar("city"),
  state: varchar("state"),
  zipCode: varchar("zip_code"),
  dotNumber: varchar("dot_number"),
  mcNumber: varchar("mc_number"),
  authority: varchar("authority"),
  equipmentType: varchar("equipment_type"),
  status: varchar("status").notNull().default("prospect"),
  leadSource: varchar("lead_source"),
  estimatedValue: varchar("estimated_value"),
  priority: varchar("priority").default("medium"),
  assignedTo: varchar("assigned_to"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const prospectNotes = pgTable("prospect_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  prospectId: varchar("prospect_id").notNull().references(() => prospects.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title"),
  content: varchar("content").notNull(),
  noteType: varchar("note_type").default("general"),
  nextFollowUp: timestamp("next_follow_up"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Prospect Relations
export const prospectsRelations = relations(prospects, ({ many }) => ({
  notes: many(prospectNotes),
}));

export const prospectNotesRelations = relations(prospectNotes, ({ one }) => ({
  prospect: one(prospects, {
    fields: [prospectNotes.prospectId],
    references: [prospects.id],
  }),
  user: one(users, {
    fields: [prospectNotes.userId],
    references: [users.id],
  }),
}));

export const insertProspectSchema = createInsertSchema(prospects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProspectNoteSchema = createInsertSchema(prospectNotes).omit({
  id: true,
  createdAt: true,
});

export type Prospect = typeof prospects.$inferSelect;
export type InsertProspect = z.infer<typeof insertProspectSchema>;
export type ProspectNote = typeof prospectNotes.$inferSelect;
export type InsertProspectNote = z.infer<typeof insertProspectNoteSchema>;

// Lead Generation Pages
export const leadPages = pgTable("lead_pages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  companyName: varchar("company_name", { length: 255 }).notNull(),
  pageType: varchar("page_type", { length: 20 }).notNull(), // "owner-operator" or "carrier"
  customUrl: varchar("custom_url", { length: 100 }).notNull().unique(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead Submissions
export const leadSubmissions = pgTable("lead_submissions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  leadPageId: uuid("lead_page_id").references(() => leadPages.id).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }).notNull(),
  company: varchar("company", { length: 255 }),
  dotNumber: varchar("dot_number", { length: 50 }),
  fleetSize: varchar("fleet_size", { length: 100 }),
  location: varchar("location", { length: 255 }).notNull(),
  experience: varchar("experience", { length: 100 }),
  message: text("message"),
  status: varchar("status", { length: 20 }).default("new"), // new, contacted, qualified, rejected
  notes: text("notes"),
  contactedAt: timestamp("contacted_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Lead Generation Relations
export const leadPagesRelations = relations(leadPages, ({ one, many }) => ({
  user: one(users, {
    fields: [leadPages.userId],
    references: [users.id],
  }),
  submissions: many(leadSubmissions),
}));

export const leadSubmissionsRelations = relations(leadSubmissions, ({ one }) => ({
  leadPage: one(leadPages, {
    fields: [leadSubmissions.leadPageId],
    references: [leadPages.id],
  }),
}));

// Lead Generation Schemas
export const insertLeadPageSchema = createInsertSchema(leadPages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLeadSubmissionSchema = createInsertSchema(leadSubmissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Lead Generation Types
export type LeadPage = typeof leadPages.$inferSelect;
export type InsertLeadPage = z.infer<typeof insertLeadPageSchema>;
export type LeadSubmission = typeof leadSubmissions.$inferSelect;
export type InsertLeadSubmission = z.infer<typeof insertLeadSubmissionSchema>;
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertLoad = z.infer<typeof insertLoadSchema>;
export type Load = typeof loads.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
export type Revenue = typeof revenue.$inferSelect;
