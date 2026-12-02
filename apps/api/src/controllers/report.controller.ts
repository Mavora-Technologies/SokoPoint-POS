import { Request, Response } from 'express';
import { db } from '../db';
import { sql } from 'drizzle-orm';

type AuthRequest = Request & {
  auth?: { tenantId?: string; userId?: string; email?: string; role?: string };
  user?: { tenantId?: string; userId?: string; email?: string; role?: string };
};

const rowsOf = (result: any): any[] => (Array.isArray(result) ? result : result?.rows || []);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNairobiToday(): Date {
  const nowStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
  const [y, m, d] = nowStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function resolveDateRange(req: Request): { startDate: string; endDate: string; preset: string } {
  const preset = String(req.query.preset || '').toUpperCase().trim();
  const today = getNairobiToday();

  if (preset === 'TODAY') {
    const s = formatLocalYmd(today);
    return { startDate: s, endDate: s, preset };
  }
  if (preset === 'YESTERDAY') {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    const s = formatLocalYmd(y);
    return { startDate: s, endDate: s, preset };
  }
  if (preset === 'THIS_WEEK') {
    const day = today.getDay();
    const diff = day === 0 ? 6 : day - 1; // Monday start
    const start = new Date(today);
    start.setDate(today.getDate() - diff);
    return { startDate: formatLocalYmd(start), endDate: formatLocalYmd(today), preset };
  }
  if (preset === 'THIS_MONTH') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { startDate: formatLocalYmd(start), endDate: formatLocalYmd(today), preset };
  }
  if (preset === 'PAST_7_DAYS') {
    const start = new Date(today);
    start.setDate(today.getDate() - 6);
    return { startDate: formatLocalYmd(start), endDate: formatLocalYmd(today), preset };
  }
  if (preset === 'PAST_30_DAYS') {
    const start = new Date(today);
    start.setDate(today.getDate() - 29);
    return { startDate: formatLocalYmd(start), endDate: formatLocalYmd(today), preset };
  }

  const todayStr = formatLocalYmd(today);
  const startDate = String(req.query.startDate || todayStr).slice(0, 10);
  const endDate = String(req.query.endDate || todayStr).slice(0, 10);
  return { startDate, endDate, preset: 'CUSTOM' };
}

