import 'server-only'
import { prisma } from './prisma'

/**
 * Creates the admin tables (activity log, visitor analytics, delivery details,
 * customer messages, abandoned carts)
 * when they are missing, so a deploy needs no manual database migration.
 * Matches the models in prisma/schema.prisma exactly (same DDL Prisma generates).
 * Runs once per server process.
 */
const DDL = [
  `CREATE TABLE IF NOT EXISTS "admin_audit_log" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "admin_id" TEXT,
    "admin_name" TEXT,
    "action" TEXT NOT NULL,
    "target" TEXT,
    "detail" TEXT,
    "ip_prefix" TEXT,
    CONSTRAINT "admin_audit_log_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "admin_audit_log_created_at_idx" ON "admin_audit_log"("created_at")`,
  `CREATE TABLE IF NOT EXISTS "analytics_events" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visitor" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "referrer" TEXT,
    "device" TEXT,
    "country" TEXT,
    "lang" TEXT,
    "value" DOUBLE PRECISION,
    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "analytics_events_created_at_idx" ON "analytics_events"("created_at")`,
  `CREATE TABLE IF NOT EXISTS "order_delivery" (
    "order_id" TEXT NOT NULL,
    "courier" TEXT,
    "tracking" TEXT,
    "driver_phone" TEXT,
    "note" TEXT,
    "cash_collected" BOOLEAN NOT NULL DEFAULT false,
    "cash_collected_at" TIMESTAMP(3),
    "payment_ref" TEXT,
    "shipped_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "order_delivery_pkey" PRIMARY KEY ("order_id")
  )`,
  `ALTER TABLE "order_delivery" ADD COLUMN IF NOT EXISTS "lang" TEXT`,
  `ALTER TABLE "order_delivery" ADD COLUMN IF NOT EXISTS "wa_opt_in" BOOLEAN`,
  `ALTER TABLE "order_delivery" ADD COLUMN IF NOT EXISTS "settlement_id" TEXT`,
  `CREATE TABLE IF NOT EXISTS "courier_settlements" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "courier" TEXT NOT NULL,
    "period_from" TIMESTAMP(3) NOT NULL,
    "period_to" TIMESTAMP(3) NOT NULL,
    "orders" INTEGER NOT NULL,
    "cash" DOUBLE PRECISION NOT NULL,
    "fees" DOUBLE PRECISION NOT NULL,
    "net" DOUBLE PRECISION NOT NULL,
    "order_ids" JSONB NOT NULL,
    "paid_order_ids" JSONB NOT NULL,
    "reference" TEXT,
    "note" TEXT,
    "admin_name" TEXT,
    CONSTRAINT "courier_settlements_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "courier_settlements_created_at_idx" ON "courier_settlements"("created_at")`,
  `CREATE TABLE IF NOT EXISTS "order_returns" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "order_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "note" TEXT,
    "items" JSONB NOT NULL,
    "refund_amount" DOUBLE PRECISION NOT NULL,
    "restock" BOOLEAN NOT NULL,
    "restocked_at" TIMESTAMP(3),
    "refunded_at" TIMESTAMP(3),
    "admin_name" TEXT,
    CONSTRAINT "order_returns_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "order_returns_order_id_idx" ON "order_returns"("order_id")`,
  `CREATE INDEX IF NOT EXISTS "order_returns_created_at_idx" ON "order_returns"("created_at")`,
  `CREATE TABLE IF NOT EXISTS "stock_batches" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "product_id" TEXT NOT NULL,
    "code" TEXT,
    "expires_on" TEXT,
    "quantity" INTEGER NOT NULL,
    "written_off" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "admin_name" TEXT,
    "closed_at" TIMESTAMP(3),
    CONSTRAINT "stock_batches_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "stock_batches_product_id_idx" ON "stock_batches"("product_id")`,
  `CREATE TABLE IF NOT EXISTS "admin_push_subscriptions" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "admin_id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "device" TEXT,
    "last_ok_at" TIMESTAMP(3),
    CONSTRAINT "admin_push_subscriptions_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "admin_push_subscriptions_endpoint_key" ON "admin_push_subscriptions"("endpoint")`,
  `CREATE TABLE IF NOT EXISTS "admin_push_sent" (
    "order_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "admin_push_sent_pkey" PRIMARY KEY ("order_id")
  )`,
  `CREATE TABLE IF NOT EXISTS "customer_messages" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "order_id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'whatsapp',
    "status" TEXT NOT NULL,
    "to_masked" TEXT,
    "provider_id" TEXT,
    "error" TEXT,
    CONSTRAINT "customer_messages_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "customer_messages_order_id_event_key" ON "customer_messages"("order_id", "event")`,
  `CREATE INDEX IF NOT EXISTS "customer_messages_created_at_idx" ON "customer_messages"("created_at")`,
  `CREATE TABLE IF NOT EXISTS "abandoned_carts" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "email" TEXT,
    "phone" TEXT,
    "name" TEXT,
    "lang" TEXT NOT NULL DEFAULT 'en',
    "items" JSONB NOT NULL,
    "value" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'open',
    "reminder_sent_at" TIMESTAMP(3),
    "recovered_order_id" TEXT,
    "recovered_at" TIMESTAMP(3),
    CONSTRAINT "abandoned_carts_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "abandoned_carts_updated_at_idx" ON "abandoned_carts"("updated_at")`,
  `CREATE TABLE IF NOT EXISTS "review_requests" (
    "order_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL,
    "email_status" TEXT,
    "whatsapp_status" TEXT,
    "error" TEXT,
    "reviewed_at" TIMESTAMP(3),
    CONSTRAINT "review_requests_pkey" PRIMARY KEY ("order_id")
  )`,
  `CREATE TABLE IF NOT EXISTS "order_invoices" (
    "order_id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_invoices_pkey" PRIMARY KEY ("order_id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "order_invoices_number_key" ON "order_invoices"("number")`,
  `CREATE TABLE IF NOT EXISTS "backup_runs" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "bytes" INTEGER,
    "tables" INTEGER,
    "rows" INTEGER,
    "detail" TEXT,
    CONSTRAINT "backup_runs_pkey" PRIMARY KEY ("id")
  )`,
]

let ready: Promise<boolean> | null = null

export function ensureAdminTables(): Promise<boolean> {
  if (!ready) {
    ready = (async () => {
      try {
        for (const sql of DDL) await prisma.$executeRawUnsafe(sql)
        return true
      } catch (err) {
        console.error('[admin-tables] could not create tables', err)
        ready = null // try again on the next request
        return false
      }
    })()
  }
  return ready
}
