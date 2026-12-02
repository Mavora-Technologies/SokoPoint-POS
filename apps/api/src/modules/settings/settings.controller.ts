import { Request, Response } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import { db } from '../../db';
import { sql } from 'drizzle-orm';

type UploadedFile = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

type AuthRequest = Request & {
  auth?: { tenantId?: string; userId?: string; email?: string; role?: string };
  user?: { tenantId?: string; userId?: string; email?: string; role?: string };
  file?: UploadedFile;
};

const rowsOf = (result: any): any[] => (Array.isArray(result) ? result : result?.rows || []);

const getTenantId = (req: AuthRequest): string | null =>
  req.auth?.tenantId || req.user?.tenantId || null;

let orgSchemaPromise: Promise<void> | null = null;

export async function ensureOrganizationSchema(): Promise<void> {
  if (!orgSchemaPromise) {
    orgSchemaPromise = (async () => {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS tenant_settings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
          trading_name VARCHAR(255) NOT NULL DEFAULT '',
          legal_name VARCHAR(255) DEFAULT '',
          registration_number VARCHAR(100) DEFAULT '',
          business_type VARCHAR(100) NOT NULL DEFAULT 'Supermarket & Retail',
          web_slug VARCHAR(255) DEFAULT '',
          kra_pin VARCHAR(50) DEFAULT '',
          etims_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          logo_url TEXT DEFAULT '',
          corporate_email VARCHAR(255) DEFAULT '',
          phone_contact VARCHAR(50) DEFAULT '',
          hq_address TEXT DEFAULT '',
          currency VARCHAR(10) NOT NULL DEFAULT 'KES',
          timezone VARCHAR(80) NOT NULL DEFAULT 'Africa/Nairobi',
          tax_rate NUMERIC(5, 2) NOT NULL DEFAULT 16.00,
          receipt_footer TEXT DEFAULT '',
          low_stock_alerts BOOLEAN NOT NULL DEFAULT TRUE,
          wholesale_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          subscription_plan VARCHAR(50) NOT NULL DEFAULT 'STARTER',
          created_at TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        )
      `);

      // Ensure all expected columns exist on legacy tables
      await db.execute(sql`
        ALTER TABLE tenant_settings
          ADD COLUMN IF NOT EXISTS legal_name VARCHAR(255) DEFAULT '',
          ADD COLUMN IF NOT EXISTS registration_number VARCHAR(100) DEFAULT '',
          ADD COLUMN IF NOT EXISTS business_type VARCHAR(100) DEFAULT 'Supermarket & Retail',
          ADD COLUMN IF NOT EXISTS web_slug VARCHAR(255) DEFAULT '',
          ADD COLUMN IF NOT EXISTS kra_pin VARCHAR(50) DEFAULT '',
          ADD COLUMN IF NOT EXISTS etims_enabled BOOLEAN DEFAULT TRUE,
          ADD COLUMN IF NOT EXISTS logo_url TEXT DEFAULT '',
          ADD COLUMN IF NOT EXISTS corporate_email VARCHAR(255) DEFAULT '',
          ADD COLUMN IF NOT EXISTS phone_contact VARCHAR(50) DEFAULT '',
          ADD COLUMN IF NOT EXISTS hq_address TEXT DEFAULT '',
          ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'KES',
          ADD COLUMN IF NOT EXISTS timezone VARCHAR(80) DEFAULT 'Africa/Nairobi',
          ADD COLUMN IF NOT EXISTS tax_rate NUMERIC(5, 2) DEFAULT 16.00,
          ADD COLUMN IF NOT EXISTS receipt_footer TEXT DEFAULT '',
          ADD COLUMN IF NOT EXISTS low_stock_alerts BOOLEAN DEFAULT TRUE,
          ADD COLUMN IF NOT EXISTS wholesale_enabled BOOLEAN DEFAULT TRUE,
          ADD COLUMN IF NOT EXISTS subscription_plan VARCHAR(50) DEFAULT 'STARTER',
          ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
          ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()
      `);

      // Relax legacy NOT NULL constraints on optional fields so newly registered tenants never crash
      await db.execute(sql`
        ALTER TABLE tenant_settings
          ALTER COLUMN kra_pin DROP NOT NULL,
          ALTER COLUMN kra_pin SET DEFAULT '',
          ALTER COLUMN legal_name DROP NOT NULL,
          ALTER COLUMN legal_name SET DEFAULT '',
          ALTER COLUMN web_slug DROP NOT NULL,
          ALTER COLUMN web_slug SET DEFAULT '',
          ALTER COLUMN logo_url DROP NOT NULL,
          ALTER COLUMN corporate_email DROP NOT NULL,
          ALTER COLUMN corporate_email SET DEFAULT '',
          ALTER COLUMN phone_contact DROP NOT NULL,
          ALTER COLUMN phone_contact SET DEFAULT '',
          ALTER COLUMN receipt_footer DROP NOT NULL,
          ALTER COLUMN receipt_footer SET DEFAULT ''
      `);

      await db.execute(sql`
        ALTER TABLE businesses
          ADD COLUMN IF NOT EXISTS kra_pin VARCHAR(50),
          ADD COLUMN IF NOT EXISTS email VARCHAR(255),
          ADD COLUMN IF NOT EXISTS phone VARCHAR(50),
          ADD COLUMN IF NOT EXISTS address TEXT,
          ADD COLUMN IF NOT EXISTS logo_url TEXT
      `);

      await db.execute(sql`
        ALTER TABLE branches
          ADD COLUMN IF NOT EXISTS branch_code VARCHAR(50),
          ADD COLUMN IF NOT EXISTS email VARCHAR(255),
          ADD COLUMN IF NOT EXISTS etims_bhf_id VARCHAR(20) DEFAULT '00',
          ADD COLUMN IF NOT EXISTS is_headquarters BOOLEAN DEFAULT FALSE
      `);
    })().catch((err) => {
      orgSchemaPromise = null;
      throw err;
    });
  }
  return orgSchemaPromise;
}

const configureCloudinary = () => {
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
};

const selectProfileSql = (tenantId: string) => sql`
  SELECT id,
         tenant_id AS "tenantId",
         COALESCE(trading_name, '') AS "tradingName",
         COALESCE(NULLIF(legal_name, ''), trading_name, '') AS "legalName",
         COALESCE(registration_number, '') AS "registrationNumber",
         COALESCE(business_type, 'Supermarket & Retail') AS "businessType",
         COALESCE(web_slug, '') AS "webSlug",
         COALESCE(kra_pin, '') AS "kraPin",
         COALESCE(etims_enabled, TRUE) AS "etimsEnabled",
         COALESCE(logo_url, '') AS "logoUrl",
         COALESCE(corporate_email, '') AS "corporateEmail",
         COALESCE(phone_contact, '') AS "phoneContact",
         COALESCE(hq_address, '') AS "hqAddress",
         COALESCE(currency, 'KES') AS currency,
         COALESCE(timezone, 'Africa/Nairobi') AS timezone,
         COALESCE(tax_rate, 16)::float AS "taxRate",
         COALESCE(receipt_footer, '') AS "receiptFooter",
         COALESCE(low_stock_alerts, TRUE) AS "lowStockAlerts",
         COALESCE(wholesale_enabled, TRUE) AS "wholesaleEnabled",
         COALESCE(subscription_plan, 'STARTER') AS "subscriptionPlan",
         updated_at AS "updatedAt"
  FROM tenant_settings
  WHERE tenant_id = ${tenantId}
  LIMIT 1
`;

export class SettingsController {
  // GET /api/v1/settings/business
  static async getBusinessProfile(req: AuthRequest, res: Response) {
    try {
      const tenantId = getTenantId(req);
      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      await ensureOrganizationSchema();

      const [settingsRes, tenantRes, bizRes, branchesRes] = await Promise.all([
        db.execute(selectProfileSql(tenantId)),
        db.execute(sql`
          SELECT id, name, slug, is_active AS "isActive"
          FROM tenants
          WHERE id = ${tenantId}
          LIMIT 1
        `),
        db.execute(sql`
          SELECT id,
                 name,
                 legal_name AS "legalName",
                 registration_number AS "registrationNumber",
                 industry,
                 kra_pin AS "kraPin",
                 email,
                 phone,
                 address,
                 logo_url AS "logoUrl",
                 currency,
                 timezone
          FROM businesses
          WHERE tenant_id = ${tenantId}
          LIMIT 1
        `),
        db.execute(sql`
          SELECT id,
                 name,
                 COALESCE(branch_code, '') AS "branchCode",
                 COALESCE(location, '') AS location,
                 COALESCE(phone, '') AS phone,
                 COALESCE(email, '') AS email,
                 COALESCE(etims_bhf_id, '00') AS "etimsBhfId",
                 COALESCE(is_headquarters, FALSE) AS "isHeadquarters",
                 COALESCE(is_active, TRUE) AS "isActive"
          FROM branches
          WHERE tenant_id = ${tenantId}
          ORDER BY COALESCE(is_headquarters, FALSE) DESC, created_at ASC
        `),
      ]);

      const tenant = rowsOf(tenantRes)[0];
      const biz = rowsOf(bizRes)[0];
      let profile = rowsOf(settingsRes)[0];

      // Dynamically bootstrap from the tenant's real registered DB records (never passing null into string columns)
      if (!profile) {
        const dynamicTrading = String(biz?.name || tenant?.name || '').trim();
        const dynamicLegal = String(biz?.legalName || dynamicTrading).trim();
        const dynamicSlug = String(
          tenant?.slug ||
            dynamicTrading
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '')
        ).trim();
        const dynamicEmail = String(biz?.email || req.auth?.email || req.user?.email || '').trim();
        const dynamicPhone = String(biz?.phone || '').trim();
        const dynamicAddress = String(biz?.address || '').trim();
        const dynamicIndustry = String(biz?.industry || 'Supermarket & Retail').trim();
        const dynamicCurrency = String(biz?.currency || 'KES').trim();
        const dynamicTimezone = String(biz?.timezone || 'Africa/Nairobi').trim();
        const dynamicRegNo = String(biz?.registrationNumber || '').trim();
        const dynamicKraPin = String(biz?.kraPin || '').trim().toUpperCase();
        const dynamicLogo = String(biz?.logoUrl || '').trim();
        const dynamicFooter = dynamicTrading
          ? `Thank you for shopping with ${dynamicTrading}.`
          : '';

        await db.execute(sql`
          INSERT INTO tenant_settings (
            tenant_id, trading_name, legal_name, registration_number, business_type,
            web_slug, kra_pin, logo_url, corporate_email, phone_contact, hq_address,
            currency, timezone, tax_rate, receipt_footer
          )
          VALUES (
            ${tenantId}, ${dynamicTrading}, ${dynamicLegal}, ${dynamicRegNo},
            ${dynamicIndustry}, ${dynamicSlug}, ${dynamicKraPin}, ${dynamicLogo},
            ${dynamicEmail}, ${dynamicPhone}, ${dynamicAddress},
            ${dynamicCurrency}, ${dynamicTimezone}, 16.00, ${dynamicFooter}
          )
          ON CONFLICT (tenant_id) DO NOTHING
        `);

        const reRead = await db.execute(selectProfileSql(tenantId));
        profile = rowsOf(reRead)[0];
      }

      return res.status(200).json({
        success: true,
        data: {
          profile,
          subscription: {
            plan: profile?.subscriptionPlan || 'STARTER',
            status: tenant?.isActive === false ? 'INACTIVE' : 'ACTIVE',
          },
          branches: rowsOf(branchesRes),
        },
      });
    } catch (error: any) {
      console.error('[SETTINGS GET ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to load business profile',
      });
    }
  }

  // PUT /api/v1/settings/business
  static async updateBusinessProfile(req: AuthRequest, res: Response) {
    try {
      const tenantId = getTenantId(req);
      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      await ensureOrganizationSchema();

      const {
        tradingName,
        legalName,
        registrationNumber,
        businessType,
        webSlug,
        kraPin,
        etimsEnabled,
        logoUrl,
        corporateEmail,
        phoneContact,
        hqAddress,
        currency,
        timezone,
        taxRate,
        receiptFooter,
        lowStockAlerts,
        wholesaleEnabled,
      } = req.body || {};

      if (!tradingName || !String(tradingName).trim()) {
        return res.status(400).json({ success: false, message: 'Trading name is required.' });
      }

      const safeTrading = String(tradingName).trim();
      const safeLegal = String(legalName || safeTrading).trim();
      const safeRegNo = String(registrationNumber || '').trim().toUpperCase();
      const safeType = String(businessType || 'Supermarket & Retail').trim();
      const safeSlug = String(
        webSlug ||
          safeTrading
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
      )
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '');
      const safePin = String(kraPin || '').trim().toUpperCase();
      const safeLogo = String(logoUrl || '').trim();
      const safeEmail = String(corporateEmail || '').trim().toLowerCase();
      const safePhone = String(phoneContact || '').trim();
      const safeAddress = String(hqAddress || '').trim();
      const safeCurrency = String(currency || 'KES').trim().toUpperCase();
      const safeTimezone = String(timezone || 'Africa/Nairobi').trim();
      const parsedTax = Number(taxRate);
      const safeTax = Number.isFinite(parsedTax)
        ? Math.min(50, Math.max(0, parsedTax)).toFixed(2)
        : '16.00';
      const safeFooter = String(receiptFooter || '').trim();

      await db.transaction(async (tx) => {
        await tx.execute(sql`
          INSERT INTO tenant_settings (
            tenant_id, trading_name, legal_name, registration_number, business_type,
            web_slug, kra_pin, etims_enabled, logo_url, corporate_email, phone_contact,
            hq_address, currency, timezone, tax_rate, receipt_footer,
            low_stock_alerts, wholesale_enabled, updated_at
          )
          VALUES (
            ${tenantId}, ${safeTrading}, ${safeLegal}, ${safeRegNo}, ${safeType},
            ${safeSlug}, ${safePin}, ${etimsEnabled !== undefined ? Boolean(etimsEnabled) : true},
            ${safeLogo}, ${safeEmail}, ${safePhone}, ${safeAddress},
            ${safeCurrency}, ${safeTimezone}, ${safeTax}, ${safeFooter},
            ${lowStockAlerts !== undefined ? Boolean(lowStockAlerts) : true},
            ${wholesaleEnabled !== undefined ? Boolean(wholesaleEnabled) : true},
            NOW()
          )
          ON CONFLICT (tenant_id)
          DO UPDATE SET
            trading_name = EXCLUDED.trading_name,
            legal_name = EXCLUDED.legal_name,
            registration_number = EXCLUDED.registration_number,
            business_type = EXCLUDED.business_type,
            web_slug = EXCLUDED.web_slug,
            kra_pin = EXCLUDED.kra_pin,
            etims_enabled = EXCLUDED.etims_enabled,
            logo_url = EXCLUDED.logo_url,
            corporate_email = EXCLUDED.corporate_email,
            phone_contact = EXCLUDED.phone_contact,
            hq_address = EXCLUDED.hq_address,
            currency = EXCLUDED.currency,
            timezone = EXCLUDED.timezone,
            tax_rate = EXCLUDED.tax_rate,
            receipt_footer = EXCLUDED.receipt_footer,
            low_stock_alerts = EXCLUDED.low_stock_alerts,
            wholesale_enabled = EXCLUDED.wholesale_enabled,
            updated_at = NOW()
        `);

        await tx.execute(sql`
          UPDATE businesses
          SET name = ${safeTrading},
              legal_name = ${safeLegal},
              registration_number = ${safeRegNo || null},
              industry = ${safeType},
              kra_pin = ${safePin || null},
              email = ${safeEmail || null},
              phone = ${safePhone || null},
              address = ${safeAddress || null},
              logo_url = ${safeLogo || null},
              currency = ${safeCurrency},
              timezone = ${safeTimezone},
              updated_at = NOW()
          WHERE tenant_id = ${tenantId}
        `);

        await tx.execute(sql`
          UPDATE tenants
          SET name = ${safeTrading},
              updated_at = NOW()
          WHERE id = ${tenantId}
        `);

        if (safeSlug) {
          const slugConflict = await tx.execute(sql`
            SELECT id FROM tenants WHERE slug = ${safeSlug} AND id <> ${tenantId} LIMIT 1
          `);
          if (rowsOf(slugConflict).length === 0) {
            await tx.execute(sql`
              UPDATE tenants SET slug = ${safeSlug}, updated_at = NOW() WHERE id = ${tenantId}
            `);
          }
        }
      });

      const refreshed = await db.execute(selectProfileSql(tenantId));

      return res.status(200).json({
        success: true,
        message: 'Corporate entity & store settings saved and synced.',
        data: {
          profile: rowsOf(refreshed)[0] || null,
        },
      });
    } catch (error: any) {
      console.error('[SETTINGS PUT ERROR]', error);
      return res.status(400).json({
        success: false,
        message: error?.cause?.message || error?.message || 'Failed to save business settings',
      });
    }
  }

  // POST /api/v1/settings/business/logo
  static async uploadBusinessLogo(req: AuthRequest, res: Response) {
    try {
      const tenantId = getTenantId(req);
      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      const file = req.file;
      if (!file || !file.buffer) {
        return res.status(400).json({ success: false, message: 'No logo image file provided.' });
      }

      const allowedMime = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'];
      if (!allowedMime.includes(file.mimetype)) {
        return res.status(400).json({
          success: false,
          message: 'Unsupported format. Upload PNG, JPG, WEBP, or SVG (max 2MB).',
        });
      }

      await ensureOrganizationSchema();

      let uploadedUrl = '';

      if (configureCloudinary()) {
        const base64Data = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
        const result = await cloudinary.uploader.upload(base64Data, {
          folder: `sokopoint/tenants/${tenantId}/branding`,
          public_id: `logo-${Date.now()}`,
          resource_type: 'image',
          overwrite: true,
        });
        uploadedUrl = result.secure_url;
      } else {
        uploadedUrl = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
      }

      await db.transaction(async (tx) => {
        const tenantRes = await tx.execute(sql`
          SELECT name, slug FROM tenants WHERE id = ${tenantId} LIMIT 1
        `);
        const tRow = rowsOf(tenantRes)[0];

        await tx.execute(sql`
          INSERT INTO tenant_settings (
            tenant_id, trading_name, legal_name, web_slug, kra_pin, logo_url, updated_at
          )
          VALUES (
            ${tenantId},
            ${tRow?.name || 'Business'},
            ${tRow?.name || 'Business'},
            ${tRow?.slug || ''},
            '',
            ${uploadedUrl},
            NOW()
          )
          ON CONFLICT (tenant_id)
          DO UPDATE SET logo_url = EXCLUDED.logo_url, updated_at = NOW()
        `);

        await tx.execute(sql`
          UPDATE businesses
          SET logo_url = ${uploadedUrl},
              updated_at = NOW()
          WHERE tenant_id = ${tenantId}
        `);
      });

      return res.status(200).json({
        success: true,
        message: 'Business logo uploaded and synced.',
        data: { logoUrl: uploadedUrl },
      });
    } catch (error: any) {
      console.error('[SETTINGS LOGO UPLOAD ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.message || 'Failed to upload business logo',
      });
    }
  }

  // DELETE /api/v1/settings/business/logo
  static async deleteBusinessLogo(req: AuthRequest, res: Response) {
    try {
      const tenantId = getTenantId(req);
      if (!tenantId) {
        return res
          .status(401)
          .json({ success: false, message: 'Unauthorized: missing tenant context' });
      }

      await ensureOrganizationSchema();

      await db.transaction(async (tx) => {
        await tx.execute(sql`
          UPDATE tenant_settings SET logo_url = '', updated_at = NOW() WHERE tenant_id = ${tenantId}
        `);
        await tx.execute(sql`
          UPDATE businesses SET logo_url = NULL, updated_at = NOW() WHERE tenant_id = ${tenantId}
        `);
      });

      return res.status(200).json({
        success: true,
        message: 'Business logo removed.',
        data: { logoUrl: '' },
      });
    } catch (error: any) {
      console.error('[SETTINGS LOGO DELETE ERROR]', error);
      return res.status(500).json({
        success: false,
        message: error?.message || 'Failed to remove logo',
      });
    }
  }
}