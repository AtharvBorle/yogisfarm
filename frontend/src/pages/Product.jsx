import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api, { getAssetUrl } from '../api';
import SliderComponent from 'react-slick';
const Slider = SliderComponent.default ? SliderComponent.default : SliderComponent;
import "slick-carousel/slick/slick.css"; 
import "slick-carousel/slick/slick-theme.css";
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import ProductCard from '../components/ProductCard';
import Breadcrumb from '../components/Breadcrumb';
import { 
    Heart, 
    ShoppingCart, 
    ShoppingBag, 
    Plus, 
    Minus, 
    Star, 
    Clock, 
    CheckCircle2, 
    Leaf, 
    ShieldCheck, 
    History,
    IndianRupee,
    ChevronLeft,
    ChevronRight,
    ChevronDown
} from 'lucide-react';
import { CorePillars, Testimonials, PartnerLogos } from '../components/FeatureBanners';
import FloatingSidebar from '../components/FloatingSidebar';
import { useSEO } from '../hooks/useSEO';
import { useImageLightbox } from '../context/ImageLightboxContext';
import ImageZoomButton from '../components/ImageZoomButton';

const NextArrow = (props) => {
    const { className, style, onClick } = props;
    return (
        <>
            <style>{`
                .slick-next::before, .slick-prev::before {
                    display: none !important;
                }
                .details-thumbnails::-webkit-scrollbar {
                    display: none !important;
                }
                .details-thumbnails {
                    -ms-overflow-style: none !important;
                    scrollbar-width: none !important;
                }
            `}</style>
            <div
                className={className}
                style={{ 
                    ...style, 
                    display: "flex", 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    background: "#F5F5F5", 
                    borderRadius: "50%", 
                    width: "50px", 
                    height: "50px",
                    zIndex: 2,
                    right: "-25px",
                    cursor: 'pointer',
                    transition: '0.3s'
                }}
                onClick={onClick}
            >
                <ChevronRight color="#000" size={24} />
            </div>
        </>
    );
};

