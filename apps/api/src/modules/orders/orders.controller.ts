import { Request, Response } from 'express';
import { db } from '../../db';
import { orders, orderItems, products, branches } from '../../db/schema';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';

type AuthRequest = Request & {
  auth?: { tenantId?: string; userId?: string; branchId?: string | null; role?: string; email?: string };
  user?: { tenantId?: string; userId?: string; branchId?: string | null; role?: string; email?: string };
};

const rowsOf = (result: any): any[] => (Array.isArray(result) ? result : result?.rows || []);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let schemaReadyPromise: Promise<void> | null = null;
let hasProductStockColumn: boolean | null = null;

async function ensureSalesSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await db.execute(sql`
        ALTER TABLE orders
          ADD COLUMN IF NOT EXISTS customer_name VARCHAR(255),
          ADD COLUMN IF NOT EXISTS customer_pin VARCHAR(40),
          ADD COLUMN IF NOT EXISTS sale_channel VARCHAR(60) DEFAULT 'Retail Checkout',
          ADD COLUMN IF NOT EXISTS payment_ref VARCHAR(120),
          ADD COLUMN IF NOT EXISTS notes TEXT,
          ADD COLUMN IF NOT EXISTS etims_cu_no VARCHAR(120),
          ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()
      `);

      const colCheck = await db.execute(sql`
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'products' AND column_name = 'stock'
        LIMIT 1
      `);
      hasProductStockColumn = rowsOf(colCheck).length > 0;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

async function adjustProductStock(
  tx: any,
  tenantId: string,
  productId: string,
  deltaSignedQuantity: number
) {
  await tx
    .update(products)
    .set({
      reorderLevel: sql`GREATEST(0, COALESCE(${products.reorderLevel}, 0) - ${deltaSignedQuantity})`,
      minimumStock: sql`GREATEST(0, COALESCE(${products.minimumStock}, 0) - ${deltaSignedQuantity})`,
      updatedAt: new Date(),
    })
    .where(and(eq(products.id, productId), eq(products.tenantId, tenantId)));

  if (hasProductStockColumn) {
    await tx.execute(sql`
      UPDATE products
      SET stock = GREATEST(0, COALESCE(stock, 0) - ${deltaSignedQuantity}),
          updated_at = NOW()
      WHERE id = ${productId} AND tenant_id = ${tenantId}
    `);
  }
}

const orderItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().refine((q) => q !== 0, 'Quantity cannot be zero'),
  unitPrice: z.number().min(0).optional(),
  lineTotal: z.number().min(0).optional(),
});

const createOrderSchema = z.object({
  orderNum: z.string().min(1).max(50).optional(),
  customerId: z.string().uuid().nullable().optional(),
  customer: z.string().min(1).max(255).default('Walk-in Customer'),
  customerPin: z.string().max(40).nullable().optional(),
  saleChannel: z
    .enum([
      'Retail Checkout',
      'Wholesale Dispatch',
      'Delivery',
      'Click & Collect',
      'Wholesale',
      'Over The Counter',
    ])
    .optional()
    .default('Retail Checkout'),
  method: z.enum(['cash', 'mpesa', 'card', 'credit', 'bank']).default('cash'),
  paymentRef: z.string().max(120).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  isRefund: z.boolean().optional().default(false),
  items: z.array(orderItemSchema).min(1, 'At least one item is required'),
});

const updateStatusSchema = z.object({
  status: z
    .string()
    .transform((s) => s.toLowerCase().trim())
    .refine(
      (s) =>
        ['pending', 'packing', 'dispatched', 'completed', 'cancelled', 'refunded', 'voided'].includes(
          s
        ),
      'Invalid order status'
    ),
  method: z.string().max(50).optional(),
  paymentMethod: z.string().max(50).optional(),
  paymentRef: z.string().max(120).optional(),
  mpesaReceiptNumber: z.string().max(120).optional(),
  reason: z.string().max(1000).optional(),
  notes: z.string().max(1000).optional(),
});

