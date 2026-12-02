import { Request, Response } from 'express';
import { db } from '../../db';
import { products } from '../../db/schema';
import { eq, and, inArray, sql } from 'drizzle-orm';

type AuthRequest = Request & {
  auth?: { tenantId?: string; userId?: string; email?: string; role?: string };
  user?: { tenantId?: string; userId?: string; email?: string; role?: string };
};

const rowsOf = (result: any): any[] => (Array.isArray(result) ? result : result?.rows || []);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let transfersSchemaPromise: Promise<void> | null = null;

async function ensureTransfersSchema(): Promise<void> {
  if (!transfersSchemaPromise) {
    transfersSchemaPromise = (async () => {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS fleet_vehicles (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
          plate_number VARCHAR(40) NOT NULL,
          make_model VARCHAR(120) NOT NULL,
          category VARCHAR(50) NOT NULL DEFAULT 'BOX_TRUCK',
          base_depot VARCHAR(150) NOT NULL DEFAULT 'Main Branch',
          driver_name VARCHAR(150) NOT NULL,
          driver_phone VARCHAR(50) NOT NULL,
          max_payload_kg INTEGER NOT NULL DEFAULT 1500,
          is_reefer BOOLEAN NOT NULL DEFAULT FALSE,
          status VARCHAR(40) NOT NULL DEFAULT 'STANDBY',
          created_at TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        )
      `);

      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS branch_transfers (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
          reference VARCHAR(60) NOT NULL,
          source_branch VARCHAR(255) NOT NULL,
          destination_branch VARCHAR(255) NOT NULL,
          status VARCHAR(40) NOT NULL DEFAULT 'PENDING',
          vehicle_id UUID,
          vehicle_plate VARCHAR(40),
          driver_name VARCHAR(150),
          driver_phone VARCHAR(50),
          total_valuation NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
          shrinkage_value NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
          requested_by VARCHAR(150),
          remarks TEXT,
          created_at TIMESTAMP NOT NULL DEFAULT NOW(),
          dispatched_at TIMESTAMP,
          received_at TIMESTAMP
        )
      `);

      // Ensure multi-item STO columns exist if branch_transfers was created by an older migration
      await db.execute(sql`
        ALTER TABLE branch_transfers
          ADD COLUMN IF NOT EXISTS vehicle_id UUID,
          ADD COLUMN IF NOT EXISTS vehicle_plate VARCHAR(40),
          ADD COLUMN IF NOT EXISTS driver_name VARCHAR(150),
          ADD COLUMN IF NOT EXISTS driver_phone VARCHAR(50),
          ADD COLUMN IF NOT EXISTS total_valuation NUMERIC(12, 2) DEFAULT 0.00,
          ADD COLUMN IF NOT EXISTS shrinkage_value NUMERIC(12, 2) DEFAULT 0.00,
          ADD COLUMN IF NOT EXISTS dispatched_at TIMESTAMP,
          ADD COLUMN IF NOT EXISTS received_at TIMESTAMP
      `);

      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS branch_transfer_items (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
          transfer_id UUID NOT NULL REFERENCES branch_transfers(id) ON DELETE CASCADE,
          product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
          quantity_requested INTEGER NOT NULL,
          quantity_received INTEGER NOT NULL DEFAULT 0,
          unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
          line_valuation NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
          shrinkage_qty INTEGER NOT NULL DEFAULT 0,
          shrinkage_value NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        )
      `);

      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS stock_movements (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
          product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          reference VARCHAR(80),
          type VARCHAR(50) NOT NULL,
          quantity_change INTEGER NOT NULL,
          operator_name VARCHAR(150),
          notes TEXT,
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        )
      `);
    })().catch((err) => {
      transfersSchemaPromise = null;
      throw err;
    });
  }
  return transfersSchemaPromise;
}

export class TransfersController {
  // GET /api/v1/inventory/transfers
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res.status(401).json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      await ensureTransfersSchema();

