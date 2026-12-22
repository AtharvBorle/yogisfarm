/**
 * Shared NeoPace Coupon & Offers Engine Client Service
 *
 * Conventions:
 * - YogisFarms only sells e-commerce PRODUCT items (no subscriptions).
 * - All monetary fields (*_minor) are integer paise in INR (₹1 = 100 paise).
 * - canonical_user_id is the customer's 10-digit normalized mobile number.
 * - All failures are logged and never thrown up to block product CRUD or checkout.
 */

const prisma = require('../db');

const REQUEST_TIMEOUT_MS = 6000;

function getConfig() {
  const baseUrl = (process.env.NEOPACE_ENGINE_URL || '').trim().replace(/\/+$/, '');
  const platformSlug = (process.env.NEOPACE_PLATFORM_SLUG || '').trim();
  const platformKey = (process.env.NEOPACE_PLATFORM_KEY || '').trim();
  return {
    baseUrl,
    platformSlug,
    platformKey,
    enabled: Boolean(baseUrl && platformSlug && platformKey)
  };
}

function normalizeMobile(phone) {
  if (phone === undefined || phone === null) return '';
  const digits = String(phone).replace(/\D/g, '');
  return digits.slice(-10);
}

function rupeesToPaise(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

function buildCatalogItemFromProduct(product) {
  if (!product || product.id === undefined || product.id === null) return null;

  const variants = Array.isArray(product.variants) ? product.variants : [];
  const chosenVariant = variants.find((v) => Number(v.stock) > 0) || variants[0] || null;
  const rawPrice = chosenVariant
    ? (chosenVariant.salePrice !== null && chosenVariant.salePrice !== undefined && chosenVariant.salePrice !== ''
        ? chosenVariant.salePrice
        : chosenVariant.price)
    : 0;

  const categoryName = (product.category?.name || '').trim() || 'General';

  return {
    external_item_id: String(product.id),
    item_type: 'PRODUCT',
    display_name: String(product.name || `Product ${product.id}`).trim(),
    category: categoryName,
    currency: 'INR',
    base_price_minor: rupeesToPaise(rawPrice),
    is_active: product.status === 'active'
  };
}

function isNeopaceCouponCode(code) {
  if (!code || typeof code !== 'string') return false;
  return code.trim().toUpperCase().startsWith('XP-');
}

function buildCartItemsPayload(cartItems) {
  return (cartItems || []).map((item) => {
    const unitPrice = item.variant
      ? (item.variant.salePrice !== null && item.variant.salePrice !== undefined && item.variant.salePrice !== ''
          ? item.variant.salePrice
          : item.variant.price)
      : (item.unitPrice !== undefined ? item.unitPrice : 0);
    return {
      external_item_id: String(item.productId || item.product?.id || ''),
      category: (item.product?.category?.name || item.category || '').trim(),
      unit_price_minor: rupeesToPaise(unitPrice),
      quantity: Math.max(1, parseInt(item.quantity, 10) || 1)
    };
  });
}

async function neopaceFetchWithResult(method, urlPath, body) {
  const { baseUrl, platformKey, enabled } = getConfig();
  if (!enabled) {
    console.warn('[NeoPace] Skipping request — NEOPACE_ENGINE_URL / NEOPACE_PLATFORM_SLUG / NEOPACE_PLATFORM_KEY not fully configured.');
    return { ok: false, status: 503, data: null, errorMessage: 'Coupon engine is currently unavailable' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-platform-key': platformKey
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });

    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      const errorMessage = json?.error?.message || json?.message || `Coupon request failed (${res.status})`;
      console.error(`[NeoPace] ${method} ${urlPath} failed (${res.status}):`, text.slice(0, 500));
      return { ok: false, status: res.status, data: json?.data || null, errorMessage };
    }

    return { ok: true, status: res.status, data: json?.data ?? json, errorMessage: null };
  } catch (err) {
    console.error(`[NeoPace] ${method} ${urlPath} error:`, err.message || err);
    return { ok: false, status: 0, data: null, errorMessage: 'Unable to verify coupon right now. Please try again.' };
  } finally {
    clearTimeout(timer);
  }
}