const Product = () => {
    const { slug } = useParams();
    const [product, setProduct] = useState(null);
    const [related, setRelated] = useState([]);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);
    const [selectedVariant, setSelectedVariant] = useState(null);
    const [mainImage, setMainImage] = useState(null);
    const { addToCart, cartItems, updateQuantity, removeFromCart } = useCart();
    const { toggleWishlist, isInWishlist } = useWishlist();
    const { openLightbox } = useImageLightbox();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [newRating, setNewRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [newComment, setNewComment] = useState('');
    const [filterRating, setFilterRating] = useState('all');
    const [actionLoading, setActionLoading] = useState(false);

    useSEO({
        key: product ? `product/${product.slug || product.id}` : null,
        title: product ? product.name : 'Product Details',
        description: product && product.description
            ? product.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)
            : '',
        keywords: product ? `${product.name}, ${product.category?.name || ''}` : '',
        ogImage: product ? product.image : ''
    });

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) {
            toast.error('Please enter a review comment');
            return;
        }
        if (newComment.length > 200) {
            toast.error('Review comment cannot exceed 200 characters');
            return;
        }
        try {
            const res = await api.post('/reviews', { 
                productId: product.id, 
                rating: newRating, 
                comment: newComment 
            });
            if (res.data.status) {
                toast.success('Review submitted successfully!');
                setNewComment('');
                setNewRating(5);
                // Refresh product data to show the new review and update average rating
                api.get(`/products/${slug}`).then(response => {
                    if (response.data.status) {
                        setProduct(response.data.product);
                    }
                });
            } else {
                toast.error(res.data.message || 'Failed to submit review');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to submit review');
        }
    };

    const thumbnailsRef = useRef(null);

    const allImages = useMemo(() => {
        const list = [];
        if (product?.image) {
            list.push(product.image);
        }
        if (product?.images && product.images.length > 0) {
            product.images.forEach(img => {
                if (img.image) {
                    list.push(img.image);
                } else {
                    list.push(img);
                }
            });
        }
        return list;
    }, [product]);

    useEffect(() => {
        setLoading(true);
        api.get(`/products/${slug}`).then(res => {
            if(res.data.status) {
                setProduct(res.data.product);
                setMainImage(res.data.product.image);
                setRelated(res.data.related || []);
                const variants = res.data.product.variants || [];
                if(variants.length > 0) {
                    const firstStocked = variants.find(v => v.stock > 0) || variants[0];
                    setSelectedVariant(firstStocked);
                } else {
                    setSelectedVariant(null);
                }
            }
        }).finally(() => setLoading(false));
    }, [slug]);

    // Auto-scroll logic (2-second interval)
    useEffect(() => {
        if (allImages.length <= 1) return;

        const interval = setInterval(() => {
            setMainImage(current => {
                const currentIndex = allImages.indexOf(current);
                const nextIndex = (currentIndex + 1) % allImages.length;
                return allImages[nextIndex];
            });
        }, 2000);

        return () => clearInterval(interval);
    }, [mainImage, allImages]);

    // Scroll active thumbnail into view
    useEffect(() => {
        if (!thumbnailsRef.current || !mainImage) return;
        const container = thumbnailsRef.current;
        const activeIndex = allImages.indexOf(mainImage);
        if (activeIndex === -1) return;

        const thumbElements = container.children;
        const activeThumb = thumbElements[activeIndex];
        if (activeThumb) {
            const containerWidth = container.clientWidth;
            const thumbLeft = activeThumb.offsetLeft;
            const thumbWidth = activeThumb.clientWidth;

            container.scrollTo({
                left: thumbLeft - (containerWidth / 2) + (thumbWidth / 2),
                behavior: 'smooth'
            });
        }
    }, [mainImage, allImages]);

    if(loading) return <div className="container mt-5 text-center">Loading...</div>;
    if(!product) return <div className="container mt-5 text-center">Product not found.</div>;

    const variants = product.variants || [];
    const isOutOfStock = variants.length === 0 || (selectedVariant && selectedVariant.stock <= 0) || variants.every(v => v.stock <= 0);

    const price = selectedVariant ? (selectedVariant.salePrice || selectedVariant.price) : null;
    const oldPrice = selectedVariant?.salePrice ? selectedVariant.price : null;

    let badge = null;
    if(oldPrice) {
        const discount = Math.round(((oldPrice - price) / oldPrice) * 100);
        badge = `Save ${discount}%`;
    }

    const breadcrumbItems = [];
    if(product.category) {
        breadcrumbItems.push({ label: product.category.name, link: `/shop?category=${product.category.slug}` });
    }
    breadcrumbItems.push({ label: product.name });

    const handleAddToCart = async () => {
        if (actionLoading) return;
        setActionLoading(true);
        try {
            await addToCart(product.id, selectedVariant?.id, quantity);
        } finally {
            setActionLoading(false);
        }
    };

    const handleBuyNow = async () => {
        if (actionLoading) return;
        setActionLoading(true);
        try {
            const cartItem = cartItems?.find(item => item.product?.id === product.id && item.variantId === selectedVariant?.id);
            if (!cartItem) {
                await addToCart(product.id, selectedVariant?.id, quantity);
            }
            navigate('/checkout');
        } finally {
            setActionLoading(false);
        }
    };

    const handleWishlist = () => {
        toggleWishlist(product.id);
    };

    const inWishlist = isInWishlist(product?.id);

    const avgRatingRaw = product.reviews?.length > 0 
        ? (product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length) 
        : 5.0;

    const avgRating = Math.round(avgRatingRaw);

    const renderStars = (rating = avgRatingRaw) => {
        const rounded = Math.round(rating);
        return (
            <div className="d-inline-block" title={`${rating * 20}%`} style={{ verticalAlign: 'middle' }}>
                <span style={{ color: '#FDC040', fontSize: '16px', letterSpacing: '2px' }}>
                    {'★'.repeat(rounded)}{'☆'.repeat(5 - rounded)}
                </span>
            </div>
        );
    };

    return (
        <main className="main">
            <style dangerouslySetInnerHTML={{ __html: `
                .details-thumbnails::-webkit-scrollbar {
                    display: none !important;
                }
                .details-thumbnails {
                    -ms-overflow-style: none !important;
                    scrollbar-width: none !important;
                }
            `}} />
            <Breadcrumb items={breadcrumbItems} />
            <div className="container mb-30">
                <div className="row">
                    <div className="col-xl-10 col-lg-12 m-auto">
                        <div className="product-detail accordion-detail">
                            <div className="row mb-50 mt-30">
                                {/* Product Images */}
                                <div className="col-md-6 col-sm-12 col-xs-12 mb-md-0 mb-sm-5">
                                    <div className="detail-gallery">
                                        <div className="product-image-slider-details">
                                            <figure className="border-radius-10" style={{ border: '1px solid #eee', overflow: 'hidden', position: 'relative' }}>
                                                <img src={getAssetUrl(mainImage)} alt={product.name} style={{ width: '100%', objectFit: 'contain', aspectRatio: '1/1' }} />
                                                <ImageZoomButton
                                                    size="lg"
                                                    ariaLabel={`View full image of ${product.name}`}
                                                    onClick={() => {
                                                        const galleryImgs = allImages.length > 0 ? allImages : [mainImage || product.image].filter(Boolean);
                                                        const activeIdx = Math.max(0, galleryImgs.indexOf(mainImage));
                                                        openLightbox({
                                                            images: galleryImgs.map(im => getAssetUrl(im)),
                                                            initialIndex: activeIdx,
                                                            title: product.name
                                                        });
                                                    }}
                                                />
                                                {badge && (
                                                    <div style={{ position: 'absolute', top: 0, left: 0, background: '#0A6738', color: '#fff', padding: '8px 15px', borderRadius: '0 0 20px 0', fontSize: '14px', fontWeight: '600', fontFamily: 'Poppins' }}>
                                                        {badge}
                                                    </div>
                                                )}
                                            </figure>
                                        </div>
                                        {/* Gallery Thumbnails */}
                                        {allImages.length > 0 && (
                                            <div 
                                                className="details-thumbnails"
                                                ref={thumbnailsRef}
                                                style={{ display: 'flex', gap: '10px', marginTop: '15px', overflowX: 'auto', paddingBottom: '10px', scrollBehavior: 'smooth' }}
                                            >
                                                {allImages.map((img, idx) => (
                                                    <div 
                                                        key={idx}
                                                        onClick={() => setMainImage(img)}
                                                        style={{ 
                                                            border: mainImage === img ? '2px solid #3BB77E' : '1px solid #eee', 
                                                            borderRadius: '8px', 
                                                            cursor: 'pointer', 
                                                            overflow: 'hidden', 
                                                            width: '80px', 
                                                            minWidth: '80px', 
                                                            height: '80px', 
                                                            flexShrink: 0,
                                                            transition: 'border-color 0.2s'
                                                        }}
                                                    >
                                                        <img src={getAssetUrl(img)} alt={`Thumbnail ${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Product Info */}
                                <div className="col-md-6 col-sm-12 col-xs-12">
                                    <div className="detail-info pr-30 pl-30" style={{ fontFamily: 'Poppins, sans-serif' }}>
                                        {/* Countdown Placeholder if it's a deal */}
                                        <div style={{ display: 'flex', alignItems: 'center', background: '#E9FFF4', padding: '8px 15px', borderRadius: '6px', marginBottom: '15px', width: 'fit-content', gap: '8px' }}>
                                            <Clock size={16} color="#0A6738" />
                                            <span style={{ color: '#0A6738', fontWeight: '600', fontSize: '14px' }}>Limited Time Offer!</span>
                                        </div>

                                        <h2 className="title-detail" style={{ color: '#0A6738', fontSize: '32px', fontWeight: '600', textTransform: 'capitalize', marginBottom: '10px' }}>{product.name}</h2>
                                        
                                        <div className="mb-20" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#fff', border: '1px solid #E5E7EB', padding: '4px 12px', borderRadius: '20px' }}>
                                                <Star size={16} fill="#FFCD0F" color="#FFCD0F" />
                                                <span style={{ fontWeight: '600', fontSize: '14px', color: '#7A7A7A' }}>{avgRatingRaw.toFixed(1)}</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const reviewsEl = document.getElementById('reviews');
                                                    if (reviewsEl) {
                                                        reviewsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                                    }
                                                }}
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    background: 'transparent',
                                                    border: 'none',
                                                    padding: '4px 6px',
                                                    cursor: 'pointer',
                                                    color: '#0A6738',
                                                    fontWeight: '600',
                                                    fontSize: '15px',
                                                    fontFamily: 'Poppins, sans-serif'
                                                }}
                                            >
                                                <span>reviews</span>
                                                <ChevronDown size={17} strokeWidth={2.2} color="#0A6738" />
                                            </button>
                                        </div>

                                        <div className="product-price-cover mb-25">
                                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '15px' }}>
                                                {isOutOfStock ? (
                                                    <span style={{ color: '#ea4335', fontSize: '28px', fontWeight: '700' }}>Out of Stock</span>
                                                ) : price !== null ? (
                                                    <>
                                                        <span style={{ color: '#0A6738', fontSize: '36px', fontWeight: '700' }}>₹{parseFloat(price).toFixed(0)}</span>
                                                        {oldPrice && (
                                                            <span style={{ color: '#9B9B9B', fontSize: '18px', fontWeight: '600', textDecoration: 'line-through' }}>₹{parseFloat(oldPrice).toFixed(0)}</span>
                                                        )}
                                                    </>
                                                ) : null}
                                            </div>
                                        </div>

                                        <div style={{ height: '1px', background: '#DCDCDC', width: '100%', marginBottom: '25px' }}></div>

                                        {product.variants && product.variants.length > 0 && (
                                            <div className="mb-25">
                                                <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>Choose Variant</h4>
                                                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                                                    {product.variants.map(v => (
                                                        <div 
                                                            key={v.id} 
                                                            onClick={() => { setSelectedVariant(v); setQuantity(1); }}
                                                            style={{ 
                                                                padding: '10px 20px', 
                                                                borderRadius: '8px', 
                                                                border: selectedVariant?.id === v.id ? '2px solid #0A6738' : '1px solid #9B9B9B',
                                                                background: selectedVariant?.id === v.id ? '#E9FFF4' : '#fff',
                                                                cursor: 'pointer',
                                                                transition: '0.2s',
                                                                fontWeight: '500'
                                                            }}
                                                        >
                                                            {v.name}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        <div className="mb-25">
                                            <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '12px' }}>Quantity</h4>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', background: '#fff', border: '1px solid #BABABA', borderRadius: '6px', overflow: 'hidden' }}>
                                                    <button 
                                                        onClick={() => !isOutOfStock && setQuantity(q => Math.max(1, q - 1))}
                                                        style={{ padding: '8px 12px', background: '#0A6738', border: 'none', color: '#fff', cursor: 'pointer' }}
                                                    >
                                                        <Minus size={16} />
                                                    </button>
                                                    <span style={{ width: '45px', textAlign: 'center', fontWeight: '600', fontSize: '18px' }}>{isOutOfStock ? 0 : quantity}</span>
                                                    <button 
                                                        onClick={() => !isOutOfStock && setQuantity(q => Math.min(selectedVariant?.stock || 0, q + 1))}
                                                        style={{ padding: '8px 12px', background: '#0A6738', border: 'none', color: '#fff', cursor: 'pointer' }}
                                                    >
                                                        <Plus size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {(() => {
                                            const currentStock = selectedVariant ? selectedVariant.stock : 0;
                                            const cartItem = cartItems?.find(item => item.product?.id === product.id && item.variantId === selectedVariant?.id);
                                            
                                            return (
                                                <div className="detail-extralink mb-30" style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', opacity: actionLoading ? 0.7 : 1 }}>
                                                    {isOutOfStock ? (
                                                        <button disabled style={{ background: '#e0e0e0', color: '#666', border: 'none', padding: '12px 30px', borderRadius: '10px', fontWeight: '600', flex: 1, cursor: 'not-allowed' }}>Out of Stock</button>
                                                    ) : cartItem ? (
                                                        <div style={{ display: 'flex', alignItems: 'center', background: '#0A6738', borderRadius: '10px', flex: 1.3, overflow: 'hidden', height: '50px' }}>
                                                            <button 
                                                                disabled={actionLoading}
                                                                onClick={async (e) => { 
                                                                    e.preventDefault(); 
                                                                    if (actionLoading) return;
                                                                    setActionLoading(true);
                                                                    try {
                                                                        cartItem.quantity > 1 ? await updateQuantity(cartItem.id, cartItem.quantity - 1) : await removeFromCart(cartItem.id); 
                                                                    } finally {
                                                                        setActionLoading(false);
                                                                    }
                                                                }}
                                                                style={{ width: '45px', height: '100%', background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                                                            >
                                                                <Minus size={18} />
                                                            </button>
                                                            <span style={{ color: '#fff', fontWeight: '600', fontSize: '15px', flex: 1, textAlign: 'center', whiteSpace: 'nowrap' }}>{cartItem.quantity} in Cart</span>
                                                            <button 
                                                                disabled={actionLoading}
                                                                onClick={async (e) => { 
                                                                    e.preventDefault(); 
                                                                    if (actionLoading) return;
                                                                    setActionLoading(true);
                                                                    try {
                                                                        cartItem.quantity < currentStock && await updateQuantity(cartItem.id, cartItem.quantity + 1); 
                                                                    } finally {
                                                                        setActionLoading(false);
                                                                    }
                                                                }}
                                                                style={{ width: '45px', height: '100%', background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                                                            >
                                                                <Plus size={18} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button 
                                                            disabled={actionLoading}
                                                            onClick={handleAddToCart} 
                                                            style={{ background: '#E9FFF4', color: '#0A6738', border: '1px solid #0A6738', padding: '12px 30px', borderRadius: '10px', fontWeight: '600', flex: 1.3, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', cursor: actionLoading ? 'not-allowed' : 'pointer' }}
                                                        >
                                                            <ShoppingCart size={20} /> Add to cart
                                                        </button>
                                                    )}
                                                    {!isOutOfStock && (
                                                        <button 
                                                            disabled={actionLoading}
                                                            onClick={handleBuyNow} 
                                                            style={{ background: '#FF1A00', color: '#fff', border: 'none', padding: '12px 30px', borderRadius: '10px', fontWeight: '600', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', cursor: actionLoading ? 'not-allowed' : 'pointer' }}
                                                        >
                                                            <ShoppingBag size={20} /> Buy Now
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })()}

                                        <div 
                                            onClick={handleWishlist}
                                            style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: '#0A6738', fontWeight: '600', width: 'fit-content' }}
                                        >
                                            <Heart size={20} fill={inWishlist ? '#FF1A00' : 'none'} color={inWishlist ? '#FF1A00' : '#0A6738'} />
                                            <span>{inWishlist ? 'Added to Wishlist' : 'Add to Wishlist'}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Product Description & Information Flow */}
                            <div className="product-info mt-60" style={{ fontFamily: 'Poppins, sans-serif' }}>
                                {/* Description Section */}
                                <style dangerouslySetInnerHTML={{ __html: `
                                    .product-description-body h1,
                                    .product-description-body h2,
                                    .product-description-body h3,
                                    .product-description-body h4,
                                    .product-description-body h5,
                                    .product-description-body h6 {
                                        color: #0A6738 !important;
                                        font-family: 'Poppins', sans-serif !important;
                                        font-weight: 700 !important;
                                        line-height: 1.35;
                                        margin-top: 22px;
                                        margin-bottom: 8px;
                                    }
                                    .product-description-body > *:first-child {
                                        margin-top: 0 !important;
                                    }
                                    .product-description-body h1 { font-size: 24px; }
                                    .product-description-body h2 { font-size: 20px; }
                                    .product-description-body h3 { font-size: 18px; }
                                    .product-description-body h4 { font-size: 16px; }
                                    .product-description-body h5,
                                    .product-description-body h6 { font-size: 15px; }
                                    .product-description-body p {
                                        color: #4A4A4A;
                                        font-family: 'Poppins', sans-serif;
                                        font-size: 15px;
                                        line-height: 1.75;
                                        margin-top: 0;
                                        margin-bottom: 14px;
                                    }
                                    .product-description-body b,
                                    .product-description-body strong {
                                        font-weight: 700;
                                    }
                                    .product-description-body p b,
                                    .product-description-body p strong,
                                    .product-description-body li b,
                                    .product-description-body li strong {
                                        color: #1a1a1a;
                                    }
                                    .product-description-body i,
                                    .product-description-body em {
                                        font-style: italic !important;
                                    }
                                    .product-description-body u {
                                        text-decoration: underline !important;
                                    }
                                    .product-description-body s,
                                    .product-description-body strike {
                                        text-decoration: line-through !important;
                                    }
                                    .product-description-body ul {
                                        list-style-type: disc !important;
                                        padding-left: 22px !important;
                                        margin: 12px 0 18px 0 !important;
                                    }
                                    .product-description-body ol {
                                        list-style-type: decimal !important;
                                        padding-left: 22px !important;
                                        margin: 12px 0 18px 0 !important;
                                    }
                                    .product-description-body ul li {
                                        list-style-type: disc !important;
                                        margin-bottom: 8px;
                                        font-family: 'Poppins', sans-serif;
                                        font-size: 15px;
                                        color: #4A4A4A;
                                        line-height: 1.7;
                                    }
                                    .product-description-body ol li {
                                        list-style-type: decimal !important;
                                        margin-bottom: 8px;
                                        font-family: 'Poppins', sans-serif;
                                        font-size: 15px;
                                        color: #4A4A4A;
                                        line-height: 1.7;
                                    }
                                    .product-description-body table {
                                        width: 100% !important;
                                        border-collapse: collapse !important;
                                        margin: 16px 0 20px 0 !important;
                                        font-size: 14px;
                                    }
                                    .product-description-body th,
                                    .product-description-body td {
                                        padding: 10px 14px !important;
                                        border: 1px solid #D0D5DD !important;
                                        color: #344054 !important;
                                        text-align: left !important;
                                        vertical-align: top;
                                    }
                                    .product-description-body th {
                                        background-color: #F2FFD6 !important;
                                        color: #0A6738 !important;
                                        font-weight: 700 !important;
                                    }
                                    .product-description-body blockquote {
                                        border-left: 4px solid #0A6738 !important;
                                        background-color: #F8F9FA !important;
                                        padding: 14px 20px !important;
                                        margin: 16px 0 !important;
                                        color: #4A4A4A !important;
                                        font-style: italic !important;
                                        border-radius: 0 6px 6px 0;
                                    }
                                    .product-description-body a {
                                        color: #0A6738;
                                        text-decoration: underline;
                                    }
                                `}} />
                                <div id="description" className="mb-50" style={{ border: '1px solid #EAEAEA', borderRadius: '10px', padding: 'clamp(18px, 2.2vw, 30px)', backgroundColor: '#FFFFFF' }}>
                                    <h3 style={{ color: '#0A6738', fontSize: '24px', fontWeight: '700', marginBottom: '18px', borderBottom: '2px solid #F2FFD6', paddingBottom: '10px', display: 'inline-block' }}>Description</h3>
                                    {product.description ? (
                                        /<\/?[a-z][\s\S]*>/i.test(product.description) ? (
                                            <div
                                                className="product-description-body"
                                                dangerouslySetInnerHTML={{ __html: product.description }}
                                            />
                                        ) : (
                                            <div style={{ fontSize: '15px', color: '#4A4A4A', lineHeight: '1.8', whiteSpace: 'pre-line' }}>
                                                {product.description}
                                            </div>
                                        )
                                    ) : (
                                        <div style={{ fontSize: '15px', color: '#555', lineHeight: '1.8' }}>
                                            No description available.
                                        </div>
                                    )}
                                </div>

                                {/* Features Section */}
                                {product.features && product.features.length > 0 && (
                                    <div id="features" className="mb-50">
                                        <h3 style={{ color: '#0A6738', fontSize: '24px', fontWeight: '700', marginBottom: '20px', borderBottom: '2px solid #F2FFD6', paddingBottom: '10px', display: 'inline-block' }}>Features</h3>
                                        <ul style={{ listStyle: 'none', padding: 0 }}>
                                            {product.features.map((f, i) => (
                                                <li key={i} className="mb-15" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '15px', color: '#333' }}>
                                                    <span style={{ color: '#0A6738', fontWeight: '900' }}>•</span>
                                                    <div>
                                                        <strong style={{ color: '#0A6738' }}>{f.feature} :</strong> {f.description}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Benefits Section */}
                                {product.benefits && product.benefits.length > 0 && (
                                    <div id="benefits" className="mb-50">
                                        <h3 style={{ color: '#0A6738', fontSize: '24px', fontWeight: '700', marginBottom: '20px', borderBottom: '2px solid #F2FFD6', paddingBottom: '10px', display: 'inline-block' }}>Benefits</h3>
                                        <ul style={{ listStyle: 'none', padding: 0 }}>
                                            {product.benefits.map((b, i) => (
                                                <li key={i} className="mb-15" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '15px', color: '#333' }}>
                                                    <span style={{ color: '#0A6738', fontWeight: '900' }}>•</span>
                                                    <div>
                                                        <strong style={{ color: '#0A6738' }}>{b.title} :</strong> {b.description}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Additional Information Section (Core Pillars from Home) */}
                                <div id="additional-info" className="mb-50">
                                    <h3 style={{ color: '#0A6738', fontSize: '24px', fontWeight: '700', marginBottom: '30px', borderBottom: '2px solid #F2FFD6', paddingBottom: '10px', display: 'inline-block' }}>Additional Information</h3>
                                    <CorePillars />
                                </div>

                                {/* Reviews Section */}
                                <div id="reviews" className="mb-60" style={{ scrollMarginTop: '110px' }}>
                                    <h3 style={{ color: '#0A6738', fontSize: '24px', fontWeight: '700', marginBottom: '40px', borderBottom: '2px solid #F2FFD6', paddingBottom: '10px', display: 'inline-block' }}>Reviews</h3>
                                    <div className="row">
                                        <div className="col-lg-5 mb-40">
                                            <div style={{ background: '#fff', padding: '30px', borderRadius: '15px', border: '1px solid #eee', marginBottom: '30px' }}>
                                                <h4 className="mb-20" style={{ fontSize: '18px', fontWeight: '600', color: '#0A6738' }}>Based On Reviews</h4>
                                                <div className="progress-list mb-10">
                                                    {[5, 4, 3, 2, 1].map(star => {
                                                        const count = product.reviews?.filter(r => r.rating === star).length || 0;
                                                        const total = product.reviews?.length || 1;
                                                        const percent = (count * 100) / (total || 1);
                                                        const displayPercent = product.reviews?.length > 0 ? Math.round(percent) : (star === 5 ? 90 : (star === 4 ? 60 : (star === 3 ? 40 : 20))); // Mock data if no reviews, matching image style
                                                        return (
                                                            <div key={star} className="d-flex align-items-center mb-15" style={{ gap: '15px' }}>
                                                                <div style={{ minWidth: '100px' }}>{renderStars(star)}</div>
                                                                <div className="progress" style={{ flex: 1, height: '6px', background: '#F0F0F0', borderRadius: '10px', overflow: 'hidden' }}>
                                                                    <div className="progress-bar" style={{ width: `${displayPercent}%`, background: '#0A6738', transition: 'width 1s ease-in-out' }}></div>
                                                                </div>
                                                                <span style={{ minWidth: '40px', fontSize: '13px', color: '#666', fontWeight: '600', textAlign: 'right' }}>{displayPercent.toString().padStart(2, '0')}%</span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Existing Customer Reviews List */}
                                            <div style={{ background: '#fff', padding: '30px', borderRadius: '15px', border: '1px solid #eee' }}>
                                                <h4 className="mb-20" style={{ fontSize: '18px', fontWeight: '600', color: '#0A6738' }}>Customer Reviews ({product.reviews?.length || 0})</h4>
                                                
                                                {/* Review Star Filters */}
                                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
                                                    {['all', 5, 4, 3, 2, 1].map(r => {
                                                        const count = r === 'all' 
                                                            ? (product.reviews?.length || 0) 
                                                            : (product.reviews?.filter(rev => rev.rating === r).length || 0);
                                                        const isActive = filterRating === r;
                                                        return (
                                                            <button
                                                                key={r}
                                                                type="button"
                                                                onClick={() => setFilterRating(r)}
                                                                style={{
                                                                    padding: '6px 12px',
                                                                    borderRadius: '20px',
                                                                    border: isActive ? '1px solid #0A6738' : '1px solid #ddd',
                                                                    background: isActive ? '#E9FFF4' : '#fff',
                                                                    color: isActive ? '#0A6738' : '#666',
                                                                    fontSize: '12px',
                                                                    fontWeight: '600',
                                                                    cursor: 'pointer',
                                                                    transition: 'all 0.2s',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: '4px'
                                                                }}
                                                            >
                                                                {r === 'all' ? 'All' : `${r} ★`} ({count})
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                {product.reviews && product.reviews.length > 0 ? (
                                                    <div style={{ maxHeight: '400px', overflowY: 'auto', paddingRight: '10px' }}>
                                                        {(() => {
                                                            const filtered = product.reviews.filter(r => filterRating === 'all' || r.rating === filterRating);
                                                            if (filtered.length === 0) {
                                                                return <p style={{ color: '#888', fontSize: '13px', fontStyle: 'italic', margin: '20px 0 0 0' }}>No {filterRating}-star reviews found.</p>;
                                                            }
                                                            return filtered.map((r, i) => (
                                                                <div key={r.id || i} style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '15px', marginBottom: '15px' }}>
                                                                    <div className="d-flex justify-content-between align-items-center mb-5">
                                                                        <span style={{ fontWeight: '600', color: '#333', fontSize: '14px' }}>{r.user?.name || 'Anonymous'}</span>
                                                                        <span style={{ fontSize: '11px', color: '#999' }}>{new Date(r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                                                    </div>
                                                                    <div className="mb-5">{renderStars(r.rating)}</div>
                                                                    <p style={{ margin: 0, fontSize: '13px', color: '#555', lineHeight: '1.6' }}>{r.comment}</p>
                                                                </div>
                                                            ));
                                                        })()}
                                                    </div>
                                                ) : (
                                                    <p style={{ color: '#888', fontSize: '13px', fontStyle: 'italic', margin: 0 }}>No reviews yet. Be the first to review this product!</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="col-lg-7">
                                            {user ? (
                                                <div style={{ background: '#fff', padding: '30px', borderRadius: '15px', border: '1px solid #eee' }}>
                                                    <h4 className="mb-15" style={{ fontSize: '18px', fontWeight: '600', color: '#0A6738' }}>Add A Review</h4>
                                                    <p className="font-xs text-muted mb-25">Share your experience with this product. Required fields are marked *</p>
                                                    <form className="form-contact comment_form" onSubmit={handleReviewSubmit} id="commentForm">
                                                        <div className="row">
                                                            <div className="col-12 mb-20">
                                                                <label style={{ fontWeight: '600', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px' }}>
                                                                    Your Rating : 
                                                                    <div style={{ display: 'flex', gap: '6px', marginLeft: '10px' }}>
                                                                        {[1, 2, 3, 4, 5].map(s => (
                                                                            <Star 
                                                                                key={s} 
                                                                                size={24} 
                                                                                fill={(hoverRating || newRating) >= s ? '#FFCD0F' : 'none'} 
                                                                                color={(hoverRating || newRating) >= s ? '#FFCD0F' : '#ddd'} 
                                                                                style={{ cursor: 'pointer', transition: 'color 0.2s, fill 0.2s' }}
                                                                                onClick={() => setNewRating(s)}
                                                                                onMouseEnter={() => setHoverRating(s)}
                                                                                onMouseLeave={() => setHoverRating(0)}
                                                                            />
                                                                        ))}
                                                                    </div>
                                                                </label>
                                                            </div>
                                                            <div className="col-12 mb-20">
                                                                <label style={{ fontWeight: '600', marginBottom: '8px', display: 'block', fontSize: '15px' }}>Your Review *</label>
                                                                <textarea 
                                                                    className="form-control" 
                                                                    value={newComment} 
                                                                    onChange={e => setNewComment(e.target.value.slice(0, 200))} 
                                                                    cols="30" 
                                                                    rows="6" 
                                                                    placeholder="Write your review here..." 
                                                                    maxLength="200"
                                                                    style={{ padding: '15px', borderRadius: '8px', border: '1px solid #ddd', background: '#fff', fontSize: '14px' }}
                                                                    required
                                                                ></textarea>
                                                                <div style={{ fontSize: '11px', color: newComment.length >= 200 ? '#ff0000' : '#777', textAlign: 'right', marginTop: '4px' }}>
                                                                    {newComment.length}/200 characters
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="form-group">
                                                            <button type="submit" className="button button-contactForm" style={{ background: '#FF0000', color: '#fff', border: 'none', padding: '15px 60px', borderRadius: '8px', fontWeight: '700', fontSize: '16px', textTransform: 'uppercase', width: '100%' }}>Submit Review</button>
                                                        </div>
                                                    </form>
                                                </div>
                                            ) : (
                                                <div style={{ background: '#FFF9F9', padding: '40px 30px', borderRadius: '15px', border: '1px dashed #FF9E9E', textAlign: 'center', fontFamily: 'Poppins, sans-serif' }}>
                                                    <h4 className="mb-15" style={{ fontSize: '20px', fontWeight: '600', color: '#D32F2F' }}>Add A Review</h4>
                                                    <p className="mb-25" style={{ fontSize: '14px', color: '#555', lineHeight: '1.6' }}>
                                                        Only logged-in customers can submit reviews for this product.
                                                    </p>
                                                    <Link 
                                                        to="/login" 
                                                        style={{ 
                                                            background: '#0A6738', 
                                                            color: '#fff', 
                                                            padding: '12px 35px', 
                                                            borderRadius: '8px', 
                                                            fontWeight: '700', 
                                                            fontSize: '15px', 
                                                            textTransform: 'uppercase', 
                                                            textDecoration: 'none', 
                                                            display: 'inline-block',
                                                            boxShadow: '0 4px 12px rgba(10, 103, 56, 0.2)',
                                                            transition: '0.2s'
                                                        }}
                                                    >
                                                        Login to your Account
                                                    </Link>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Related Products Section */}
                            {related.length > 0 && (
                                <div className="mt-60 mb-60" style={{ fontFamily: 'Poppins, sans-serif' }}>
                                    <div className="col-12">
                                        <h3 style={{ color: '#0A6738', fontSize: '24px', fontWeight: '700', marginBottom: '30px', borderBottom: '2px solid #F2FFD6', paddingBottom: '10px', display: 'inline-block' }}>Related Products</h3>
                                    </div>
                                    <style dangerouslySetInnerHTML={{ __html: `
                                        .related-products-grid {
                                            display: grid;
                                            grid-template-columns: repeat(2, minmax(0, 1fr));
                                            gap: 12px;
                                        }
                                        @media (min-width: 768px) {
                                            .related-products-grid {
                                                grid-template-columns: repeat(3, minmax(0, 1fr));
                                                gap: 18px;
                                            }
                                        }
                                        @media (min-width: 992px) {
                                            .related-products-grid {
                                                grid-template-columns: repeat(4, minmax(0, 1fr));
                                                gap: 24px;
                                            }
                                        }
                                        .related-products-slider .slick-list {
                                            margin: 0 -12px !important;
                                        }
                                        .related-products-slider .slick-slide {
                                            padding: 0 12px !important;
                                            box-sizing: border-box !important;
                                        }
                                    `}} />
                                    {related.length <= 4 ? (
                                        <div className="related-products-grid">
                                            {related.map(p => (
                                                <div key={p.id} style={{ minWidth: 0 }}>
                                                    <ProductCard product={p} />
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="related-products-slider" style={{ padding: '0 20px' }}>
                                            <Slider
                                                key={`${product.id}-${related.length}`}
                                                dots={false}
                                                infinite={related.length > 4}
                                                speed={1000}
                                                autoplay={related.length > 4}
                                                autoplaySpeed={3000}
                                                slidesToShow={4}
                                                slidesToScroll={1}
                                                arrows={true}
                                                nextArrow={<NextArrow />}
                                                prevArrow={<div style={{ display: 'none' }}></div>}
                                                swipe={true}
                                                draggable={true}
                                                swipeToSlide={true}
                                                pauseOnHover={true}
                                                responsive={[
                                                    {
                                                        breakpoint: 1200,
                                                        settings: {
                                                            slidesToShow: 3,
                                                            slidesToScroll: 1,
                                                            infinite: related.length > 3,
                                                        }
                                                    },
                                                    {
                                                        breakpoint: 992,
                                                        settings: {
                                                            slidesToShow: 2,
                                                            slidesToScroll: 1,
                                                            infinite: related.length > 2,
                                                        }
                                                    },
                                                    {
                                                        breakpoint: 576,
                                                        settings: {
                                                            slidesToShow: 2,
                                                            slidesToScroll: 1,
                                                            infinite: related.length > 2,
                                                        }
                                                    }
                                                ]}
                                            >
                                                {related.map(p => (
                                                    <div key={p.id}>
                                                        <ProductCard product={p} />
                                                    </div>
                                                ))}
                                            </Slider>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Testimonials and Partner Logos from Home Page */}
            <Testimonials />
            <PartnerLogos />

            {/* Floating Sidebar attached to right edge */}
            <FloatingSidebar />
        </main>
    );
};

export default Product;
