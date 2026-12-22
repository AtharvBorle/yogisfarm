const router = require('express').Router();
const prisma = require('../db');

// Get cart
router.get('/', async (req, res) => {
  try {
    const guestSessionId = req.headers['x-guest-session-id'] || req.sessionID;
    const where = req.session.userId
      ? { userId: req.session.userId }
      : { sessionId: guestSessionId };

    const items = await prisma.cart.findMany({
      where,
      include: {
        product: { include: { category: true, images: true, tax: true } },
        variant: true
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }]
    });

    // Auto-clean orphaned cart rows whose variant/product was removed so ₹0 items cannot persist
    const orphanIds = items
      .filter(item => !item.product || !item.variantId || !item.variant)
      .map(item => item.id);
    if (orphanIds.length > 0) {
      await prisma.cart.deleteMany({ where: { id: { in: orphanIds } } });
    }
    const validItems = items.filter(item => item.product && item.variantId && item.variant);

    res.json({ status: true, items: validItems });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Get cart count
router.get('/count', async (req, res) => {
  try {
    const guestSessionId = req.headers['x-guest-session-id'] || req.sessionID;
    const where = req.session.userId
      ? { userId: req.session.userId }
      : { sessionId: guestSessionId };
    const count = await prisma.cart.count({
      where: { ...where, variantId: { not: null } }
    });
    res.json({ status: true, count });
  } catch (e) {
    res.json({ status: true, count: 0 });
  }
});

// Add to cart
router.post('/add', async (req, res) => {
  try {
    const { productId, variantId, quantity = 1 } = req.body;
    const data = {
      productId: parseInt(productId),
      variantId: variantId ? parseInt(variantId) : null,
      quantity: parseInt(quantity)
    };

    const guestSessionId = req.headers['x-guest-session-id'] || req.sessionID;

    if (req.session.userId) {
      data.userId = req.session.userId;
    } else {
      data.sessionId = guestSessionId;
      req.session.sessionId = guestSessionId;
    }

    // Stock Validation (stock always lives on ProductVariant)
    let variant = null;
    if (data.variantId) {
      variant = await prisma.productVariant.findUnique({ where: { id: data.variantId } });
    } else {
      const variants = await prisma.productVariant.findMany({
        where: { productId: data.productId },
        orderBy: { id: 'asc' }
      });
      variant = variants.find(v => v.stock > 0) || variants[0] || null;
      if (variant) data.variantId = variant.id;
    }

    if (!variant) {
      return res.json({ status: false, message: 'Variant not found' });
    }
    const availableStock = variant.stock;

    // Check if already in cart
    const existing = await prisma.cart.findFirst({
      where: {
        productId: data.productId,
        variantId: data.variantId,
        ...(data.userId ? { userId: data.userId } : { sessionId: data.sessionId })
      }
    });

    if (existing) {
      if (existing.quantity + data.quantity > availableStock) {
        return res.json({ status: false, message: `Only ${availableStock} units available in stock.` });
      }
      await prisma.cart.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + data.quantity }
      });
    } else {
      if (data.quantity > availableStock) {
        return res.json({ status: false, message: `Only ${availableStock} units available in stock.` });
      }
      await prisma.cart.create({ data });
    }

    const count = await prisma.cart.count({
      where: data.userId ? { userId: data.userId } : { sessionId: data.sessionId }
    });

    res.json({ status: true, message: 'Added to cart', count });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Update quantity
router.put('/update', async (req, res) => {
  try {
    const { cartId, quantity } = req.body;
    if (parseInt(quantity) < 1) {
      await prisma.cart.delete({ where: { id: parseInt(cartId) } });
    } else {
      const cartItem = await prisma.cart.findUnique({ where: { id: parseInt(cartId) } });
      if (!cartItem) return res.json({ status: false, message: 'Cart item not found' });
      
      if (!cartItem.variantId) {
        await prisma.cart.delete({ where: { id: cartItem.id } });
        return res.json({ status: false, message: 'Selected product variant is no longer available. Please re-add it.' });
      }
      const variant = await prisma.productVariant.findUnique({ where: { id: cartItem.variantId } });
      if (!variant) {
        await prisma.cart.delete({ where: { id: cartItem.id } });
        return res.json({ status: false, message: 'Selected product variant is no longer available. Please re-add it.' });
      }
      const availableStock = variant.stock;

      if (parseInt(quantity) > availableStock) {
        return res.json({ status: false, message: `Only ${availableStock} units available in stock.` });
      }

      await prisma.cart.update({ where: { id: parseInt(cartId) }, data: { quantity: parseInt(quantity) } });
    }
    res.json({ status: true, message: 'Cart updated' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Remove item
router.delete('/remove/:id', async (req, res) => {
  try {
    await prisma.cart.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ status: true, message: 'Removed from cart' });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

// Calculate totals (Backend Source of Truth)
const { calculateOrderTotals } = require('../utils/pricing');
const { isNeopaceCouponCode, validateNeopaceCoupon } = require('../utils/neopaceCouponClient');

router.post('/calculate', async (req, res) => {
  try {
    const { couponCode, useYogisPoints = false } = req.body;
    let identifier, type;
    const guestSessionId = req.headers['x-guest-session-id'] || req.sessionID;

    if (req.session.userId) {
      identifier = req.session.userId;
      type = 'userId';
    } else if (guestSessionId) {
      identifier = guestSessionId;
      type = 'sessionId';
    } else {
      return res.json({ status: false, message: 'No session or user found' });
    }

    if (isNeopaceCouponCode(couponCode) && type === 'userId') {
      const pricing = await calculateOrderTotals(identifier, type, 'NONE', Boolean(useYogisPoints));
      const user = await prisma.user.findUnique({ where: { id: identifier }, select: { phone: true } });
      const cartItems = await prisma.cart.findMany({
        where: { userId: identifier },
        include: { product: { include: { category: true } }, variant: true }
      });
      const normalizedCode = String(couponCode).trim().toUpperCase();
      const valRes = await validateNeopaceCoupon({
        code: normalizedCode,
        canonicalUserId: user?.phone || '',
        hasNativeDiscount: false,
        cartItems
      });
      if (valRes.ok) {
        const discountMinor = Number(valRes.data?.discountAmountMinor || 0);
        const discountRupees = Math.round((discountMinor / 100) * 100) / 100;
        pricing.discountAmount = Math.round((pricing.discountAmount + discountRupees) * 100) / 100;
        pricing.total = Math.max(0, Math.round((pricing.total - discountRupees) * 100) / 100);
        pricing.grandTotal = pricing.total;
        pricing.discountType = pricing.yogisPointsDiscount > 0 ? 'COUPON_AND_POINTS' : 'NEOPACE_COUPON';
        pricing.coupon = {
          code: normalizedCode,
          source: 'neopace',
          discountAmountMinor: discountMinor,
          remainingUses: valRes.data?.remainingUses
        };
      } else {
        pricing.couponError = valRes.errorMessage || 'Coupon could not be applied';
      }
      return res.json({ status: true, pricing });
    }

    const pricing = await calculateOrderTotals(identifier, type, couponCode || null, Boolean(useYogisPoints));
    res.json({ status: true, pricing });
  } catch (e) {
    res.json({ status: false, message: e.message });
  }
});

module.exports = router;