const REVERSAL_STATUSES = new Set(['refunded', 'voided', 'cancelled']);

export class OrdersController {
  // GET /api/v1/orders
  static async getOrders(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      await ensureSalesSchema();

      const statusParam = String(req.query.status || '').trim().toLowerCase();
      const methodParam = String(req.query.method || '').trim().toLowerCase();
      const branchParam = String(req.query.branchId || '').trim();
      const fromParam = String(req.query.from || '').trim();
      const toParam = String(req.query.to || '').trim();
      const searchParam = String(req.query.search || '').trim();

      const conditions = [sql`o.tenant_id = ${tenantId}`];

      if (statusParam && statusParam !== 'all') {
        conditions.push(sql`LOWER(COALESCE(o.status, 'completed')) = ${statusParam}`);
      }
      if (methodParam && methodParam !== 'all') {
        conditions.push(sql`LOWER(COALESCE(o.payment_method, 'cash')) = ${methodParam}`);
      }
      if (branchParam && branchParam !== 'all' && UUID_REGEX.test(branchParam)) {
        conditions.push(sql`o.branch_id = ${branchParam}`);
      }
      if (fromParam && /^\d{4}-\d{2}-\d{2}$/.test(fromParam)) {
        conditions.push(sql`o.created_at >= ${fromParam}::date`);
      }
      if (toParam && /^\d{4}-\d{2}-\d{2}$/.test(toParam)) {
        conditions.push(sql`o.created_at < (${toParam}::date + INTERVAL '1 day')`);
      }
      if (searchParam) {
        const pattern = `%${searchParam}%`;
        conditions.push(sql`(
          o.order_number ILIKE ${pattern}
          OR COALESCE(o.customer_name, c.name, '') ILIKE ${pattern}
          OR COALESCE(o.payment_ref, '') ILIKE ${pattern}
          OR COALESCE(o.payment_method, '') ILIKE ${pattern}
          OR COALESCE(b.name, '') ILIKE ${pattern}
        )`);
      }

      const whereClause = sql.join(conditions, sql` AND `);

      const [ordersRes, branchesRes] = await Promise.all([
        db.execute(sql`
          SELECT o.id,
                 o.tenant_id AS "tenantId",
                 o.order_number AS "orderNum",
                 o.order_number AS "orderNumber",
                 o.branch_id AS "branchId",
                 COALESCE(b.name, 'Main Branch') AS "branchName",
                 o.customer_id AS "customerId",
                 COALESCE(NULLIF(TRIM(o.customer_name), ''), c.name, 'Walk-in Customer') AS customer,
                 COALESCE(NULLIF(TRIM(o.customer_name), ''), c.name, 'Walk-in Customer') AS "customerName",
                 o.customer_pin AS "customerPin",
                 COALESCE(
                   NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''),
                   u.email,
                   'POS Cashier'
                 ) AS "cashierName",
                 CASE
                   WHEN NULLIF(TRIM(o.sale_channel), '') IS NULL OR o.sale_channel = 'Over The Counter'
                     THEN 'Retail Checkout'
                   ELSE o.sale_channel
                 END AS "saleChannel",
                 UPPER(COALESCE(o.status, 'completed')) AS status,
                 UPPER(COALESCE(o.payment_method, 'cash')) AS method,
                 UPPER(COALESCE(o.payment_method, 'cash')) AS "paymentMethod",
                 COALESCE(o.payment_ref, '') AS "paymentRef",
                 COALESCE(o.notes, '') AS notes,
                 COALESCE(o.subtotal, 0)::float AS subtotal,
                 COALESCE(o.tax, 0)::float AS tax,
                 COALESCE(o.total, 0)::float AS total,
                 o.etims_cu_no AS "etimsCuNo",
                 o.created_at AS "createdAt",
                 COALESCE(o.updated_at, o.created_at) AS "updatedAt"
          FROM orders o
          LEFT JOIN branches b ON b.id = o.branch_id AND b.tenant_id = o.tenant_id
          LEFT JOIN customers c ON c.id = o.customer_id AND c.tenant_id = o.tenant_id
          LEFT JOIN users u ON u.id = o.user_id AND u.tenant_id = o.tenant_id
          WHERE ${whereClause}
          ORDER BY o.created_at DESC
          LIMIT 250
        `),
        db.execute(sql`
          SELECT id, name
          FROM branches
          WHERE tenant_id = ${tenantId}
          ORDER BY name ASC
        `),
      ]);

      const orderRows = rowsOf(ordersRes);
      const orderIds = orderRows.map((o: any) => o.id).filter(Boolean);

      const itemsByOrder = new Map<string, any[]>();
      if (orderIds.length > 0) {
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
            AND oi.order_id IN (${sql.join(orderIds.map((id: string) => sql`${id}`), sql`, `)})
        `);

        for (const item of rowsOf(itemsRes)) {
          const list = itemsByOrder.get(item.orderId) || [];
          list.push(item);
          itemsByOrder.set(item.orderId, list);
        }
      }

      const enrichedOrders = orderRows.map((o: any) => ({
        ...o,
        items: itemsByOrder.get(o.id) || [],
      }));

      return res.status(200).json({
        success: true,
        data: enrichedOrders,
        branches: rowsOf(branchesRes),
      });
    } catch (error: any) {
      console.error('[ORDERS GET ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to load sales ledger',
      });
    }
  }

  // GET /api/v1/orders/:id
  static async getOrderById(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const orderId = String(req.params.id || '').trim();
      if (!UUID_REGEX.test(orderId)) {
        return res.status(400).json({ success: false, message: 'Invalid order ID format' });
      }

      await ensureSalesSchema();

      const [orderRes, itemsRes] = await Promise.all([
        db.execute(sql`
          SELECT o.id,
                 o.tenant_id AS "tenantId",
                 o.order_number AS "orderNum",
                 o.order_number AS "orderNumber",
                 o.branch_id AS "branchId",
                 COALESCE(b.name, 'Main Branch') AS "branchName",
                 o.customer_id AS "customerId",
                 COALESCE(NULLIF(TRIM(o.customer_name), ''), c.name, 'Walk-in Customer') AS customer,
                 COALESCE(NULLIF(TRIM(o.customer_name), ''), c.name, 'Walk-in Customer') AS "customerName",
                 o.customer_pin AS "customerPin",
                 COALESCE(
                   NULLIF(TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')), ''),
                   u.email,
                   'POS Cashier'
                 ) AS "cashierName",
                 COALESCE(NULLIF(TRIM(o.sale_channel), ''), 'Retail Checkout') AS "saleChannel",
                 UPPER(COALESCE(o.status, 'completed')) AS status,
                 UPPER(COALESCE(o.payment_method, 'cash')) AS method,
                 UPPER(COALESCE(o.payment_method, 'cash')) AS "paymentMethod",
                 COALESCE(o.payment_ref, '') AS "paymentRef",
                 COALESCE(o.notes, '') AS notes,
                 COALESCE(o.subtotal, 0)::float AS subtotal,
                 COALESCE(o.tax, 0)::float AS tax,
                 COALESCE(o.total, 0)::float AS total,
                 o.etims_cu_no AS "etimsCuNo",
                 o.created_at AS "createdAt",
                 COALESCE(o.updated_at, o.created_at) AS "updatedAt"
          FROM orders o
          LEFT JOIN branches b ON b.id = o.branch_id AND b.tenant_id = o.tenant_id
          LEFT JOIN customers c ON c.id = o.customer_id AND c.tenant_id = o.tenant_id
          LEFT JOIN users u ON u.id = o.user_id AND u.tenant_id = o.tenant_id
          WHERE o.id = ${orderId} AND o.tenant_id = ${tenantId}
          LIMIT 1
        `),
        db.execute(sql`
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
          WHERE oi.order_id = ${orderId} AND o.tenant_id = ${tenantId}
        `),
      ]);

      const order = rowsOf(orderRes)[0];
      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found in tenant workspace' });
      }

      return res.status(200).json({
        success: true,
        data: {
          ...order,
          items: rowsOf(itemsRes),
        },
      });
    } catch (error: any) {
      console.error('[ORDER DETAIL ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to load order details',
      });
    }
  }

  // POST /api/v1/orders (Supports both Retail & Wholesale Bulk/Bundle Pricing)
  static async createOrder(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      const userId = req.auth?.userId || req.user?.userId || null;

      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      await ensureSalesSchema();

      const parsed = createOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid order payload',
          errors: parsed.error.format(),
        });
      }

      const {
        orderNum,
        customerId,
        customer,
        customerPin,
        saleChannel,
        method,
        paymentRef,
        notes,
        isRefund,
        items,
      } = parsed.data;

      const normalizedChannel =
        saleChannel === 'Over The Counter'
          ? 'Retail Checkout'
          : saleChannel === 'Wholesale'
          ? 'Wholesale Dispatch'
          : saleChannel;

      const isWholesaleChannel = normalizedChannel === 'Wholesale Dispatch';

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

        const absQty = Math.abs(item.quantity);
        const signedQty = isRefund ? -absQty : absQty;

        // Support negotiated bulk bundle total (e.g. 3 pairs for 1000) or wholesale unit price
        let unitPrice = Number(prod.sellingPrice ?? 0);
        let lineSubtotal = unitPrice * signedQty;

        if (isWholesaleChannel && item.lineTotal !== undefined && Number.isFinite(item.lineTotal)) {
          const absBundle = Math.max(0, Number(item.lineTotal));
          lineSubtotal = isRefund ? -absBundle : absBundle;
          unitPrice = absQty > 0 ? Number((absBundle / absQty).toFixed(2)) : 0;
        } else if (
          isWholesaleChannel &&
          item.unitPrice !== undefined &&
          Number.isFinite(item.unitPrice)
        ) {
          unitPrice = Math.max(0, Number(item.unitPrice));
          lineSubtotal = unitPrice * signedQty;
        }

        computedTotal += lineSubtotal;

        return {
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku || '',
          quantity: signedQty,
          unitPrice,
          subtotal: lineSubtotal,
        };
      });

      const taxRate = 0.16;
      const taxableBase = computedTotal / (1 + taxRate);
      const vatAmount = computedTotal - taxableBase;
      const prefix = isWholesaleChannel ? 'WHL' : 'SOKO';
      const finalReceiptNum =
        orderNum ||
        `${prefix}-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

      const initialStatus = isRefund
        ? 'refunded'
        : method === 'credit'
        ? 'pending'
        : 'completed';

      const createdOrder = await db.transaction(async (tx) => {
        const [insertedOrder] = await tx
          .insert(orders)
          .values({
            tenantId,
            branchId,
            customerId: customerId || null,
            userId,
            orderNumber: finalReceiptNum,
            status: initialStatus,
            subtotal: taxableBase.toFixed(2),
            tax: vatAmount.toFixed(2),
            total: computedTotal.toFixed(2),
            paymentMethod: method,
          })
          .returning();

        await tx.execute(sql`
          UPDATE orders
          SET sale_channel = ${normalizedChannel},
              customer_name = ${customer.trim()},
              customer_pin = ${customerPin ? customerPin.trim().toUpperCase() : null},
              payment_ref = ${paymentRef ? paymentRef.trim() : null},
              notes = ${notes ? notes.trim() : null},
              updated_at = NOW()
          WHERE id = ${insertedOrder.id} AND tenant_id = ${tenantId}
        `);

        for (const item of pricedItems) {
          await tx.insert(orderItems).values({
            orderId: insertedOrder.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice.toFixed(2),
            subtotal: item.subtotal.toFixed(2),
          });

          await adjustProductStock(tx, tenantId, item.productId, item.quantity);
        }

        return insertedOrder;
      });

      return res.status(201).json({
        success: true,
        data: {
          ...createdOrder,
          orderNum: createdOrder.orderNumber,
          customerName: customer.trim(),
          saleChannel: normalizedChannel,
          status: initialStatus.toUpperCase(),
          method: method.toUpperCase(),
          paymentRef: paymentRef ? paymentRef.trim() : '',
          total: Number(createdOrder.total),
          tax: Number(createdOrder.tax),
          subtotal: Number(createdOrder.subtotal),
          items: pricedItems,
        },
      });
    } catch (error: any) {
      console.error('[ORDERS POST ERROR]', error);
      return res.status(400).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to persist order',
      });
    }
  }

  // PATCH /api/v1/orders/:id/status AND PATCH /api/v1/orders/:id
  static async updateStatus(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const orderId = String(req.params.id || '').trim();
      if (!UUID_REGEX.test(orderId)) {
        return res.status(400).json({ success: false, message: 'Invalid order ID format' });
      }

      await ensureSalesSchema();

      const parsed = updateStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status update payload.',
          errors: parsed.error.format(),
        });
      }

      const nextStatus = parsed.data.status;
      const nextMethod = (parsed.data.method || parsed.data.paymentMethod || '')
        .toLowerCase()
        .trim();
      const nextRef = (parsed.data.paymentRef || parsed.data.mpesaReceiptNumber || '').trim();
      const noteText = (parsed.data.reason || parsed.data.notes || '').trim();

      const updatedOrder = await db.transaction(async (tx) => {
        const existingRes = await tx.execute(sql`
          SELECT id, status, payment_method AS "paymentMethod", payment_ref AS "paymentRef", notes
          FROM orders
          WHERE id = ${orderId} AND tenant_id = ${tenantId}
          LIMIT 1
        `);

        const existing = rowsOf(existingRes)[0];
        if (!existing) {
          return null;
        }

        const prevStatus = String(existing.status || 'completed').toLowerCase();
        const wasReversed = REVERSAL_STATUSES.has(prevStatus);
        const willBeReversed = REVERSAL_STATUSES.has(nextStatus);

        const resolvedMethod = nextMethod || existing.paymentMethod || 'cash';
        const resolvedRef = nextRef || existing.paymentRef || null;
        const resolvedNotes = noteText
          ? [existing.notes, `[${nextStatus.toUpperCase()}] ${noteText}`]
              .filter(Boolean)
              .join(' | ')
          : existing.notes || null;

        const updRes = await tx.execute(sql`
          UPDATE orders
          SET status = ${nextStatus},
              payment_method = ${resolvedMethod},
              payment_ref = ${resolvedRef},
              notes = ${resolvedNotes},
              updated_at = NOW()
          WHERE id = ${orderId} AND tenant_id = ${tenantId}
          RETURNING id,
                    tenant_id AS "tenantId",
                    order_number AS "orderNum",
                    order_number AS "orderNumber",
                    UPPER(status) AS status,
                    UPPER(payment_method) AS method,
                    UPPER(payment_method) AS "paymentMethod",
                    COALESCE(payment_ref, '') AS "paymentRef",
                    COALESCE(notes, '') AS notes,
                    COALESCE(total, 0)::float AS total,
                    created_at AS "createdAt",
                    updated_at AS "updatedAt"
        `);

        if (!wasReversed && willBeReversed) {
          const lineItems = await tx
            .select()
            .from(orderItems)
            .where(eq(orderItems.orderId, orderId));

          for (const item of lineItems) {
            if (item.quantity > 0) {
              await adjustProductStock(tx, tenantId, item.productId, -Math.abs(item.quantity));
            }
          }
        }

        return rowsOf(updRes)[0];
      });

      if (!updatedOrder) {
        return res.status(404).json({ success: false, message: 'Order not found in tenant workspace.' });
      }

      return res.status(200).json({ success: true, data: updatedOrder });
    } catch (error: any) {
      console.error('[ORDERS STATUS ERROR]', error);
      return res.status(400).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to update order status',
      });
    }
  }
}