async function neopaceFetch(method, urlPath, body) {
  const res = await neopaceFetchWithResult(method, urlPath, body);
  return res.ok ? (res.data ? { success: true, data: res.data } : { success: true }) : null;
}

async function validateNeopaceCoupon({ code, canonicalUserId, hasNativeDiscount = false, cartItems = [] }) {
  const { platformSlug } = getConfig();
  return neopaceFetchWithResult('POST', '/coupons/validate', {
    code: String(code || '').trim().toUpperCase(),
    platform_slug: platformSlug,
    canonical_user_id: normalizeMobile(canonicalUserId),
    currency: 'INR',
    has_native_discount: Boolean(hasNativeDiscount),
    cart_items: buildCartItemsPayload(cartItems)
  });
}

async function reserveNeopaceCoupon({ code, canonicalUserId, hasNativeDiscount = false, cartItems = [], externalOrderId, idempotencyKey }) {
  const { platformSlug } = getConfig();
  return neopaceFetchWithResult('POST', '/coupons/reserve', {
    code: String(code || '').trim().toUpperCase(),
    platform_slug: platformSlug,
    canonical_user_id: normalizeMobile(canonicalUserId),
    currency: 'INR',
    has_native_discount: Boolean(hasNativeDiscount),
    cart_items: buildCartItemsPayload(cartItems),
    external_order_id: String(externalOrderId),
    idempotency_key: idempotencyKey || `yogisfarms_res_${externalOrderId}`
  });
}

async function commitNeopaceCoupon({ reservationId, externalOrderId }) {
  if (!reservationId) return { ok: false, errorMessage: 'Missing reservationId' };
  return neopaceFetchWithResult('POST', '/coupons/commit', {
    reservation_id: String(reservationId),
    external_order_id: String(externalOrderId)
  });
}

async function releaseNeopaceCoupon({ reservationId }) {
  if (!reservationId) return { ok: false, errorMessage: 'Missing reservationId' };
  return neopaceFetchWithResult('POST', '/coupons/release', {
    reservation_id: String(reservationId)
  });
}

async function getUserNeopaceCoupons(canonicalUserId) {
  const { platformSlug } = getConfig();
  const normalized = normalizeMobile(canonicalUserId);
  if (normalized.length !== 10) return [];
  const res = await neopaceFetchWithResult('GET', `/coupons/user/${encodeURIComponent(normalized)}`);
  if (!res.ok) return [];
  const rawList = Array.isArray(res.data)
    ? res.data
    : (Array.isArray(res.data?.coupons) ? res.data.coupons : []);
  return rawList.filter((c) => c.target_platform_slug === platformSlug && c.status === 'ACTIVE');
}

async function upsertCatalogItems(items, { replaceAll = false } = {}) {
  const { platformSlug, enabled } = getConfig();
  if (!enabled || !Array.isArray(items) || items.length === 0) return null;

  return neopaceFetch('PUT', `/catalog/${encodeURIComponent(platformSlug)}/items`, {
    replace_all: Boolean(replaceAll),
    items
  });
}

async function syncProductToNeopace(productOrId) {
  try {
    let product = null;
    if (typeof productOrId === 'object' && productOrId !== null && productOrId.id && Array.isArray(productOrId.variants) && productOrId.category !== undefined) {
      product = productOrId;
    } else {
      const id = typeof productOrId === 'object' ? parseInt(productOrId?.id, 10) : parseInt(productOrId, 10);
      if (!id || isNaN(id)) return null;
      product = await prisma.product.findUnique({
        where: { id },
        include: { category: true, variants: true }
      });
    }

    if (!product) return null;
    const item = buildCatalogItemFromProduct(product);
    if (!item) return null;

    return await upsertCatalogItems([item], { replaceAll: false });
  } catch (err) {
    console.error('[NeoPace] syncProductToNeopace error:', err.message || err);
    return null;
  }
}

