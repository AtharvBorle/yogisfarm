import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X, Plus, Minus, Trash2, Truck, Tag, ShoppingBag, ArrowRight } from 'lucide-react';
import api, { getAssetUrl } from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useImageLightbox } from '../context/ImageLightboxContext';
import EarnCoinsNotice from './EarnCoinsNotice';
import RedeemPointsNotice from './RedeemPointsNotice';
import ImageZoomButton from './ImageZoomButton';

const formatCurrency = (val) => {
    const num = Number(val) || 0;
    return Number.isInteger(num) ? num.toString() : num.toFixed(2);
};

const CartDrawer = () => {
    const {
        cartItems,
        totalQuantity,
        cartTotal,
        pricing,
        isCartDrawerOpen,
        closeCartDrawer,
        addToCart,
        updateQuantity,
        removeFromCart
    } = useCart();
    const { user } = useAuth();
    const { openLightbox } = useImageLightbox();
    const navigate = useNavigate();
    const billDetailsRef = useRef(null);

    const [recommendedProducts, setRecommendedProducts] = useState([]);
    const [couponSuggestions, setCouponSuggestions] = useState([]);
    const [lockedExcludeIds, setLockedExcludeIds] = useState(null);
    const [prevDrawerOpen, setPrevDrawerOpen] = useState(false);

    // Snapshot cart product IDs on open->close / close->open transition so upsell cards stay stable
    if (isCartDrawerOpen !== prevDrawerOpen) {
        setPrevDrawerOpen(isCartDrawerOpen);
        setLockedExcludeIds(isCartDrawerOpen ? new Set(cartItems.map(i => i.productId || i.product?.id)) : null);
    }

    // Lock body scroll & handle Escape key when drawer is open
    useEffect(() => {
        if (!isCartDrawerOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                closeCartDrawer();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isCartDrawerOpen, closeCartDrawer]);

    // Pre-fetch recommendations on mount & refresh if empty when drawer opens
    useEffect(() => {
        if (!isCartDrawerOpen && recommendedProducts.length > 0) return;

        let active = true;
        if (recommendedProducts.length === 0) {
            api.get('/products?popular=true&limit=10')
                .then(async (res) => {
                    let list = res.data?.status ? (res.data.products || []) : [];
                    if (list.length < 4) {
                        const fallbackRes = await api.get('/products?limit=10').catch(() => null);
                        if (fallbackRes?.data?.status && Array.isArray(fallbackRes.data.products)) {
                            const existingIds = new Set(list.map(p => p.id));
                            for (const p of fallbackRes.data.products) {
                                if (!existingIds.has(p.id)) list.push(p);
                            }
                        }
                    }
                    if (active) {
                        setRecommendedProducts(list);
                    }
                })
                .catch(() => {});
        }

        if (isCartDrawerOpen) {
            api.get('/coupons/suggestions')
                .then((res) => {
                    if (active && res.data?.status) {
                        setCouponSuggestions(res.data.suggestions || []);
                    }
                })
                .catch(() => {});
        }

        return () => {
            active = false;
        };
    }, [isCartDrawerOpen, cartItems.length, recommendedProducts.length]);

    if (!isCartDrawerOpen) return null;

    const {
        mrpTotal = 0,
        productDiscountTotal = 0,
        offerPriceSum = 0,
        subtotalBase = 0,
        totalTax = 0,
        shipping = 0,
        shippingThreshold = 0,
        shippingCharge = 0,
        discountAmount = 0,
        yogisPointsDiscount = 0,
        grandTotal = 0,
        coupon = null,
        yogisPoints = null,
        pointsEarned = 0,
        pointsPerOrder = 0,
        isInitialLoading: pricingLoading = false
    } = pricing || {};

    const effectiveOfferSum = pricingLoading ? cartTotal : (offerPriceSum || cartTotal);
    const coinsReward = pointsEarned || pointsPerOrder || 0;
    const displayGrandTotal = pricingLoading ? Math.round(cartTotal || 0) : Math.round(grandTotal || 0);

    // Compute free-delivery progress
    const hasFreeDelivery = !pricingLoading && shipping === 0;
    const needsMoreForFreeDelivery = !pricingLoading && shipping > 0 && shippingThreshold > 0;
    const remainingForFreeDelivery = needsMoreForFreeDelivery
        ? Math.max(1, Math.ceil(shippingThreshold - effectiveOfferSum))
        : 0;
    const deliveryProgressPct = hasFreeDelivery
        ? 100
        : shippingThreshold > 0
            ? Math.min(100, Math.max(6, Math.round((effectiveOfferSum / shippingThreshold) * 100)))
            : 0;

    // Exclude items that were already in cart when drawer opened so upsell cards stay stable when adding/updating
    const cartProductIds = lockedExcludeIds || new Set(cartItems.map(i => i.productId || i.product?.id));
    const stockedRecommended = recommendedProducts.filter(p => {
        const variants = p.variants || [];
        if (variants.length === 0) return (p.stock === undefined || p.stock > 0);
        return variants.some(v => v.stock === undefined || v.stock > 0);
    });
    const upsellProducts = stockedRecommended.filter(p => !cartProductIds.has(p.id));
    const displayUpsells = (upsellProducts.length > 0 ? upsellProducts : stockedRecommended).slice(0, 6);

    const handleScrollToBill = () => {
        if (billDetailsRef.current) {
            billDetailsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const handleCheckout = () => {
        closeCartDrawer();
        if (user) {
            navigate('/checkout');
        } else {
            navigate('/login?redirect=/checkout');
        }
    };

    return (
        <>
            <style dangerouslySetInnerHTML={{
                __html: `
                    @keyframes cartDrawerSlideIn {
                        from {
                            transform: translateX(100%);
                        }
                        to {
                            transform: translateX(0);
                        }
                    }
                    @keyframes cartBackdropFadeIn {
                        from {
                            opacity: 0;
                        }
                        to {
                            opacity: 1;
                        }
                    }
                    .cart-drawer-backdrop {
                        position: fixed;
                        inset: 0;
                        background-color: rgba(0, 0, 0, 0.45);
                        z-index: 10100;
                        display: flex;
                        justify-content: flex-end;
                        animation: cartBackdropFadeIn 0.2s ease-out;
                    }
                    .cart-drawer-panel {
                        width: 100%;
                        max-width: 430px;
                        height: 100dvh;
                        background-color: #F3F5F4;
                        display: flex;
                        flex-direction: column;
                        box-shadow: -8px 0 32px rgba(0, 0, 0, 0.18);
                        font-family: 'Poppins', sans-serif;
                        animation: cartDrawerSlideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                    }
                    .cart-drawer-scroll > * {
                        flex-shrink: 0;
                    }
                    .cart-drawer-scroll::-webkit-scrollbar {
                        width: 5px;
                        height: 5px;
                    }
                    .cart-drawer-scroll::-webkit-scrollbar-thumb {
                        background: #D1D5DB;
                        border-radius: 999px;
                    }
                    .cart-drawer-upsell-scroll::-webkit-scrollbar {
                        height: 4px;
                    }
                    .cart-drawer-upsell-scroll::-webkit-scrollbar-thumb {
                        background: #D1D5DB;
                        border-radius: 999px;
                    }
                `
            }} />

            <div className="cart-drawer-backdrop" onClick={closeCartDrawer}>
                <div
                    className="cart-drawer-panel"
                    onClick={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Your Cart"
                >
                    {/* Header */}
                    <div style={{
                        backgroundColor: '#FFFFFF',
                        padding: '14px 16px',
                        borderBottom: '1px solid #EAEAEA',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexShrink: 0
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <button
                                type="button"
                                onClick={closeCartDrawer}
                                aria-label="Back"
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    padding: '4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#1F2937',
                                    cursor: 'pointer'
                                }}
                            >
                                <ChevronLeft size={20} strokeWidth={2.2} />
                            </button>
                            <h3 style={{
                                margin: 0,
                                fontSize: '16px',
                                fontWeight: '700',
                                color: '#111827',
                                fontFamily: 'Poppins, sans-serif'
                            }}>
                                Your Cart
                            </h3>
                            <span style={{
                                backgroundColor: '#E8F5E9',
                                color: '#0A6738',
                                fontSize: '11px',
                                fontWeight: '600',
                                padding: '2px 9px',
                                borderRadius: '999px'
                            }}>
                                {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={closeCartDrawer}
                            aria-label="Close Cart"
                            style={{
                                background: 'none',
                                border: 'none',
                                padding: '4px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#6B7280',
                                cursor: 'pointer'
                            }}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Scrollable Body */}
                    <div
                        className="cart-drawer-scroll"
                        style={{
                            flex: 1,
                            overflowY: 'auto',
                            padding: '12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '12px'
                        }}
                    >
                        {cartItems.length === 0 ? (
                            <div style={{
                                backgroundColor: '#FFFFFF',
                                borderRadius: '12px',
                                padding: '40px 20px',
                                textAlign: 'center',
                                border: '1px solid #EAEAEA',
                                marginTop: '20px'
                            }}>
                                <div style={{
                                    width: '56px',
                                    height: '56px',
                                    borderRadius: '50%',
                                    backgroundColor: '#E8F5E9',
                                    color: '#0A6738',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginBottom: '12px'
                                }}>
                                    <ShoppingBag size={26} />
                                </div>
                                <h5 style={{ fontWeight: '700', color: '#1F2937', marginBottom: '6px' }}>Your cart is empty</h5>
                                <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '18px' }}>
                                    Browse our farm-fresh products and add items to your cart.
                                </p>
                                <Link
                                    to="/shop"
                                    onClick={closeCartDrawer}
                                    style={{
                                        display: 'inline-block',
                                        backgroundColor: '#0A6738',
                                        color: '#FFFFFF',
                                        padding: '10px 24px',
                                        borderRadius: '8px',
                                        fontWeight: '600',
                                        fontSize: '13px',
                                        textDecoration: 'none'
                                    }}
                                >
                                    Browse Shop
                                </Link>
                            </div>
                        ) : (
                            <>
                                {/* 1. Free Delivery Progress / Unlocked Card */}
                                {(shippingThreshold > 0 || hasFreeDelivery) && (
                                    <div style={{
                                        backgroundColor: '#FFFFFF',
                                        borderRadius: '12px',
                                        padding: '13px 15px',
                                        border: '1px solid #EAEAEA'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '9px' }}>
                                            <div style={{
                                                width: '30px',
                                                height: '30px',
                                                borderRadius: '8px',
                                                backgroundColor: '#E8F5E9',
                                                color: '#0A6738',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0
                                            }}>
                                                <Truck size={16} />
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontSize: '13px', fontWeight: '700', color: '#0A6738', lineHeight: '1.3' }}>
                                                    {pricingLoading
                                                        ? 'Checking delivery status...'
                                                        : hasFreeDelivery
                                                            ? 'Yay! FREE delivery unlocked'
                                                            : `Add ₹${remainingForFreeDelivery} more for FREE delivery`}
                                                </div>
                                                {!pricingLoading && (
                                                    <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '1px' }}>
                                                        {hasFreeDelivery
                                                            ? (shippingCharge > 0
                                                                ? `You saved ₹${Math.round(shippingCharge)} on delivery`
                                                                : 'Free delivery applied to this order')
                                                            : `Delivery fee: ₹${Math.round(shipping)} (Free above ₹${Math.round(shippingThreshold)})`}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div style={{
                                            width: '100%',
                                            height: '5px',
                                            backgroundColor: '#E5E7EB',
                                            borderRadius: '999px',
                                            overflow: 'hidden'
                                        }}>
                                            <div style={{
                                                width: `${deliveryProgressPct}%`,
                                                height: '100%',
                                                backgroundColor: '#0A6738',
                                                borderRadius: '999px',
                                                transition: 'width 0.35s ease'
                                            }} />
                                        </div>
                                    </div>
                                )}

                                {/* 2. Cart Items Card */}
                                <div style={{
                                    backgroundColor: '#FFFFFF',
                                    borderRadius: '12px',
                                    border: '1px solid #EAEAEA',
                                    overflow: 'hidden'
                                }}>
                                    <div>
                                        {cartItems.map((item, idx) => {
                                            const offerPrice = item.variant
                                                ? parseFloat(item.variant.salePrice || item.variant.price || 0)
                                                : parseFloat(item.product?.salePrice || item.product?.price || 0);
                                            const mrpPrice = item.variant
                                                ? parseFloat(item.variant.price || offerPrice)
                                                : parseFloat(item.product?.price || offerPrice);
                                            const lineOffer = offerPrice * item.quantity;
                                            const lineMrp = mrpPrice * item.quantity;
                                            const hasItemDiscount = mrpPrice > offerPrice;
                                            const pctOff = hasItemDiscount
                                                ? Math.round(((mrpPrice - offerPrice) / mrpPrice) * 100)
                                                : 0;
                                            const stockLimit = item.variant?.stock ?? item.product?.stock ?? 999;

                                            return (
                                                <div
                                                    key={item.id}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '12px',
                                                        padding: '13px 14px',
                                                        borderBottom: idx < cartItems.length - 1 ? '1px solid #F3F4F6' : 'none'
                                                    }}
                                                >
                                                    <Link
                                                        to={`/product/${item.product?.slug}`}
                                                        onClick={closeCartDrawer}
                                                        style={{ flexShrink: 0 }}
                                                    >
                                                        <img
                                                            src={item.product?.image ? getAssetUrl(item.product.image) : '/assets/imgs/theme/placeholder.png'}
                                                            alt={item.product?.name || 'Product'}
                                                            style={{
                                                                width: '58px',
                                                                height: '58px',
                                                                objectFit: 'cover',
                                                                borderRadius: '8px',
                                                                border: '1px solid #F0F0F0',
                                                                backgroundColor: '#FAFAFA'
                                                            }}
                                                        />
                                                    </Link>

                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <Link
                                                            to={`/product/${item.product?.slug}`}
                                                            onClick={closeCartDrawer}
                                                            style={{
                                                                display: '-webkit-box',
                                                                WebkitLineClamp: 2,
                                                                WebkitBoxOrient: 'vertical',
                                                                overflow: 'hidden',
                                                                fontSize: '13px',
                                                                fontWeight: '600',
                                                                color: '#111827',
                                                                textDecoration: 'none',
                                                                lineHeight: '1.3',
                                                                marginBottom: '4px'
                                                            }}
                                                        >
                                                            {item.product?.name}
                                                        </Link>

                                                        {item.variant?.name && (
                                                            <span style={{
                                                                display: 'inline-block',
                                                                fontSize: '10px',
                                                                fontWeight: '500',
                                                                color: '#4B5563',
                                                                backgroundColor: '#F3F4F6',
                                                                padding: '2px 7px',
                                                                borderRadius: '4px',
                                                                marginBottom: '5px'
                                                            }}>
                                                                {item.variant.name}
                                                            </span>
                                                        )}

                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                                            <span style={{ fontSize: '13px', fontWeight: '700', color: '#111827' }}>
                                                                ₹{formatCurrency(lineOffer)}
                                                            </span>
                                                            {hasItemDiscount && (
                                                                <>
                                                                    <del style={{ fontSize: '11px', color: '#9CA3AF' }}>
                                                                        ₹{formatCurrency(lineMrp)}
                                                                    </del>
                                                                    {pctOff > 0 && (
                                                                        <span style={{
                                                                            fontSize: '10px',
                                                                            fontWeight: '700',
                                                                            color: '#0A6738',
                                                                            backgroundColor: '#E8F5E9',
                                                                            padding: '1px 5px',
                                                                            borderRadius: '4px'
                                                                        }}>
                                                                            {pctOff}% off
                                                                        </span>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Stepper + Delete */}
                                                    <div style={{
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        alignItems: 'flex-end',
                                                        gap: '8px',
                                                        flexShrink: 0
                                                    }}>
                                                        <div style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            border: '1px solid #0A6738',
                                                            backgroundColor: '#F0FDF4',
                                                            borderRadius: '7px',
                                                            height: '28px',
                                                            overflow: 'hidden'
                                                        }}>
                                                            <button
                                                                type="button"
                                                                onClick={() => item.quantity > 1 ? updateQuantity(item.id, item.quantity - 1) : removeFromCart(item.id)}
                                                                aria-label="Decrease quantity"
                                                                style={{
                                                                    width: '26px',
                                                                    height: '100%',
                                                                    border: 'none',
                                                                    background: 'transparent',
                                                                    color: '#0A6738',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    cursor: 'pointer',
                                                                    padding: 0
                                                                }}
                                                            >
                                                                <Minus size={12} strokeWidth={2.5} />
                                                            </button>
                                                            <span style={{
                                                                minWidth: '22px',
                                                                textAlign: 'center',
                                                                fontSize: '12px',
                                                                fontWeight: '700',
                                                                color: '#0A6738'
                                                            }}>
                                                                {item.quantity}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => item.quantity < stockLimit && updateQuantity(item.id, item.quantity + 1)}
                                                                disabled={item.quantity >= stockLimit}
                                                                aria-label="Increase quantity"
                                                                style={{
                                                                    width: '26px',
                                                                    height: '100%',
                                                                    border: 'none',
                                                                    background: 'transparent',
                                                                    color: item.quantity >= stockLimit ? '#9CA3AF' : '#0A6738',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    cursor: item.quantity >= stockLimit ? 'not-allowed' : 'pointer',
                                                                    padding: 0
                                                                }}
                                                            >
                                                                <Plus size={12} strokeWidth={2.5} />
                                                            </button>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() => removeFromCart(item.id)}
                                                            aria-label="Remove item"
                                                            title="Remove item"
                                                            style={{
                                                                background: 'none',
                                                                border: 'none',
                                                                padding: '2px',
                                                                color: '#9CA3AF',
                                                                cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center'
                                                            }}
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Add more items link */}
                                    <div style={{
                                        borderTop: '1px solid #F3F4F6',
                                        padding: '11px 14px',
                                        textAlign: 'center'
                                    }}>
                                        <Link
                                            to="/shop"
                                            onClick={closeCartDrawer}
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '4px',
                                                color: '#0A6738',
                                                fontSize: '13px',
                                                fontWeight: '600',
                                                textDecoration: 'none'
                                            }}
                                        >
                                            <span>Add more items</span>
                                            <ChevronRight size={15} />
                                        </Link>
                                    </div>
                                </div>

                                {/* 3. You may also like */}
                                {displayUpsells.length > 0 && (
                                    <div style={{
                                        backgroundColor: '#FFFFFF',
                                        borderRadius: '12px',
                                        padding: '14px',
                                        border: '1px solid #EAEAEA',
                                        flexShrink: 0
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: '11px'
                                        }}>
                                            <h6 style={{
                                                margin: 0,
                                                fontSize: '14px',
                                                fontWeight: '700',
                                                color: '#111827',
                                                fontFamily: 'Poppins, sans-serif'
                                            }}>
                                                You may also like
                                            </h6>
                                            <Link
                                                to="/shop"
                                                onClick={closeCartDrawer}
                                                style={{
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    color: '#0A6738',
                                                    textDecoration: 'none'
                                                }}
                                            >
                                                See all
                                            </Link>
                                        </div>

                                        <div
                                            className="cart-drawer-upsell-scroll"
                                            style={{
                                                display: 'flex',
                                                gap: '10px',
                                                overflowX: 'auto',
                                                paddingBottom: '4px'
                                            }}
                                        >
                                            {displayUpsells.map((prod) => {
                                                const variants = prod.variants || [];
                                                const firstVariant = variants.find(v => (v.stock ?? 1) > 0) || variants[0] || null;
                                                const prodOfferPrice = firstVariant
                                                    ? parseFloat(firstVariant.salePrice || firstVariant.price || 0)
                                                    : parseFloat(prod.salePrice || prod.price || 0);
                                                const variantId = firstVariant ? firstVariant.id : null;
                                                const variantStock = firstVariant?.stock ?? prod.stock ?? 999;
                                                const existingInCart = cartItems.find(
                                                    ci => (ci.productId || ci.product?.id) === prod.id && (variantId ? ci.variantId === variantId : !ci.variantId)
                                                );

                                                return (
                                                    <div
                                                        key={prod.id}
                                                        style={{
                                                            width: '120px',
                                                            flexShrink: 0,
                                                            border: '1px solid #ECECEC',
                                                            borderRadius: '10px',
                                                            padding: '8px',
                                                            display: 'flex',
                                                            flexDirection: 'column',
                                                            justifyContent: 'space-between',
                                                            backgroundColor: '#FFFFFF'
                                                        }}
                                                    >
                                                        <div style={{ position: 'relative', marginBottom: '6px' }}>
                                                            <Link
                                                                to={`/product/${prod.slug}`}
                                                                onClick={closeCartDrawer}
                                                                style={{ display: 'block' }}
                                                            >
                                                                <img
                                                                    src={prod.image ? getAssetUrl(prod.image) : '/assets/imgs/theme/placeholder.png'}
                                                                    alt={prod.name}
                                                                    style={{
                                                                        width: '100%',
                                                                        height: '76px',
                                                                        objectFit: 'cover',
                                                                        borderRadius: '7px',
                                                                        backgroundColor: '#F9FAFB'
                                                                    }}
                                                                />
                                                            </Link>
                                                            <ImageZoomButton
                                                                size="sm"
                                                                ariaLabel={`View full image of ${prod.name}`}
                                                                onClick={() => openLightbox({
                                                                    images: [getAssetUrl(prod.image || '/assets/imgs/theme/placeholder.png')],
                                                                    initialIndex: 0,
                                                                    title: prod.name
                                                                })}
                                                            />
                                                        </div>
                                                        <div>
                                                            <Link
                                                                to={`/product/${prod.slug}`}
                                                                onClick={closeCartDrawer}
                                                                style={{
                                                                    display: '-webkit-box',
                                                                    WebkitLineClamp: 2,
                                                                    WebkitBoxOrient: 'vertical',
                                                                    overflow: 'hidden',
                                                                    fontSize: '11px',
                                                                    fontWeight: '600',
                                                                    color: '#1F2937',
                                                                    textDecoration: 'none',
                                                                    lineHeight: '1.3',
                                                                    minHeight: '28px'
                                                                }}
                                                            >
                                                                {prod.name}
                                                            </Link>
                                                        </div>

                                                        <div style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            marginTop: '8px',
                                                            gap: '4px'
                                                        }}>
                                                            <span style={{ fontSize: '12px', fontWeight: '700', color: '#111827' }}>
                                                                ₹{Math.round(prodOfferPrice)}
                                                            </span>

                                                            {existingInCart ? (
                                                                <div style={{
                                                                    display: 'inline-flex',
                                                                    alignItems: 'center',
                                                                    border: '1px solid #0A6738',
                                                                    backgroundColor: '#F0FDF4',
                                                                    borderRadius: '5px',
                                                                    height: '24px',
                                                                    padding: '0 4px',
                                                                    gap: '5px'
                                                                }}>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => existingInCart.quantity > 1
                                                                            ? updateQuantity(existingInCart.id, existingInCart.quantity - 1)
                                                                            : removeFromCart(existingInCart.id)}
                                                                        style={{ border: 'none', background: 'none', color: '#0A6738', fontWeight: '700', fontSize: '12px', padding: 0, cursor: 'pointer' }}
                                                                    >
                                                                        -
                                                                    </button>
                                                                    <span style={{ fontSize: '11px', fontWeight: '700', color: '#0A6738' }}>
                                                                        {existingInCart.quantity}
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => existingInCart.quantity < variantStock && updateQuantity(existingInCart.id, existingInCart.quantity + 1)}
                                                                        disabled={existingInCart.quantity >= variantStock}
                                                                        style={{ border: 'none', background: 'none', color: existingInCart.quantity >= variantStock ? '#9CA3AF' : '#0A6738', fontWeight: '700', fontSize: '12px', padding: 0, cursor: 'pointer' }}
                                                                    >
                                                                        +
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => addToCart(prod.id, variantId, 1)}
                                                                    style={{
                                                                        backgroundColor: '#FFFFFF',
                                                                        color: '#0A6738',
                                                                        border: '1px solid #0A6738',
                                                                        borderRadius: '6px',
                                                                        padding: '3px 9px',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        cursor: 'pointer',
                                                                        whiteSpace: 'nowrap'
                                                                    }}
                                                                >
                                                                    + Add
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* 4. Bill Details Card */}
                                <div
                                    ref={billDetailsRef}
                                    style={{
                                        backgroundColor: '#FFFFFF',
                                        borderRadius: '12px',
                                        padding: '15px',
                                        border: '1px solid #EAEAEA',
                                        flexShrink: 0
                                    }}
                                >
                                    <h6 style={{
                                        margin: '0 0 12px 0',
                                        fontSize: '14px',
                                        fontWeight: '700',
                                        color: '#111827',
                                        fontFamily: 'Poppins, sans-serif'
                                    }}>
                                        Bill details
                                    </h6>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                        {productDiscountTotal > 0 && (
                                            <>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                                                    <span>Item total (MRP)</span>
                                                    <span style={{ fontWeight: '600', color: '#111827' }}>
                                                        ₹{pricingLoading ? '...' : formatCurrency(mrpTotal)}
                                                    </span>
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                                                    <span>Product discount</span>
                                                    <span style={{ fontWeight: '600', color: '#0A6738' }}>
                                                        -₹{pricingLoading ? '...' : formatCurrency(productDiscountTotal)}
                                                    </span>
                                                </div>
                                            </>
                                        )}

                                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                                            <span>Subtotal (Excl. GST)</span>
                                            <span style={{ fontWeight: '600', color: '#111827' }}>
                                                ₹{pricingLoading ? '...' : (subtotalBase || 0).toFixed(2)}
                                            </span>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                                            <span>Total Applicable GST</span>
                                            <span style={{ fontWeight: '600', color: '#111827' }}>
                                                ₹{pricingLoading ? '...' : (totalTax || 0).toFixed(2)}
                                            </span>
                                        </div>

                                        {discountAmount > 0 && (
                                            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                                                <span>Coupon discount {coupon?.code ? `(${coupon.code})` : ''}</span>
                                                <span style={{ fontWeight: '600', color: '#0A6738' }}>
                                                    -₹{formatCurrency(discountAmount)}
                                                </span>
                                            </div>
                                        )}

                                        {yogisPointsDiscount > 0 && (
                                            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                                                <span>Yogis Points discount</span>
                                                <span style={{ fontWeight: '600', color: '#0A6738' }}>
                                                    -₹{formatCurrency(yogisPointsDiscount)}
                                                </span>
                                            </div>
                                        )}

                                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4B5563' }}>
                                            <span>Delivery fee</span>
                                            <span>
                                                {pricingLoading ? (
                                                    '...'
                                                ) : shipping === 0 ? (
                                                    <>
                                                        {shippingCharge > 0 && (
                                                            <del style={{ color: '#9CA3AF', marginRight: '6px' }}>
                                                                ₹{Math.round(shippingCharge)}
                                                            </del>
                                                        )}
                                                        <strong style={{ color: '#0A6738' }}>FREE</strong>
                                                    </>
                                                ) : (
                                                    <span style={{ fontWeight: '600', color: '#111827' }}>
                                                        ₹{formatCurrency(shipping)}
                                                    </span>
                                                )}
                                            </span>
                                        </div>

                                        <div style={{ height: '1px', backgroundColor: '#EFEFEF', margin: '4px 0' }} />

                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            fontSize: '14px',
                                            fontWeight: '700',
                                            color: '#111827'
                                        }}>
                                            <span>To pay</span>
                                            <span>₹{displayGrandTotal}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* 5. Coins, Points & Coupon Info (placed last below To pay) */}
                                {(coupon && discountAmount > 0) ? (
                                    <div style={{
                                        backgroundColor: '#F0FDF4',
                                        border: '1px dashed #16A34A',
                                        borderRadius: '10px',
                                        padding: '11px 14px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        flexShrink: 0
                                    }}>
                                        <Tag size={16} color="#0A6738" style={{ flexShrink: 0 }} />
                                        <div style={{ fontSize: '12px', color: '#0A6738', lineHeight: '1.35' }}>
                                            <div style={{ fontWeight: '700' }}>Coupon {coupon.code} applied!</div>
                                            <div style={{ fontSize: '11px', opacity: 0.9 }}>
                                                You saved ₹{formatCurrency(discountAmount)} on this order.
                                            </div>
                                        </div>
                                    </div>
                                ) : couponSuggestions.length > 0 ? (
                                    <div style={{
                                        backgroundColor: '#F0FDF4',
                                        border: '1px dashed #16A34A',
                                        borderRadius: '10px',
                                        padding: '11px 14px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        flexShrink: 0
                                    }}>
                                        <Tag size={16} color="#0A6738" style={{ flexShrink: 0 }} />
                                        <div style={{ fontSize: '12px', color: '#0A6738', lineHeight: '1.35' }}>
                                            <div style={{ fontWeight: '700' }}>
                                                Use code {couponSuggestions[0].code}
                                            </div>
                                            <div style={{ fontSize: '11px', opacity: 0.9 }}>
                                                {couponSuggestions[0].message}
                                            </div>
                                        </div>
                                    </div>
                                ) : null}

                                <EarnCoinsNotice coins={coinsReward} size="sm" style={{ flexShrink: 0 }} />
                                <RedeemPointsNotice
                                    yogisPoints={yogisPoints}
                                    cartTotal={effectiveOfferSum || displayGrandTotal}
                                    user={user}
                                    page="cart"
                                    size="sm"
                                    style={{ flexShrink: 0 }}
                                />
                            </>
                        )}
                    </div>

                    {/* Sticky Footer */}
                    {cartItems.length > 0 && (
                        <div style={{
                            backgroundColor: '#FFFFFF',
                            padding: '12px 16px',
                            borderTop: '1px solid #EAEAEA',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '16px',
                            flexShrink: 0,
                            boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.04)'
                        }}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{
                                    fontSize: '19px',
                                    fontWeight: '800',
                                    color: '#111827',
                                    lineHeight: '1.15'
                                }}>
                                    ₹{displayGrandTotal}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleScrollToBill}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        padding: 0,
                                        marginTop: '2px',
                                        color: '#0A6738',
                                        fontSize: '11px',
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        textAlign: 'left'
                                    }}
                                >
                                    View bill details
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={handleCheckout}
                                style={{
                                    flex: 1,
                                    maxWidth: '240px',
                                    height: '44px',
                                    backgroundColor: '#0A6738',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '10px',
                                    fontSize: '14px',
                                    fontWeight: '700',
                                    fontFamily: 'Poppins, sans-serif',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    cursor: 'pointer',
                                    boxShadow: '0 4px 12px rgba(10, 103, 56, 0.25)'
                                }}
                            >
                                <span>Checkout</span>
                                <ArrowRight size={16} strokeWidth={2.5} />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default CartDrawer;