export const getSalesOverview = async (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.auth?.tenantId || req.user?.tenantId;
    if (!tenantId) {
      return res.status(401).json({ success: false, message: 'Unauthorized: missing tenant context' });
    }

    const { startDate, endDate, preset } = resolveDateRange(req);
    const branchId = String(req.query.branchId || 'ALL').trim();
    const hasBranch = branchId !== 'ALL' && UUID_REGEX.test(branchId);

    // Compare in Africa/Nairobi local date so EAT orders never fall outside the selected day
    const dateFilter = sql`
      (o.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Nairobi')::date >= ${startDate}::date
      AND (o.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Nairobi')::date <= ${endDate}::date
    `;

    const [
      branchesRes,
      kpiRes,
      trendRes,
      branchRankRes,
      tenderRes,
      categoryRes,
      topProductsRes,
    ] = await Promise.all([
      // 1. All tenant branches for selector
      db.execute(sql`
        SELECT id, name
        FROM branches
        WHERE tenant_id = ${tenantId}
        ORDER BY name ASC
      `),

      // 2. Summary KPIs
      db.execute(sql`
        SELECT
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided') THEN o.total ELSE 0 END), 0)::float AS "grossSales",
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided') THEN o.subtotal ELSE 0 END), 0)::float AS "netSales",
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided') THEN o.tax ELSE 0 END), 0)::float AS "totalTax",
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(o.status, 'completed')) IN ('cancelled', 'refunded', 'voided') THEN ABS(o.total) ELSE 0 END), 0)::float AS "voidedAmount",
          COUNT(*) FILTER (WHERE LOWER(COALESCE(o.status, 'completed')) IN ('cancelled', 'refunded', 'voided'))::int AS "voidedCount",
          COUNT(*) FILTER (WHERE LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided'))::int AS "fulfilledOrders",
          COUNT(*)::int AS "totalOrders",
          COUNT(DISTINCT o.branch_id)::int AS "activeBranches"
        FROM orders o
        WHERE o.tenant_id = ${tenantId}
          AND ${dateFilter}
          ${hasBranch ? sql`AND o.branch_id = ${branchId}` : sql``}
      `),

      // 3. Daily trend & periodic timeline
      db.execute(sql`
        SELECT
          TO_CHAR((o.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Nairobi')::date, 'YYYY-MM-DD') AS period,
          COUNT(*) FILTER (WHERE LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided'))::int AS "orderVolume",
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided') THEN o.subtotal ELSE 0 END), 0)::float AS "netSales",
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided') THEN o.tax ELSE 0 END), 0)::float AS "statutoryTax",
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided') THEN o.total ELSE 0 END), 0)::float AS "grossCollections"
        FROM orders o
        WHERE o.tenant_id = ${tenantId}
          AND ${dateFilter}
          ${hasBranch ? sql`AND o.branch_id = ${branchId}` : sql``}
        GROUP BY (o.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Nairobi')::date
        ORDER BY (o.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Nairobi')::date ASC
      `),

      // 4. Top Branches by Sales
      db.execute(sql`
        SELECT
          COALESCE(b.name, 'Main Branch') AS "branchName",
          COUNT(o.id)::int AS "orderCount",
          COALESCE(SUM(o.total), 0)::float AS revenue
        FROM orders o
        LEFT JOIN branches b ON b.id = o.branch_id AND b.tenant_id = o.tenant_id
        WHERE o.tenant_id = ${tenantId}
          AND LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided')
          AND ${dateFilter}
          ${hasBranch ? sql`AND o.branch_id = ${branchId}` : sql``}
        GROUP BY b.name
        ORDER BY revenue DESC
        LIMIT 8
      `),

      // 5. Sales by Payment Method
      db.execute(sql`
        SELECT
          UPPER(COALESCE(NULLIF(TRIM(o.payment_method), ''), 'CASH')) AS method,
          COUNT(*)::int AS count,
          COALESCE(SUM(o.total), 0)::float AS total
        FROM orders o
        WHERE o.tenant_id = ${tenantId}
          AND LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided')
          AND ${dateFilter}
          ${hasBranch ? sql`AND o.branch_id = ${branchId}` : sql``}
        GROUP BY UPPER(COALESCE(NULLIF(TRIM(o.payment_method), ''), 'CASH'))
        ORDER BY total DESC
      `),

      // 6. Sales by Product Category
      db.execute(sql`
        SELECT
          COALESCE(NULLIF(TRIM(c.name), ''), 'General Merchandise') AS category,
          COALESCE(SUM(oi.quantity), 0)::int AS "unitsSold",
          COALESCE(SUM(oi.subtotal), 0)::float AS revenue
        FROM order_items oi
        INNER JOIN orders o ON o.id = oi.order_id
        LEFT JOIN products p ON p.id = oi.product_id AND p.tenant_id = o.tenant_id
        LEFT JOIN categories c ON c.id = p.category_id AND c.tenant_id = o.tenant_id
        WHERE o.tenant_id = ${tenantId}
          AND LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided')
          AND ${dateFilter}
          ${hasBranch ? sql`AND o.branch_id = ${branchId}` : sql``}
        GROUP BY COALESCE(NULLIF(TRIM(c.name), ''), 'General Merchandise')
        ORDER BY revenue DESC
        LIMIT 8
      `),

      // 7. Top Product Sales Velocity
      db.execute(sql`
        SELECT
          COALESCE(p.name, 'SKU Item') AS "itemName",
          COALESCE(p.sku, '') AS sku,
          COALESCE(SUM(oi.quantity), 0)::int AS "unitsSold",
          COALESCE(SUM(oi.subtotal), 0)::float AS "grossRevenue"
        FROM order_items oi
        INNER JOIN orders o ON o.id = oi.order_id
        LEFT JOIN products p ON p.id = oi.product_id AND p.tenant_id = o.tenant_id
        WHERE o.tenant_id = ${tenantId}
          AND LOWER(COALESCE(o.status, 'completed')) NOT IN ('cancelled', 'refunded', 'voided')
          AND ${dateFilter}
          ${hasBranch ? sql`AND o.branch_id = ${branchId}` : sql``}
        GROUP BY p.id, p.name, p.sku
        ORDER BY "grossRevenue" DESC
        LIMIT 15
      `),
    ]);

    const kpi = rowsOf(kpiRes)[0] || {
      grossSales: 0,
      netSales: 0,
      totalTax: 0,
      voidedAmount: 0,
      voidedCount: 0,
      fulfilledOrders: 0,
      totalOrders: 0,
      activeBranches: 0,
    };

    const avgOrderValue =
      kpi.fulfilledOrders > 0 ? Number((kpi.grossSales / kpi.fulfilledOrders).toFixed(2)) : 0;
    const avgSalesByBranch =
      kpi.activeBranches > 0 ? Number((kpi.grossSales / kpi.activeBranches).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      data: {
        range: { preset, startDate, endDate },
        branches: rowsOf(branchesRes),
        kpis: {
          ...kpi,
          avgOrderValue,
          avgSalesByBranch,
        },
        trend: rowsOf(trendRes),
        topBranches: rowsOf(branchRankRes),
        paymentMix: rowsOf(tenderRes),
        categorySales: rowsOf(categoryRes),
        topProducts: rowsOf(topProductsRes),
      },
    });
  } catch (error: any) {
    console.error('[REPORTS SALES OVERVIEW ERROR]', error);
    return res.status(500).json({
      success: false,
      message: error?.cause?.message || error?.message || 'Failed to load sales overview',
    });
  }
};

