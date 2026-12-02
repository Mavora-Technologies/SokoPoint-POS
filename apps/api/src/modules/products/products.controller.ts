import { Request, Response } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import { db } from '../../db';
import { products, categories } from '../../db/schema';
import { eq, and, sql } from 'drizzle-orm';

type UploadedFile = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

type AuthRequest = Request & {
  auth?: { tenantId?: string; userId?: string; branchId?: string | null; role?: string };
  user?: { tenantId?: string; userId?: string; branchId?: string | null; role?: string };
  file?: UploadedFile;
};

const rowsOf = (result: any): any[] => (Array.isArray(result) ? result : result?.rows || []);
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let productSchemaReady: Promise<void> | null = null;

async function ensureProductColumns(): Promise<void> {
  if (!productSchemaReady) {
    productSchemaReady = (async () => {
      await db.execute(sql`
        ALTER TABLE products
          ADD COLUMN IF NOT EXISTS image_url TEXT,
          ADD COLUMN IF NOT EXISTS unit VARCHAR(50) DEFAULT 'pcs'
      `);
    })().catch((err) => {
      productSchemaReady = null;
      throw err;
    });
  }
  return productSchemaReady;
}

function configureCloudinary(): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (cloudName && apiKey && apiSecret) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    return true;
  }
  return false;
}

async function uploadProductImage(
  file: UploadedFile | undefined,
  tenantId: string
): Promise<string | null> {
  if (!file || !file.buffer) return null;
  const base64Data = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;

  if (configureCloudinary()) {
    const result = await cloudinary.uploader.upload(base64Data, {
      folder: `sokopoint/tenants/${tenantId}/products`,
      public_id: `prod-${Date.now()}`,
      resource_type: 'image',
      overwrite: true,
    });
    return result.secure_url;
  }
  return base64Data;
}

// Resolve or auto-create a tenant-scoped category by UUID or name
async function resolveCategoryId(
  tenantId: string,
  categoryId?: string | null,
  categoryName?: string | null
): Promise<string | null> {
  const rawId = String(categoryId || '').trim();
  if (rawId && UUID_REGEX.test(rawId)) {
    const existing = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.id, rawId), eq(categories.tenantId, tenantId)))
      .limit(1);
    if (existing[0]?.id) return existing[0].id;
  }

  const cleanName = String(categoryName || '').trim();
  if (!cleanName) return null;

  const foundRes = await db.execute(sql`
    SELECT id FROM categories
    WHERE tenant_id = ${tenantId} AND LOWER(TRIM(name)) = LOWER(${cleanName})
    LIMIT 1
  `);
  const found = rowsOf(foundRes)[0];
  if (found?.id) return String(found.id);

  const [created] = await db
    .insert(categories)
    .values({
      tenantId,
      name: cleanName,
      isActive: true,
    })
    .returning({ id: categories.id });

  return created?.id || null;
}