      const [transfersRes, itemsRes] = await Promise.all([
        db.execute(sql`
          SELECT t.id,
                 t.reference,
                 t.source_branch AS "sourceBranch",
                 t.destination_branch AS "destinationBranch",
                 t.status,
                 t.vehicle_id AS "vehicleId",
                 t.vehicle_plate AS "vehiclePlate",
                 t.driver_name AS "driverName",
                 t.driver_phone AS "driverPhone",
                 COALESCE(t.total_valuation, 0)::float AS "totalValuation",
                 COALESCE(t.shrinkage_value, 0)::float AS "shrinkageValue",
                 t.requested_by AS "requestedBy",
                 t.remarks,
                 t.created_at AS "createdAt",
                 t.dispatched_at AS "dispatchedAt",
                 t.received_at AS "receivedAt"
          FROM branch_transfers t
          WHERE t.tenant_id = ${tenantId}
          ORDER BY t.created_at DESC
          LIMIT 250
        `),
        db.execute(sql`
          SELECT i.id,
                 i.transfer_id AS "transferId",
                 i.product_id AS "productId",
                 i.quantity_requested::int AS "quantityRequested",
                 i.quantity_received::int AS "quantityReceived",
                 COALESCE(i.unit_cost, 0)::float AS "unitCost",
                 COALESCE(i.line_valuation, 0)::float AS "lineValuation",
                 COALESCE(i.shrinkage_qty, 0)::int AS "shrinkageQty",
                 COALESCE(i.shrinkage_value, 0)::float AS "shrinkageValue",
                 p.name AS "productName",
                 COALESCE(p.sku, 'N/A') AS "sku"
          FROM branch_transfer_items i
          INNER JOIN products p ON p.id = i.product_id AND p.tenant_id = i.tenant_id
          WHERE i.tenant_id = ${tenantId}
        `),
      ]);

      const transfers = rowsOf(transfersRes);
      const itemsByTransfer = new Map<string, any[]>();
      for (const item of rowsOf(itemsRes)) {
        const list = itemsByTransfer.get(item.transferId) || [];
        list.push(item);
        itemsByTransfer.set(item.transferId, list);
      }

      const enriched = transfers.map((t: any) => ({
        ...t,
        items: itemsByTransfer.get(t.id) || [],
      }));

      const inTransit = enriched.filter((t: any) => t.status === 'IN_TRANSIT' || t.status === 'DISPATCHED');
      const pending = enriched.filter((t: any) => t.status === 'PENDING');
      const inTransitValuation = inTransit.reduce(
        (sum: number, t: any) => sum + Number(t.totalValuation || 0),
        0
      );