async function deleteProductFromNeopace(productId) {
  try {
    const { platformSlug, enabled } = getConfig();
    if (!enabled) return null;
    const externalItemId = String(productId);
    return await neopaceFetch(
      'DELETE',
      `/catalog/${encodeURIComponent(platformSlug)}/items/${encodeURIComponent(externalItemId)}`
    );
  } catch (err) {
    console.error('[NeoPace] deleteProductFromNeopace error:', err.message || err);
    return null;
  }
}

function getCouponsSettingKey(orderId) {
  return `neopace_order_coupons_${orderId}`;
}

async function saveIssuedCouponsForOrder(orderId, issuedCoupons) {
  if (!orderId || !Array.isArray(issuedCoupons) || issuedCoupons.length === 0) return;
  try {
    const key = getCouponsSettingKey(orderId);
    const value = JSON.stringify(issuedCoupons);
    await prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value }
    });
  } catch (err) {
    console.error(`[NeoPace] Failed to persist issuedCoupons for order ${orderId}:`, err.message || err);
  }
}

async function getIssuedCouponsForOrder(orderId) {
  if (!orderId) return [];
  try {
    const row = await prisma.setting.findUnique({
      where: { key: getCouponsSettingKey(orderId) }
    });
    if (!row || !row.value) return [];
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error(`[NeoPace] Failed to load issuedCoupons for order ${orderId}:`, err.message || err);
    return [];
  }
}

async function emitOrderCompleted(orderId) {
  try {
    const { platformSlug, enabled } = getConfig();
    if (!enabled) return [];

    const id = parseInt(orderId, 10);
    if (!id || isNaN(id)) return [];

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { phone: true } },
        items: {
          include: {
            product: {
              select: {
                id: true,
                category: { select: { name: true } }
              }
            }
          }
        }
      }
    });

    if (!order) return [];

    const canonicalUserId = normalizeMobile(order.user?.phone || order.addressPhone);
    if (canonicalUserId.length !== 10) {
      console.warn(`[NeoPace] Skipping order.completed for order ${order.id} — invalid normalized mobile.`);
      return [];
    }

    const payload = {
      event_id: `yf_evt_${order.id}`,
      event_type: 'order.completed',
      platform_slug: platformSlug,
      order_id: String(order.id),
      canonical_user_id: canonicalUserId,
      net_paid_amount_minor: rupeesToPaise(order.total),
      native_coupon_used: order.couponCode || null,
      currency: 'INR',
      items: (order.items || []).map((item) => ({
        external_item_id: String(item.productId || item.id),
        category: (item.product?.category?.name || '').trim() || 'General',
        amount_minor: rupeesToPaise(item.total)
      }))
    };

    const res = await neopaceFetch('POST', '/events', payload);
    const issuedCoupons = res?.success && Array.isArray(res?.data?.issuedCoupons)
      ? res.data.issuedCoupons
      : [];

    if (issuedCoupons.length > 0) {
      await saveIssuedCouponsForOrder(order.id, issuedCoupons);
      console.log(`[NeoPace] Issued ${issuedCoupons.length} coupon(s) for order ${order.id} (${order.orderNumber}).`);
    }

    return issuedCoupons;
  } catch (err) {
    console.error(`[NeoPace] emitOrderCompleted error for order ${orderId}:`, err.message || err);
    return [];
  }
}

module.exports = {
  getConfig,
  normalizeMobile,
  rupeesToPaise,
  isNeopaceCouponCode,
  buildCartItemsPayload,
  buildCatalogItemFromProduct,
  upsertCatalogItems,
  syncProductToNeopace,
  deleteProductFromNeopace,
  validateNeopaceCoupon,
  reserveNeopaceCoupon,
  commitNeopaceCoupon,
  releaseNeopaceCoupon,
  getUserNeopaceCoupons,
  emitOrderCompleted,
  saveIssuedCouponsForOrder,
  getIssuedCouponsForOrder
};