export class ProductsController {
  // GET /api/v1/products?status=ACTIVE|ARCHIVED
  static async getProducts(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      await ensureProductColumns();

      const statusParam = String(req.query.status || 'ACTIVE').toUpperCase().trim();
      const wantActive = statusParam !== 'ARCHIVED';

      const [productsRes, categoriesRes] = await Promise.all([
        db.execute(sql`
          SELECT p.id,
                 p.tenant_id AS "tenantId",
                 p.category_id AS "categoryId",
                 COALESCE(NULLIF(TRIM(c.name), ''), '') AS category,
                 p.name,
                 COALESCE(p.description, '') AS description,
                 COALESCE(p.sku, '') AS sku,
                 COALESCE(p.barcode, '') AS barcode,
                 COALESCE(p.cost_price, 0)::float AS "costPrice",
                 COALESCE(p.selling_price, 0)::float AS "sellingPrice",
                 COALESCE(p.selling_price, 0)::float AS price,
                 COALESCE(p.tax_rate, 16)::float AS "taxRate",
                 COALESCE(p.reorder_level, 0)::int AS stock,
                 COALESCE(p.reorder_level, 0)::int AS "reorderLevel",
                 COALESCE(p.minimum_stock, 0)::int AS "minimumStock",
                 COALESCE(NULLIF(TRIM(p.unit), ''), 'pcs') AS unit,
                 COALESCE(p.image_url, '') AS "imageUrl",
                 p.is_active AS "isActive",
                 CASE WHEN p.is_active THEN 'ACTIVE' ELSE 'ARCHIVED' END AS status,
                 p.created_at AS "createdAt",
                 p.updated_at AS "updatedAt"
          FROM products p
          LEFT JOIN categories c ON c.id = p.category_id AND c.tenant_id = p.tenant_id
          WHERE p.tenant_id = ${tenantId}
            AND p.is_active = ${wantActive}
          ORDER BY p.created_at DESC
        `),
        db.execute(sql`
          SELECT id, name
          FROM categories
          WHERE tenant_id = ${tenantId} AND is_active = TRUE
          ORDER BY name ASC
        `),
      ]);

      return res.status(200).json({
        success: true,
        data: rowsOf(productsRes),
        categories: rowsOf(categoriesRes),
      });
    } catch (error: any) {
      console.error('[PRODUCTS GET ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to load products',
      });
    }
  }

  // POST /api/v1/products
  static async createProduct(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      await ensureProductColumns();

      const body = req.body || {};
      const name = String(body.name || '').trim();
      const rawSelling = body.sellingPrice ?? body.price;
      const sellingPrice = Number(rawSelling);
      const costPrice = Number(body.costPrice ?? 0);
      const stock = Math.max(0, Math.round(Number(body.stock ?? body.reorderLevel ?? 0) || 0));
      const minimumStock = Math.max(0, Math.round(Number(body.minimumStock ?? 5) || 0));
      const taxRate = Number(body.taxRate ?? 16);

      if (!name) {
        return res.status(400).json({ success: false, message: 'Product name is required.' });
      }
      if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
        return res.status(400).json({ success: false, message: 'Enter a valid selling price.' });
      }

      const resolvedCategoryId = await resolveCategoryId(
        tenantId,
        body.categoryId,
        body.category || body.newCategory
      );

      const uploadedUrl = await uploadProductImage(req.file, tenantId);
      const finalImageUrl = uploadedUrl || (body.imageUrl ? String(body.imageUrl).trim() : null);

      const [created] = await db
        .insert(products)
        .values({
          tenantId,
          categoryId: resolvedCategoryId,
          name,
          description: body.description ? String(body.description).trim() : null,
          sku: body.sku ? String(body.sku).trim().toUpperCase() : null,
          barcode: body.barcode ? String(body.barcode).trim() : null,
          costPrice: (Number.isFinite(costPrice) && costPrice >= 0 ? costPrice : 0).toFixed(2),
          sellingPrice: sellingPrice.toFixed(2),
          taxRate: (Number.isFinite(taxRate) ? taxRate : 16).toFixed(2),
          minimumStock,
          reorderLevel: stock,
          isActive: true,
        })
        .returning();

      const unitVal = String(body.unit || 'pcs').trim() || 'pcs';
      await db.execute(sql`
        UPDATE products
        SET image_url = ${finalImageUrl},
            unit = ${unitVal}
        WHERE id = ${created.id} AND tenant_id = ${tenantId}
      `);

      const catRes = resolvedCategoryId
        ? await db
            .select({ name: categories.name })
            .from(categories)
            .where(eq(categories.id, resolvedCategoryId))
            .limit(1)
        : [];

      return res.status(201).json({
        success: true,
        message: 'Product added to catalog.',
        data: {
          ...created,
          category: catRes[0]?.name || '',
          price: Number(created.sellingPrice),
          sellingPrice: Number(created.sellingPrice),
          costPrice: Number(created.costPrice),
          stock,
          minimumStock,
          unit: unitVal,
          imageUrl: finalImageUrl || '',
          status: 'ACTIVE',
        },
      });
    } catch (error: any) {
      console.error('[PRODUCTS POST ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to create product',
      });
    }
  }

  // PUT /api/v1/products/:id
  static async updateProduct(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const productId = String(req.params.id || '').trim();
      if (!UUID_REGEX.test(productId)) {
        return res.status(400).json({ success: false, message: 'Invalid product ID.' });
      }

      await ensureProductColumns();

      const [existing] = await db
        .select()
        .from(products)
        .where(and(eq(products.id, productId), eq(products.tenantId, tenantId)))
        .limit(1);

      if (!existing) {
        return res.status(404).json({ success: false, message: 'Product not found in tenant catalog.' });
      }

      const body = req.body || {};

      // Fast-path restore / archive toggle
      if (body.status && Object.keys(body).length === 1 && !req.file) {
        const nextActive = String(body.status).toUpperCase() !== 'ARCHIVED';
        await db
          .update(products)
          .set({ isActive: nextActive, updatedAt: new Date() })
          .where(and(eq(products.id, productId), eq(products.tenantId, tenantId)));

        return res.status(200).json({
          success: true,
          message: nextActive ? 'Product restored to active catalog.' : 'Product archived.',
          data: { id: productId, isActive: nextActive, status: nextActive ? 'ACTIVE' : 'ARCHIVED' },
        });
      }

      const nextName = body.name !== undefined ? String(body.name).trim() : existing.name;
      const nextSelling =
        body.sellingPrice !== undefined || body.price !== undefined
          ? Number(body.sellingPrice ?? body.price)
          : Number(existing.sellingPrice);
      const nextCost =
        body.costPrice !== undefined ? Number(body.costPrice) : Number(existing.costPrice);
      const nextStock =
        body.stock !== undefined || body.reorderLevel !== undefined
          ? Math.max(0, Math.round(Number(body.stock ?? body.reorderLevel)))
          : Number(existing.reorderLevel ?? 0);
      const nextMinStock =
        body.minimumStock !== undefined
          ? Math.max(0, Math.round(Number(body.minimumStock)))
          : Number(existing.minimumStock ?? 0);

      let nextCategoryId = existing.categoryId;
      if (body.categoryId !== undefined || body.category !== undefined || body.newCategory !== undefined) {
        nextCategoryId = await resolveCategoryId(
          tenantId,
          body.categoryId,
          body.category || body.newCategory
        );
      }

      const uploadedUrl = await uploadProductImage(req.file, tenantId);
      const nextActive =
        body.status !== undefined
          ? String(body.status).toUpperCase() !== 'ARCHIVED'
          : existing.isActive;

      const [updated] = await db
        .update(products)
        .set({
          categoryId: nextCategoryId,
          name: nextName || existing.name,
          sku: body.sku !== undefined ? String(body.sku).trim().toUpperCase() || null : existing.sku,
          barcode: body.barcode !== undefined ? String(body.barcode).trim() || null : existing.barcode,
          costPrice: (Number.isFinite(nextCost) && nextCost >= 0 ? nextCost : 0).toFixed(2),
          sellingPrice: (Number.isFinite(nextSelling) && nextSelling >= 0 ? nextSelling : 0).toFixed(2),
          minimumStock: nextMinStock,
          reorderLevel: nextStock,
          isActive: nextActive,
          updatedAt: new Date(),
        })
        .where(and(eq(products.id, productId), eq(products.tenantId, tenantId)))
        .returning();

      if (uploadedUrl || body.imageUrl !== undefined) {
        const finalImg = uploadedUrl || (body.imageUrl ? String(body.imageUrl).trim() : null);
        await db.execute(sql`
          UPDATE products SET image_url = ${finalImg} WHERE id = ${productId} AND tenant_id = ${tenantId}
        `);
      }

      if (body.unit !== undefined) {
        await db.execute(sql`
          UPDATE products SET unit = ${String(body.unit).trim() || 'pcs'} WHERE id = ${productId} AND tenant_id = ${tenantId}
        `);
      }

      const refreshedRes = await db.execute(sql`
        SELECT p.id,
               p.tenant_id AS "tenantId",
               p.category_id AS "categoryId",
               COALESCE(NULLIF(TRIM(c.name), ''), '') AS category,
               p.name,
               COALESCE(p.sku, '') AS sku,
               COALESCE(p.barcode, '') AS barcode,
               COALESCE(p.cost_price, 0)::float AS "costPrice",
               COALESCE(p.selling_price, 0)::float AS "sellingPrice",
               COALESCE(p.selling_price, 0)::float AS price,
               COALESCE(p.reorder_level, 0)::int AS stock,
               COALESCE(p.minimum_stock, 0)::int AS "minimumStock",
               COALESCE(NULLIF(TRIM(p.unit), ''), 'pcs') AS unit,
               COALESCE(p.image_url, '') AS "imageUrl",
               p.is_active AS "isActive",
               CASE WHEN p.is_active THEN 'ACTIVE' ELSE 'ARCHIVED' END AS status
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id AND c.tenant_id = p.tenant_id
        WHERE p.id = ${updated.id} AND p.tenant_id = ${tenantId}
        LIMIT 1
      `);

      return res.status(200).json({
        success: true,
        message: 'Product updated and synced.',
        data: rowsOf(refreshedRes)[0],
      });
    } catch (error: any) {
      console.error('[PRODUCTS PUT ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to update product',
      });
    }
  }

  // DELETE /api/v1/products/:id (Hard deletes if unused; archives safely if linked to sales history)
  static async deleteProduct(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.auth?.tenantId || req.user?.tenantId;
      if (!tenantId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const productId = String(req.params.id || '').trim();
      if (!UUID_REGEX.test(productId)) {
        return res.status(400).json({ success: false, message: 'Invalid product ID.' });
      }

      const [existing] = await db
        .select({ id: products.id, name: products.name })
        .from(products)
        .where(and(eq(products.id, productId), eq(products.tenantId, tenantId)))
        .limit(1);

      if (!existing) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }

      const orderRef = await db.execute(sql`
        SELECT 1 FROM order_items WHERE product_id = ${productId} LIMIT 1
      `);

      if (rowsOf(orderRef).length > 0) {
        await db
          .update(products)
          .set({ isActive: false, updatedAt: new Date() })
          .where(and(eq(products.id, productId), eq(products.tenantId, tenantId)));

        return res.status(200).json({
          success: true,
          archived: true,
          message: `"${existing.name}" has sales history and was moved to Archived.`,
        });
      }

      await db
        .delete(products)
        .where(and(eq(products.id, productId), eq(products.tenantId, tenantId)));

      return res.status(200).json({
        success: true,
        archived: false,
        message: `"${existing.name}" deleted permanently.`,
      });
    } catch (error: any) {
      console.error('[PRODUCTS DELETE ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to delete product',
      });
    }
  }
}