export const exportTransactions = async (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.auth?.tenantId || req.user?.tenantId;
    if (!tenantId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { startDate, endDate } = resolveDateRange(req);
    const branchId = String(req.query.branchId || 'ALL').trim();
    const hasBranch = branchId !== 'ALL' && UUID_REGEX.test(branchId);

    const result = await db.execute(sql`
      SELECT o.order_number AS "orderNum",
             TO_CHAR(o.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Nairobi', 'YYYY-MM-DD HH24:MI') AS date,
             COALESCE(b.name, 'Main Branch') AS branch,
             COALESCE(NULLIF(TRIM(o.customer_name), ''), c.name, 'Walk-in Customer') AS customer,
             UPPER(COALESCE(o.payment_method, 'CASH')) AS method,
             UPPER(COALESCE(o.status, 'COMPLETED')) AS status,
             COALESCE(o.subtotal, 0)::float AS subtotal,
             COALESCE(o.tax, 0)::float AS tax,
             COALESCE(o.total, 0)::float AS total
      FROM orders o
      LEFT JOIN branches b ON b.id = o.branch_id AND b.tenant_id = o.tenant_id
      LEFT JOIN customers c ON c.id = o.customer_id AND c.tenant_id = o.tenant_id
      WHERE o.tenant_id = ${tenantId}
        AND (o.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Nairobi')::date >= ${startDate}::date
        AND (o.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Nairobi')::date <= ${endDate}::date
        ${hasBranch ? sql`AND o.branch_id = ${branchId}` : sql``}
      ORDER BY o.created_at DESC
    `);

    const rows = rowsOf(result);
    const headers = [
      'Order Number',
      'Date',
      'Branch',
      'Customer',
      'Tender',
      'Status',
      'Net Sales (KES)',
      'VAT (KES)',
      'Total (KES)',
    ];
    const csvLines = [
      headers.join(','),
      ...rows.map((r: any) =>
        [
          r.orderNum,
          r.date,
          r.branch,
          r.customer,
          r.method,
          r.status,
          Number(r.subtotal || 0).toFixed(2),
          Number(r.tax || 0).toFixed(2),
          Number(r.total || 0).toFixed(2),
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=SokoPoint-Sales-${startDate}-to-${endDate}.csv`
    );
    return res.status(200).send(csvLines);
  } catch (error: any) {
    console.error('[REPORTS EXPORT ERROR]', error);
    return res.status(500).json({
      success: false,
      message: error?.cause?.message || error?.message || 'Failed to export sales report',
    });
  }
};