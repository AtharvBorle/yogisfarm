import { useState, useEffect } from 'react';
import api from '../api';

let cachedPointsConfig = null;
let pointsStatusPromise = null;

const getInitialPointsConfig = async () => {
  if (cachedPointsConfig !== null) return cachedPointsConfig;
  if (!pointsStatusPromise) {
    pointsStatusPromise = api.get('/points/status')
      .then(res => {
        if (res.data?.status && res.data?.enabled) {
          cachedPointsConfig = {
            enabled: true,
            pointsPerOrder: res.data.pointsPerOrder || 0,
            minOrderValue: res.data.minimumCartValue || res.data.minOrderValue || 0,
            minPoints: res.data.minimumRedeemablePoints || res.data.minPoints || 0,
            minimumCartValue: res.data.minimumCartValue || 0,
            minimumRedeemablePoints: res.data.minimumRedeemablePoints || 0,
            conversionPoints: res.data.conversionPoints || 100,
            conversionRupees: res.data.conversionRupees || 100
          };
        } else {
          cachedPointsConfig = { enabled: false, pointsPerOrder: 0, minOrderValue: 0, minPoints: 0 };
        }
        return cachedPointsConfig;
      })
      .catch(() => ({ enabled: false, pointsPerOrder: 0, minOrderValue: 0, minPoints: 0 }));
  }
  return pointsStatusPromise;
};

/**
 * Centralized pricing hook for Yogis Farm frontend.
 * 
 * SINGLE SOURCE OF TRUTH (Fetches directly from backend API).
 * Used by: Cart, Checkout, Payment pages.
 * 
 * @param {Array} cartItems - Cart items
 * @param {string|null} couponCode - Applied coupon code
 * @param {boolean} useYogisPoints - Whether to redeem available Yogis Points
 * @returns {Object} Pricing details including pointsEarned & pointsPerOrder
 */
export function useOrderPricing(cartItems, couponCode = null, useYogisPoints = false) {
  const [pricing, setPricing] = useState({
    mrpTotal: 0,
    productDiscountTotal: 0,
    offerPriceSum: 0,
    subtotalBase: 0,
    totalTax: 0,
    shipping: 0,
    shippingThreshold: 0,
    shippingCharge: 0,
    discountAmount: 0,
    grandTotal: 0,
    orderItems: [],
    coupon: null,
    yogisPointsUsed: 0,
    yogisPointsDiscount: 0,
    discountType: null,
    yogisPoints: cachedPointsConfig || null,
    pointsEarned: cachedPointsConfig?.pointsPerOrder || 0,
    pointsPerOrder: cachedPointsConfig?.pointsPerOrder || 0
  });
  const [loading, setLoading] = useState(true);
  const [hasCalculatedOnce, setHasCalculatedOnce] = useState(false);
  const [lastCalculatedCouponCode, setLastCalculatedCouponCode] = useState(null);
  const [lastCalculatedUsePoints, setLastCalculatedUsePoints] = useState(false);

  useEffect(() => {
    if (cachedPointsConfig === null) {
      getInitialPointsConfig().then(cfg => {
        if (cfg) {
          setPricing(prev => ({
            ...prev,
            yogisPoints: prev.yogisPoints || cfg,
            pointsPerOrder: prev.pointsPerOrder || cfg.pointsPerOrder,
            pointsEarned: prev.pointsEarned || cfg.pointsPerOrder
          }));
        }
      });
    }
  }, []);

  useEffect(() => {
    if (!cartItems || cartItems.length === 0) {
      setPricing(prev => ({
        mrpTotal: 0,
        productDiscountTotal: 0,
        offerPriceSum: 0,
        subtotalBase: 0,
        totalTax: 0,
        shipping: 0,
        shippingThreshold: 0,
        shippingCharge: 0,
        discountAmount: 0,
        grandTotal: 0,
        orderItems: [],
        coupon: null,
        yogisPointsUsed: 0,
        yogisPointsDiscount: 0,
        discountType: null,
        yogisPoints: null,
        pointsEarned: 0,
        pointsPerOrder: prev.pointsPerOrder || 0
      }));
      setLastCalculatedCouponCode(null);
      setLastCalculatedUsePoints(false);
      setHasCalculatedOnce(false);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);

    api.post('/cart/calculate', { couponCode, useYogisPoints: Boolean(useYogisPoints) })
      .then(res => {
        if (isMounted && res.data.status) {
          const p = res.data.pricing;
          const earned = p.pointsEarned !== undefined 
            ? p.pointsEarned 
            : (p.pointsPerOrder || 0);
          const perOrder = p.pointsPerOrder !== undefined 
            ? p.pointsPerOrder 
            : earned;
          
          if (perOrder > 0) {
            if (cachedPointsConfig) {
              cachedPointsConfig.pointsPerOrder = perOrder;
            } else {
              cachedPointsConfig = { enabled: true, pointsPerOrder: perOrder, minOrderValue: 0, minPoints: 0 };
            }
          }

          const items = p.orderItems || [];
          const mrpTotal = items.reduce((sum, item) => sum + ((Number(item.mrp) || 0) * (Number(item.quantity) || 0)), 0);
          const productDiscountTotal = items.reduce((sum, item) => sum + (Number(item.productDiscount) || 0), 0);

          setPricing({
            mrpTotal,
            productDiscountTotal,
            offerPriceSum: p.offerPriceSum,
            subtotalBase: p.subtotal,
            totalTax: p.totalTax,
            shipping: p.shipping,
            shippingThreshold: p.shippingThreshold || 0,
            shippingCharge: p.shippingCharge || 0,
            discountAmount: p.discountAmount,
            grandTotal: p.grandTotal,
            orderItems: items,
            coupon: p.coupon,
            yogisPointsUsed: p.yogisPointsUsed || 0,
            yogisPointsDiscount: p.yogisPointsDiscount || 0,
            discountType: p.discountType || null,
            yogisPoints: p.yogisPoints || null,
            pointsEarned: earned,
            pointsPerOrder: perOrder
          });
          setHasCalculatedOnce(true);
        }
      })
      .catch(console.error)
      .finally(() => {
        if (isMounted) {
          setLastCalculatedCouponCode(couponCode);
          setLastCalculatedUsePoints(Boolean(useYogisPoints));
          setLoading(false);
        }
      });

    return () => { isMounted = false; };
  }, [cartItems, couponCode, useYogisPoints]);

  const isOutofSync = couponCode !== lastCalculatedCouponCode || Boolean(useYogisPoints) !== lastCalculatedUsePoints;
  const effectiveLoading = loading || isOutofSync;

  return {
    ...pricing,
    loading: effectiveLoading,
    isInitialLoading: effectiveLoading && !hasCalculatedOnce,
    hasCalculatedOnce
  };
}
