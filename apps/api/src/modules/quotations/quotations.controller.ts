import { Request, Response } from 'express';
import { db } from '../../db';
import { orders, orderItems, products, branches } from '../../db/schema';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';

type AuthRequest = Request & {
  auth?: { tenantId?: string; userId?: string; branchId?: string | null; role?: string };
  user?: { tenantId?: string; userId?: string; branchId?: string | null; role?: string };
};

const rowsOf = (result: any): any[] => (Array.isArray(result) ? result : result?.rows || []);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const quoteItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().positive('Quantity must be greater than zero'),
  unitPrice: z.number().nonnegative().optional(),
});

const createQuoteSchema = z.object({
  quoteNum: z.string().min(1).max(50).optional(),
  customerId: z.string().uuid().nullable().optional(),
  customer: z.string().min(1).max(255).default('Prospective Client'),
  customerPin: z.string().max(40).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  method: z.enum(['credit', 'bank', 'mpesa', 'cash', 'card']).default('credit'),
  items: z.array(quoteItemSchema).min(1, 'At least one item is required'),
});

const statusSchema = z.object({
  status: z.enum(['quotation', 'sent', 'invoiced', 'cancelled']),
});

export class QuotationsController {
  // GET /api/v1/quotations
  static async getQuotations(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      const quotesRes = await db.execute(sql`
        SELECT o.id,
               o.tenant_id AS "tenantId",
               o.order_number AS "orderNumber",
               o.customer_id AS "customerId",
               COALESCE(NULLIF(TRIM(o.customer_name), ''), c.name, 'Prospective Client') AS "customerName",
               COALESCE(o.customer_pin, '') AS "customerPin",
               COALESCE(b.name, 'Main Branch') AS "branchName",
               LOWER(COALESCE(o.status, 'quotation')) AS status,
               COALESCE(o.subtotal, 0)::float AS subtotal,
               COALESCE(o.tax, 0)::float AS tax,
               COALESCE(o.total, 0)::float AS total,
               LOWER(COALESCE(o.payment_method, 'credit')) AS "paymentMethod",
               COALESCE(o.notes, '') AS notes,
               o.created_at AS "createdAt"
        FROM orders o
        LEFT JOIN customers c ON c.id = o.customer_id AND c.tenant_id = o.tenant_id
        LEFT JOIN branches b ON b.id = o.branch_id AND b.tenant_id = o.tenant_id
        WHERE o.tenant_id = ${tenantId}
          AND (
            o.order_number ILIKE 'QTN-%'
            OR o.order_number ILIKE 'INV-%'
            OR LOWER(COALESCE(o.status, '')) IN ('quotation', 'sent', 'invoiced')
          )
        ORDER BY o.created_at DESC
        LIMIT 250
      `);

      const quoteRows = rowsOf(quotesRes);
      const quoteIds = quoteRows.map((q: any) => q.id).filter(Boolean);

      const itemsByQuote = new Map<string, any[]>();
      if (quoteIds.length > 0) {
        const itemsRes = await db.execute(sql`
          SELECT oi.id,
                 oi.order_id AS "orderId",
                 oi.product_id AS "productId",
                 COALESCE(p.name, 'SKU Item') AS "productName",
                 COALESCE(p.sku, '') AS sku,
                 oi.quantity::int AS quantity,
                 COALESCE(oi.unit_price, 0)::float AS "unitPrice",
                 COALESCE(oi.subtotal, 0)::float AS subtotal
          FROM order_items oi
          INNER JOIN orders o ON o.id = oi.order_id
          LEFT JOIN products p ON p.id = oi.product_id AND p.tenant_id = o.tenant_id
          WHERE o.tenant_id = ${tenantId}
            AND oi.order_id IN (${sql.join(quoteIds.map((id: string) => sql`${id}`), sql`, `)})
        `);

        for (const item of rowsOf(itemsRes)) {
          const list = itemsByQuote.get(item.orderId) || [];
          list.push(item);
          itemsByQuote.set(item.orderId, list);
        }
      }

      const enriched = quoteRows.map((q: any) => ({
        ...q,
        items: itemsByQuote.get(q.id) || [],
      }));

      return res.status(200).json({ success: true, data: enriched });
    } catch (error: any) {
      console.error('[QUOTATIONS GET ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to load quotations',
      });
    }
  }

  // POST /api/v1/quotations (Creates proforma quote without deducting inventory)
  static async createQuotation(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      const userId = req.auth?.userId || req.user?.userId || null;

      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      const parsed = createQuoteSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid quotation payload',
          errors: parsed.error.format(),
        });
      }

      const { quoteNum, customerId, customer, customerPin, notes, method, items } = parsed.data;

      let branchId = req.auth?.branchId || req.user?.branchId || null;
      if (!branchId) {
        const [firstBranch] = await db
          .select({ id: branches.id })
          .from(branches)
          .where(eq(branches.tenantId, tenantId))
          .limit(1);
        branchId = firstBranch?.id || null;
      }
      if (!branchId) {
        return res
          .status(400)
          .json({ success: false, message: 'No active branch configured for this tenant.' });
      }

      const productIds = Array.from(new Set(items.map((i) => i.productId)));
      const dbProducts = await db
        .select()
        .from(products)
        .where(and(eq(products.tenantId, tenantId), inArray(products.id, productIds)));

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      let computedTotal = 0;
      const pricedItems = items.map((item) => {
        const prod = productMap.get(item.productId);
        if (!prod) {
          throw new Error(`Product ${item.productId} not found in tenant catalog`);
        }

        const unitPrice =
          item.unitPrice !== undefined ? item.unitPrice : Number(prod.sellingPrice ?? 0);
        const lineSubtotal = unitPrice * item.quantity;
        computedTotal += lineSubtotal;

        return {
          productId: prod.id,
          productName: prod.name,
          quantity: item.quantity,
          unitPrice,
          subtotal: lineSubtotal,
        };
      });

      const taxRate = 0.16;
      const taxableBase = computedTotal / (1 + taxRate);
      const vatAmount = computedTotal - taxableBase;
      const finalQuoteNum =
        quoteNum ||
        `QTN-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

      const createdQuote = await db.transaction(async (tx) => {
        const [inserted] = await tx
          .insert(orders)
          .values({
            tenantId,
            branchId,
            customerId: customerId || null,
            userId,
            orderNumber: finalQuoteNum,
            status: 'quotation',
            subtotal: taxableBase.toFixed(2),
            tax: vatAmount.toFixed(2),
            total: computedTotal.toFixed(2),
            paymentMethod: method,
          })
          .returning();

        await tx.execute(sql`
          UPDATE orders
          SET customer_name = ${customer.trim()},
              customer_pin = ${customerPin ? customerPin.trim().toUpperCase() : null},
              sale_channel = 'Quotation / Proforma',
              notes = ${notes ? notes.trim() : null},
              updated_at = NOW()
          WHERE id = ${inserted.id} AND tenant_id = ${tenantId}
        `);

        for (const item of pricedItems) {
          await tx.insert(orderItems).values({
            orderId: inserted.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toFixed(2),
            subtotal: item.subtotal.toFixed(2),
          });
        }

        return inserted;
      });

      return res.status(201).json({
        success: true,
        data: {
          ...createdQuote,
          customerName: customer.trim(),
          customerPin: customerPin ? customerPin.trim().toUpperCase() : '',
          total: Number(createdQuote.total),
          tax: Number(createdQuote.tax),
          subtotal: Number(createdQuote.subtotal),
          items: pricedItems,
        },
      });
    } catch (error: any) {
      console.error('[QUOTATIONS POST ERROR]', error);
      return res.status(400).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to create quotation',
      });
    }
  }

  // PATCH /api/v1/quotations/:id/convert (Converts quotation -> Tax Invoice & deducts stock)
  static async convertToInvoice(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const quoteId = String(req.params.id || '').trim();
      if (!UUID_REGEX.test(quoteId)) {
        return res.status(400).json({ success: false, message: 'Invalid quotation ID' });
      }

      const [existing] = await db
        .select()
        .from(orders)
        .where(and(eq(orders.id, quoteId), eq(orders.tenantId, tenantId)))
        .limit(1);

      if (!existing) {
        return res.status(404).json({ success: false, message: 'Quotation not found' });
      }

      if (existing.status === 'invoiced' || existing.status === 'completed') {
        return res
          .status(400)
          .json({ success: false, message: 'Quotation is already converted to an invoice.' });
      }

      const invoiceNumber = existing.orderNumber.startsWith('QTN-')
        ? existing.orderNumber.replace(/^QTN-/, 'INV-')
        : `INV-${Date.now().toString().slice(-6)}`;

      const updated = await db.transaction(async (tx) => {
        const [invoiced] = await tx
          .update(orders)
          .set({
            orderNumber: invoiceNumber,
            status: 'invoiced',
            updatedAt: new Date(),
          })
          .where(and(eq(orders.id, quoteId), eq(orders.tenantId, tenantId)))
          .returning();

        const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, quoteId));
        for (const line of lines) {
          await tx
            .update(products)
            .set({
              reorderLevel: sql`GREATEST(0, COALESCE(${products.reorderLevel}, 0) - ${line.quantity})`,
              minimumStock: sql`GREATEST(0, COALESCE(${products.minimumStock}, 0) - ${line.quantity})`,
              updatedAt: new Date(),
            })
            .where(and(eq(products.id, line.productId), eq(products.tenantId, tenantId)));
        }

        return invoiced;
      });

      return res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
      console.error('[QUOTATIONS CONVERT ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to convert quotation to invoice',
      });
    }
  }

  // PATCH /api/v1/quotations/:id/status
  static async updateStatus(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const parsed = statusSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ success: false, errors: parsed.error.format() });
      }

      const quoteId = String(req.params.id || '').trim();
      const [updated] = await db
        .update(orders)
        .set({ status: parsed.data.status, updatedAt: new Date() })
        .where(and(eq(orders.id, quoteId), eq(orders.tenantId, tenantId)))
        .returning();

      if (!updated) {
        return res.status(404).json({ success: false, message: 'Quotation not found' });
      }

      return res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
      return res.status(500).json({ success: false, message: 'Failed to update quotation status' });
    }
  }
}