import React from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { getAssetUrl } from '../api';

const HIDDEN_ROUTE_PREFIXES = [
    '/cart',
    '/checkout',
    '/payment',
    '/login',
    '/delivery',
    '/blogs/admin',
    '/invoice',
    '/order-success'
];

const FloatingCartBar = () => {
    const {
        cartItems,
        totalQuantity,
        cartTotal,
        pricing,
        isCartDrawerOpen,
        openCartDrawer
    } = useCart();
    const location = useLocation();

    const isHiddenRoute = HIDDEN_ROUTE_PREFIXES.some(prefix =>
        location.pathname === prefix || location.pathname.startsWith(prefix + '/')
    );

    if (isHiddenRoute || isCartDrawerOpen || !cartItems || cartItems.length === 0 || totalQuantity === 0) {
        return null;
    }

    // Show up to 3 unique thumbnails in overlapping circles
    const thumbnails = [];
    const seenProductIds = new Set();
    for (const item of cartItems) {
        const pid = item.productId || item.product?.id;
        if (!seenProductIds.has(pid)) {
            seenProductIds.add(pid);
            thumbnails.push({
                id: item.id,
                name: item.product?.name || 'Product',
                src: item.product?.image
                    ? getAssetUrl(item.product.image)
                    : '/assets/imgs/theme/placeholder.png'
            });
        }
        if (thumbnails.length >= 3) break;
    }

    const displayTotal = pricing && !pricing.isInitialLoading && pricing.grandTotal > 0
        ? Math.round(pricing.grandTotal)
        : Math.round(cartTotal || 0);

    const shippingCost = pricing && !pricing.isInitialLoading ? Number(pricing.shipping || 0) : null;
    const deliveryLabel = shippingCost === null
        ? 'Calculating...'
        : shippingCost === 0
            ? 'Free delivery'
            : `Delivery ₹${Math.round(shippingCost)}`;

    return (
        <>
            <style dangerouslySetInnerHTML={{
                __html: `
                    @keyframes floatingCartSlideUp {
                        from {
                            opacity: 0;
                            transform: translate(-50%, 24px);
                        }
                        to {
                            opacity: 1;
                            transform: translate(-50%, 0);
                        }
                    }
                    .floating-cart-pill {
                        position: fixed;
                        bottom: 20px;
                        left: 50%;
                        transform: translateX(-50%);
                        z-index: 10050;
                        background-color: #0A6738;
                        color: #FFFFFF;
                        border-radius: 999px;
                        padding: 8px 10px 8px 12px;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 14px;
                        min-width: 340px;
                        max-width: calc(100vw - 24px);
                        box-shadow: 0 12px 32px rgba(10, 103, 56, 0.35), 0 4px 12px rgba(0, 0, 0, 0.14);
                        font-family: 'Poppins', sans-serif;
                        animation: floatingCartSlideUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                        cursor: pointer;
                    }
                    .floating-cart-pill:hover .floating-cart-view-btn {
                        background-color: #F0FDF4;
                    }
                    .floating-cart-thumbs {
                        display: flex;
                        align-items: center;
                        flex-shrink: 0;
                    }
                    .floating-cart-thumb {
                        width: 42px;
                        height: 42px;
                        border-radius: 50%;
                        object-fit: cover;
                        background-color: #FFFFFF;
                        border: 2px solid #FFFFFF;
                        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
                    }
                    .floating-cart-thumb + .floating-cart-thumb {
                        margin-left: -14px;
                    }
                    .floating-cart-info {
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        min-width: 0;
                        flex: 1;
                    }
                    .floating-cart-count {
                        font-size: 14px;
                        font-weight: 700;
                        color: #FFFFFF;
                        line-height: 1.25;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    }
                    .floating-cart-sub {
                        font-size: 12px;
                        font-weight: 500;
                        color: rgba(255, 255, 255, 0.9);
                        line-height: 1.3;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        margin-top: 1px;
                    }
                    .floating-cart-view-btn {
                        background-color: #FFFFFF;
                        color: #0A6738;
                        border: none;
                        border-radius: 999px;
                        padding: 10px 18px;
                        font-size: 13px;
                        font-weight: 700;
                        font-family: 'Poppins', sans-serif;
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                        cursor: pointer;
                        white-space: nowrap;
                        flex-shrink: 0;
                        transition: background-color 0.2s ease, transform 0.15s ease;
                        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
                    }
                    .floating-cart-view-btn:active {
                        transform: scale(0.97);
                    }
                    @media (max-width: 480px) {
                        .floating-cart-pill {
                            bottom: 14px;
                            min-width: 0;
                            width: calc(100vw - 24px);
                            padding: 7px 8px 7px 10px;
                            gap: 10px;
                        }
                        .floating-cart-thumb {
                            width: 36px;
                            height: 36px;
                        }
                        .floating-cart-thumb + .floating-cart-thumb {
                            margin-left: -12px;
                        }
                        .floating-cart-count {
                            font-size: 13px;
                        }
                        .floating-cart-sub {
                            font-size: 11px;
                        }
                        .floating-cart-view-btn {
                            padding: 9px 14px;
                            font-size: 12px;
                        }
                    }
                `
            }} />

            <div
                className="floating-cart-pill"
                onClick={openCartDrawer}
                role="button"
                tabIndex={0}
                aria-label="Open Cart Summary"
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openCartDrawer();
                    }
                }}
            >
                <div className="floating-cart-thumbs">
                    {thumbnails.map((thumb, idx) => (
                        <img
                            key={thumb.id || idx}
                            src={thumb.src}
                            alt={thumb.name}
                            className="floating-cart-thumb"
                            style={{ zIndex: thumbnails.length - idx }}
                        />
                    ))}
                </div>

                <div className="floating-cart-info">
                    <span className="floating-cart-count">
                        {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'} added
                    </span>
                    <span className="floating-cart-sub">
                        ₹{displayTotal} &bull; {deliveryLabel}
                    </span>
                </div>

                <button
                    type="button"
                    className="floating-cart-view-btn"
                    onClick={(e) => {
                        e.stopPropagation();
                        openCartDrawer();
                    }}
                >
                    <span>View Cart</span>
                    <ArrowRight size={15} strokeWidth={2.5} />
                </button>
            </div>
        </>
    );
};

export default FloatingCartBar;
