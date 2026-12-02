import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  boolean,
  text,
  decimal,
  integer,
} from 'drizzle-orm/pg-core';
import { customers } from './schema/customers';

export const tenants = pgTable('tenants', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businesses = pgTable('businesses', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  legalName: varchar('legal_name', { length: 255 }),
  registrationNumber: varchar('registration_number', { length: 100 }),
  kraPin: varchar('kra_pin', { length: 50 }),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  address: text('address'),
  logoUrl: text('logo_url'),
  industry: varchar('industry', { length: 100 }),
  country: varchar('country', { length: 50 }).default('Kenya').notNull(),
  currency: varchar('currency', { length: 10 }).default('KES').notNull(),
  timezone: varchar('timezone', { length: 50 }).default('Africa/Nairobi').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const tenantSettings = pgTable('tenant_settings', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id')
    .references(() => tenants.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  tradingName: varchar('trading_name', { length: 255 }).notNull(),
  legalName: varchar('legal_name', { length: 255 }),
  registrationNumber: varchar('registration_number', { length: 100 }),
  businessType: varchar('business_type', { length: 100 }).default('Supermarket & Retail').notNull(),
  webSlug: varchar('web_slug', { length: 255 }),
  kraPin: varchar('kra_pin', { length: 50 }),
  etimsEnabled: boolean('etims_enabled').default(true).notNull(),
  logoUrl: text('logo_url'),
  corporateEmail: varchar('corporate_email', { length: 255 }),
  phoneContact: varchar('phone_contact', { length: 50 }),
  hqAddress: text('hq_address'),
  currency: varchar('currency', { length: 10 }).default('KES').notNull(),
  timezone: varchar('timezone', { length: 80 }).default('Africa/Nairobi').notNull(),
  taxRate: decimal('tax_rate', { precision: 5, scale: 2 }).default('16.00').notNull(),
  receiptFooter: text('receipt_footer'),
  lowStockAlerts: boolean('low_stock_alerts').default(true).notNull(),
  wholesaleEnabled: boolean('wholesale_enabled').default(true).notNull(),
  subscriptionPlan: varchar('subscription_plan', { length: 50 }).default('STARTER').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const branches = pgTable('branches', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  businessId: uuid('business_id').references(() => businesses.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  branchCode: varchar('branch_code', { length: 50 }),
  location: text('location'),
  phone: varchar('phone', { length: 50 }),
  email: varchar('email', { length: 255 }),
  etimsBhfId: varchar('etims_bhf_id', { length: 20 }).default('00'),
  isHeadquarters: boolean('is_headquarters').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  branchId: uuid('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  phone: varchar('phone', { length: 50 }),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const roles = pgTable('roles', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userRoles = pgTable('user_roles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  roleId: uuid('role_id').references(() => roles.id, { onDelete: 'cascade' }).notNull(),
});

// --- PHASE 3 TABLES (CATALOGUE) ---

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  sku: varchar('sku', { length: 100 }),
  barcode: varchar('barcode', { length: 100 }),
  costPrice: decimal('cost_price', { precision: 12, scale: 2 }).notNull(),
  sellingPrice: decimal('selling_price', { precision: 12, scale: 2 }).notNull(),
  taxRate: decimal('tax_rate', { precision: 5, scale: 2 }).default('0'),
  minimumStock: integer('minimum_stock').default(0),
  reorderLevel: integer('reorder_level').default(0),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- PHASE 4 TABLES (ORDERS / SALES LEDGER) ---

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  branchId: uuid('branch_id').references(() => branches.id, { onDelete: 'cascade' }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  orderNumber: varchar('order_number', { length: 50 }).notNull().unique(),
  customerName: varchar('customer_name', { length: 255 }),
  customerPin: varchar('customer_pin', { length: 40 }),
  saleChannel: varchar('sale_channel', { length: 60 }).default('Retail Checkout').notNull(),
  status: varchar('status', { length: 50 }).default('completed').notNull(),
  subtotal: decimal('subtotal', { precision: 12, scale: 2 }).notNull(),
  tax: decimal('tax', { precision: 12, scale: 2 }).notNull(),
  total: decimal('total', { precision: 12, scale: 2 }).notNull(),
  paymentMethod: varchar('payment_method', { length: 50 }).default('cash').notNull(),
  paymentRef: varchar('payment_ref', { length: 120 }),
  notes: text('notes'),
  etimsCuNo: varchar('etims_cu_no', { length: 120 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').references(() => orders.id, { onDelete: 'cascade' }).notNull(),
  productId: uuid('product_id').references(() => products.id, { onDelete: 'restrict' }).notNull(),
  quantity: integer('quantity').notNull(),
  unitPrice: decimal('unit_price', { precision: 12, scale: 2 }).notNull(),
  subtotal: decimal('subtotal', { precision: 12, scale: 2 }).notNull(),
});

// --- STAFF & SHIFT MANAGEMENT TABLES ---

export const shifts = pgTable('shifts', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  branchId: uuid('branch_id').references(() => branches.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  openingBalance: decimal('opening_balance', { precision: 12, scale: 2 }).default('0.00'),
  closingBalance: decimal('closing_balance', { precision: 12, scale: 2 }),
  openedAt: timestamp('opened_at').defaultNow(),
  closedAt: timestamp('closed_at'),
  title: varchar('title', { length: 150 }).default('Standard Shift').notNull(),
  date: varchar('date', { length: 20 }).default('2026-01-01').notNull(),
  startTime: varchar('start_time', { length: 20 }).default('08:00').notNull(),
  endTime: varchar('end_time', { length: 20 }).default('17:00').notNull(),
  status: varchar('status', { length: 50 }).default('SCHEDULED').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const attendance = pgTable('attendance', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  branchId: uuid('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  clockInTime: timestamp('clock_in_time').defaultNow().notNull(),
  clockOutTime: timestamp('clock_out_time'),
  method: varchar('method', { length: 50 }).default('TERMINAL').notNull(),
  status: varchar('status', { length: 50 }).default('CLOCKED_IN').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const handoverNotes = pgTable('handover_notes', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  branchId: uuid('branch_id').references(() => branches.id, { onDelete: 'set null' }),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  shiftId: uuid('shift_id').references(() => shifts.id, { onDelete: 'set null' }),
  notes: text('notes').notNull(),
  cashCounted: decimal('cash_counted', { precision: 12, scale: 2 }),
  issuesFlagged: text('issues_flagged'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cashDrawers = pgTable('cash_drawers', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  branchId: uuid('branch_id').references(() => branches.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  terminalName: varchar('terminal_name', { length: 100 }).default('POS Terminal 1').notNull(),
  openingFloat: decimal('opening_float', { precision: 12, scale: 2 }).default('0.00').notNull(),
  expectedCash: decimal('expected_cash', { precision: 12, scale: 2 }).default('0.00').notNull(),
  actualCash: decimal('actual_cash', { precision: 12, scale: 2 }),
  variance: decimal('variance', { precision: 12, scale: 2 }).default('0.00'),
  status: varchar('status', { length: 30 }).default('OPEN').notNull(),
  openedAt: timestamp('opened_at').defaultNow().notNull(),
  closedAt: timestamp('closed_at'),
});

// --- SUPPORT TICKETS TABLE ---

export const supportTickets = pgTable('support_tickets', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }).notNull(),
  ticketNumber: varchar('ticket_number', { length: 50 }).notNull(),
  subject: varchar('subject', { length: 255 }).notNull(),
  description: text('description').notNull(),
  status: varchar('status', { length: 50 }).notNull().default('PENDING'),
  priority: varchar('priority', { length: 50 }).notNull().default('MEDIUM'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- PHASE 10 EXPORTS ---
export * from './schema/customers';
export * from './schema/purchasing';
export * from './schema/finance';