      return res.status(200).json({
        success: true,
        data: {
          kpis: {
            inTransitValuation,
            activeShipments: inTransit.length,
            pendingCount: pending.length,
            totalConsignments: enriched.length,
          },
          transfers: enriched,
        },
      });
    } catch (error: any) {
      console.error('[TRANSFERS GET ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to load stock transport orders',
      });
    }
  }

  // POST /api/v1/inventory/transfers (Create multi-item STO)
  static async create(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) return res.status(401).json({ success: false, message: 'Unauthorized' });

      await ensureTransfersSchema();

      const { sourceBranch, destinationBranch, remarks = '', items = [] } = req.body || {};
      if (!sourceBranch || !destinationBranch || sourceBranch === destinationBranch) {
        return res
          .status(400)
          .json({ success: false, message: 'Select distinct source and destination branches.' });
      }
      if (!Array.isArray(items) || items.length === 0) {
        return res
          .status(400)
          .json({ success: false, message: 'Add at least one product to the transfer order.' });
      }

      const productIds = Array.from(
        new Set(items.map((i: any) => String(i.productId || '')).filter((id) => UUID_REGEX.test(id)))
      );
      if (productIds.length === 0) {
        return res.status(400).json({ success: false, message: 'Select valid products from your catalog.' });
      }

      const dbProducts = await db
        .select()
        .from(products)
        .where(and(eq(products.tenantId, tenantId), inArray(products.id, productIds)));

      const prodMap = new Map(dbProducts.map((p) => [p.id, p]));
      const operator = req.auth?.email || req.user?.email || 'Admin';
      const ref = `STO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      let totalValuation = 0;
      const pricedItems = items.map((line: any) => {
        const prod = prodMap.get(String(line.productId));
        if (!prod) throw new Error(`Product ${line.productId} not found in tenant catalog`);
        const qty = Math.max(1, parseInt(String(line.quantity), 10) || 1);
        const unitCost = Number(prod.costPrice ?? prod.sellingPrice ?? 0);
        const lineValuation = unitCost * qty;
        totalValuation += lineValuation;
        return { productId: prod.id, qty, unitCost, lineValuation };
      });

      const created = await db.transaction(async (tx) => {
        const insertRes = await tx.execute(sql`
          INSERT INTO branch_transfers (
            tenant_id, reference, source_branch, destination_branch,
            status, total_valuation, shrinkage_value, requested_by, remarks
          )
          VALUES (
            ${tenantId}, ${ref}, ${String(sourceBranch).trim()}, ${String(destinationBranch).trim()},
            'PENDING', ${totalValuation.toFixed(2)}, 0.00, ${operator}, ${String(remarks || '').trim()}
          )
          RETURNING id, reference, status, total_valuation::float AS "totalValuation"
        `);

        const sto = rowsOf(insertRes)[0];

        for (const line of pricedItems) {
          await tx.execute(sql`
            INSERT INTO branch_transfer_items (
              tenant_id, transfer_id, product_id, quantity_requested,
              quantity_received, unit_cost, line_valuation
            )
            VALUES (
              ${tenantId}, ${sto.id}, ${line.productId}, ${line.qty},
              0, ${line.unitCost.toFixed(2)}, ${line.lineValuation.toFixed(2)}
            )
          `);

          await tx.execute(sql`
            INSERT INTO stock_movements (tenant_id, product_id, reference, type, quantity_change, operator_name, notes)
            VALUES (${tenantId}, ${line.productId}, ${ref}, 'TRANSFER', ${-line.qty}, ${operator}, ${`STO ${sourceBranch} -> ${destinationBranch}`})
          `);
        }

        return sto;
      });

      return res.status(201).json({ success: true, data: created });
    } catch (error: any) {
      console.error('[TRANSFERS CREATE ERROR]', error);
      return res.status(400).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to create transfer order',
      });
    }
  }

  // PATCH /api/v1/inventory/transfers/:id/dispatch
  static async dispatch(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) return res.status(401).json({ success: false, message: 'Unauthorized' });

      const transferId = String(req.params.id || '').trim();
      if (!UUID_REGEX.test(transferId)) {
        return res.status(400).json({ success: false, message: 'Invalid transfer ID' });
      }

      await ensureTransfersSchema();

      const rawVehicleId = req.body?.vehicleId ? String(req.body.vehicleId).trim() : null;
      const vehicleId = rawVehicleId && UUID_REGEX.test(rawVehicleId) ? rawVehicleId : null;

      let vehiclePlate: string | null = null;
      let driverName: string | null = null;
      let driverPhone: string | null = null;

      if (vehicleId) {
        const vRes = await db.execute(sql`
          SELECT id, plate_number AS "plateNumber", driver_name AS "driverName", driver_phone AS "driverPhone"
          FROM fleet_vehicles
          WHERE id = ${vehicleId} AND tenant_id = ${tenantId}
          LIMIT 1
        `);
        const vehicle = rowsOf(vRes)[0];
        if (vehicle) {
          vehiclePlate = vehicle.plateNumber;
          driverName = vehicle.driverName;
          driverPhone = vehicle.driverPhone;

          await db.execute(sql`
            UPDATE fleet_vehicles SET status = 'EN_ROUTE', updated_at = NOW()
            WHERE id = ${vehicle.id} AND tenant_id = ${tenantId}
          `);
        }
      }

      const updateRes = await db.execute(sql`
        UPDATE branch_transfers
        SET status = 'IN_TRANSIT',
            vehicle_id = ${vehicleId},
            vehicle_plate = ${vehiclePlate},
            driver_name = ${driverName},
            driver_phone = ${driverPhone},
            dispatched_at = NOW()
        WHERE id = ${transferId} AND tenant_id = ${tenantId}
        RETURNING id, reference, status
      `);

      const updated = rowsOf(updateRes)[0];
      if (!updated) return res.status(404).json({ success: false, message: 'Transfer order not found' });

      return res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
      console.error('[TRANSFERS DISPATCH ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to dispatch consignment',
      });
    }
  }

  // PATCH /api/v1/inventory/transfers/:id/receive
  static async receive(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) return res.status(401).json({ success: false, message: 'Unauthorized' });

      const transferId = String(req.params.id || '').trim();
      if (!UUID_REGEX.test(transferId)) {
        return res.status(400).json({ success: false, message: 'Invalid transfer ID' });
      }

      await ensureTransfersSchema();

      const { items = [] } = req.body || {};
      const operator = req.auth?.email || req.user?.email || 'Admin';

      const tRes = await db.execute(sql`
        SELECT id, reference, vehicle_id AS "vehicleId"
        FROM branch_transfers
        WHERE id = ${transferId} AND tenant_id = ${tenantId}
        LIMIT 1
      `);
      const transfer = rowsOf(tRes)[0];
      if (!transfer) return res.status(404).json({ success: false, message: 'Transfer order not found' });

      const dbItemsRes = await db.execute(sql`
        SELECT id, product_id AS "productId", quantity_requested AS "quantityRequested", unit_cost::float AS "unitCost"
        FROM branch_transfer_items
        WHERE transfer_id = ${transferId} AND tenant_id = ${tenantId}
      `);
      const dbItems = rowsOf(dbItemsRes);
      const receivedMap = new Map(
        items.map((i: any) => [String(i.id), Math.max(0, Number(i.quantityReceived ?? 0))])
      );

      let totalShrinkage = 0;

      await db.transaction(async (tx) => {
        for (const line of dbItems) {
          const qtyReq = Number(line.quantityRequested);
          const qtyRec = receivedMap.has(line.id) ? Number(receivedMap.get(line.id)) : qtyReq;
          const shrinkQty = Math.max(0, qtyReq - qtyRec);
          const shrinkVal = shrinkQty * Number(line.unitCost);
          totalShrinkage += shrinkVal;

          await tx.execute(sql`
            UPDATE branch_transfer_items
            SET quantity_received = ${qtyRec},
                shrinkage_qty = ${shrinkQty},
                shrinkage_value = ${shrinkVal.toFixed(2)}
            WHERE id = ${line.id} AND tenant_id = ${tenantId}
          `);

          if (shrinkQty > 0) {
            await tx.execute(sql`
              INSERT INTO stock_movements (tenant_id, product_id, reference, type, quantity_change, operator_name, notes)
              VALUES (${tenantId}, ${line.productId}, ${transfer.reference}, 'WASTAGE', ${-shrinkQty}, ${operator}, 'In-transit shrinkage write-off')
            `);
          }
        }

        const finalStatus = totalShrinkage > 0 ? 'SHRINKAGE_CLAIM' : 'RECEIVED';

        await tx.execute(sql`
          UPDATE branch_transfers
          SET status = ${finalStatus},
              shrinkage_value = ${totalShrinkage.toFixed(2)},
              received_at = NOW()
          WHERE id = ${transferId} AND tenant_id = ${tenantId}
        `);

        if (transfer.vehicleId) {
          await tx.execute(sql`
            UPDATE fleet_vehicles SET status = 'STANDBY', updated_at = NOW()
            WHERE id = ${transfer.vehicleId} AND tenant_id = ${tenantId}
          `);
        }
      });

      return res.status(200).json({ success: true, message: 'Consignment received & stored.' });
    } catch (error: any) {
      console.error('[TRANSFERS RECEIVE ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to confirm receipt',
      });
    }
  }

  // GET /api/v1/inventory/transfers/fleet
  static async getFleet(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) return res.status(401).json({ success: false, message: 'Unauthorized' });

      await ensureTransfersSchema();

      const [vehiclesRes, activeRes] = await Promise.all([
        db.execute(sql`
          SELECT id,
                 plate_number AS "plateNumber",
                 make_model AS "makeModel",
                 category,
                 base_depot AS "baseDepot",
                 driver_name AS "driverName",
                 driver_phone AS "driverPhone",
                 max_payload_kg AS "maxPayloadKg",
                 is_reefer AS "isReefer",
                 status,
                 created_at AS "createdAt"
          FROM fleet_vehicles
          WHERE tenant_id = ${tenantId}
          ORDER BY created_at DESC
        `),
        db.execute(sql`
          SELECT id,
                 reference,
                 source_branch AS "sourceBranch",
                 destination_branch AS "destinationBranch",
                 vehicle_plate AS "vehiclePlate",
                 driver_name AS "driverName",
                 driver_phone AS "driverPhone",
                 status
          FROM branch_transfers
          WHERE tenant_id = ${tenantId} AND status IN ('IN_TRANSIT', 'DISPATCHED')
          ORDER BY dispatched_at DESC
        `),
      ]);

      const vehicles = rowsOf(vehiclesRes);
      const activeConsignments = rowsOf(activeRes);

      return res.status(200).json({
        success: true,
        data: {
          kpis: {
            totalAssets: vehicles.length,
            standbyCount: vehicles.filter((v: any) => v.status === 'STANDBY').length,
            enRouteCount: activeConsignments.length,
            reeferCount: vehicles.filter((v: any) => v.isReefer).length,
            workshopCount: vehicles.filter((v: any) => v.status === 'WORKSHOP').length,
          },
          vehicles,
          activeConsignments,
        },
      });
    } catch (error: any) {
      console.error('[FLEET GET ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to load fleet console',
      });
    }
  }

  // POST /api/v1/inventory/transfers/fleet
  static async createVehicle(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) return res.status(401).json({ success: false, message: 'Unauthorized' });

      await ensureTransfersSchema();

      const {
        plateNumber,
        makeModel,
        category = 'BOX_TRUCK',
        baseDepot = 'Main Branch',
        driverName,
        driverPhone,
        maxPayloadKg = 1500,
        isReefer = false,
      } = req.body || {};

      if (!plateNumber || !makeModel || !driverName || !driverPhone) {
        return res.status(400).json({
          success: false,
          message: 'Plate number, make/model, driver name, and phone are required.',
        });
      }

      const insertRes = await db.execute(sql`
        INSERT INTO fleet_vehicles (
          tenant_id, plate_number, make_model, category, base_depot,
          driver_name, driver_phone, max_payload_kg, is_reefer, status
        )
        VALUES (
          ${tenantId}, ${String(plateNumber).trim().toUpperCase()}, ${String(makeModel).trim()},
          ${category}, ${baseDepot}, ${String(driverName).trim()}, ${String(driverPhone).trim()},
          ${Number(maxPayloadKg) || 1500}, ${Boolean(isReefer)}, 'STANDBY'
        )
        RETURNING id, plate_number AS "plateNumber", status
      `);

      return res.status(201).json({ success: true, data: rowsOf(insertRes)[0] });
    } catch (error: any) {
      console.error('[FLEET CREATE ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to register fleet vehicle',
      });
    }
  }
}