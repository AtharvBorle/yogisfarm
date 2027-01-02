import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SliderComponent from 'react-slick';
import api, { getAssetUrl } from '../api';
import ProductCard from '../components/ProductCard';
import FeatureBanners from '../components/FeatureBanners';
import FloatingSidebar from '../components/FloatingSidebar';
import useSEO from '../hooks/useSEO';
import { useImageLightbox } from '../context/ImageLightboxContext';
import ImageZoomButton from '../components/ImageZoomButton';

import { ArrowRight } from 'react-feather';

// Import Figma assets from the new image_find folder
import mainR1Left from '../assets/figma/image_find/Main_R1_Left.png';
import mainR2Left from '../assets/figma/image_find/Main_R2_Left.png';
import mainR1Right from '../assets/figma/image_find/Main_R1_Right.png';
import mainR2Right from '../assets/figma/image_find/Main_R2_Right.png';

import bestDealsR1C1 from '../assets/figma/image_find/Best_deals_R1_C1.png';
import bestDealsR1C2 from '../assets/figma/image_find/Best_deals_R1_C2.png';
import bestDealsR2Left from '../assets/figma/image_find/Best_deals_R2_Left_Side.png';
import bestDealsR2Mid from '../assets/figma/image_find/Best_deals_R2_Mid.png';
import bestDealsR2Right from '../assets/figma/image_find/Best_deals_R2_Right_Side.png';

import cooking1 from '../assets/figma/image_find/Cooking_challange_1.png';
import cooking2 from '../assets/figma/image_find/Cooking_challange_2.png';
import cooking3 from '../assets/figma/image_find/Cooking_challange_3.png';
import cooking4 from '../assets/figma/image_find/Cooking_challange_4.png';

import WhyChooseSection from '../components/WhyChooseSection';
import FaqSection from '../components/FaqSection';

const HOME_FAQS = [
    {
        q: '1. Where can I buy organic food products in Pune?',
        a: "You can explore food products at Yogi's Farms through our online store. Based in Kothrud, Pune, we offer a range of everyday food essentials with a focus on quality ingredients and traditional food practices."
    },
    {
        q: '2. Where can I find premium organic products in Pune?',
        a: "Yogi's Farms aims to bring quality food essentials to households in Pune. Explore our product collection online to discover products selected with a focus on quality, traditional practices and everyday kitchen needs."
    },
    {
        q: "3. What types of natural food products are available at Yogi's Farms?",
        a: "Yogi's Farms offers a range of everyday food essentials, including flours, cooking oils and other kitchen products. Explore our collection to find suitable options for your household."
    },
    {
        q: "4. How does Yogi's Farms ensure the quality of its products?",
        a: 'We focus on thoughtful sourcing, quality ingredients and careful preparation practices. Our aim is to bring dependable food essentials to everyday kitchens.'
    },
    {
        q: "5. Does Yogi's Farms deliver products in Kothrud and other areas of Pune?",
        a: "Yes, you can order through the Yogi's Farms online store and check delivery availability for your location during checkout."
    },
    {
        q: '6. Where can I find organic products near me in Pune?',
        a: "If you are looking for natural food essentials near Kothrud or elsewhere in Pune, you can explore the Yogi's Farms online collection and check product and delivery availability for your area."
    },
    {
        q: "7. Why choose Yogi's Farms for everyday food essentials?",
        a: "Yogi's Farms brings together traditional food values, thoughtful sourcing and a focus on quality. We aim to make better everyday food choices accessible to households in Pune and beyond."
    },
    {
        q: "8. How can I order products online from Yogi's Farms?",
        a: "Visit the Yogi's Farms website, browse the product collection, select the products you need and complete your purchase through the online store."
    },
    {
        q: "9. Where is Yogi's Farms located in Pune?",
        a: "Yogi's Farms is based at S.No. 18, Saikrupa Bunglow, Sudarshan Park Society, Ingale Nagar, Warje, Pune, Maharashtra 411058. We serve customers through our online store, with delivery availability depending on their location."
    }
];
const ProductSmallCard = ({ product, isMobile }) => {
    const { openLightbox } = useImageLightbox();

    const variants = product.variants || [];
    const firstStockedVariant = variants.find(v => v.stock > 0) || variants[0];
    const price = firstStockedVariant ? (firstStockedVariant.salePrice || firstStockedVariant.price) : null;
    const oldPrice = firstStockedVariant?.salePrice ? firstStockedVariant.price : null;

    const reviews = product.reviews || [];
    const avgRatingRaw = reviews.length > 0 
        ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length) 
        : 5.0;
    const roundedRating = Math.round(avgRatingRaw);
    const starString = '★'.repeat(roundedRating) + '☆'.repeat(5 - roundedRating);

    const imgSize = isMobile ? '140px' : 'clamp(76px, 5.8vw, 102px)';
    const titleSize = isMobile ? '20px' : 'clamp(14px, 1.08vw, 17px)';
    const priceSize = isMobile ? '20px' : 'clamp(14px, 1.08vw, 17px)';
    const starsSize = isMobile ? '16px' : 'clamp(12px, 0.9vw, 14px)';
    const reviewsSize = isMobile ? '13px' : 'clamp(10px, 0.78vw, 12px)';
    const discountSize = isMobile ? '14px' : 'clamp(11px, 0.82vw, 13px)';

    return (
        <article className="product-small-card-article" style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '12px' }}>
            <figure style={{ margin: 0, width: imgSize, height: imgSize, flexShrink: 0, position: 'relative' }}>
                <Link to={`/product/${product.slug}`}>
                    <img className="product-small-card-img" src={getAssetUrl(product.image)} alt={product.name} style={{ borderRadius: '10px', width: imgSize, height: imgSize, objectFit: 'cover', border: '1px solid #F0F0F0' }} />
                </Link>
                <ImageZoomButton
                    size="sm"
                    ariaLabel={`View full image of ${product.name}`}
                    onClick={() => openLightbox({
                        images: [getAssetUrl(product.image)],
                        initialIndex: 0,
                        title: product.name
                    })}
                />
            </figure>
            <div className="product-small-card-text-container" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0px' }}>
                <h6 style={{ margin: 0, lineHeight: '1.2' }}>
                    <Link className="product-small-card-title" to={`/product/${product.slug}`} style={{ color: '#000', fontSize: titleSize, fontWeight: 600, fontFamily: 'Poppins, sans-serif', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.name}</Link>
                </h6>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '6px' }}>
                    <span className="product-small-card-stars" style={{ color: '#FFB800', fontSize: starsSize }}>{starString}</span>
                    <span className="product-small-card-reviews-text" style={{ fontSize: reviewsSize, color: '#B6B6B6', fontFamily: 'Poppins, sans-serif' }}>({reviews.length} Reviews)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                    <span className="product-small-card-price" style={{ color: '#0A6738', fontWeight: 'bold', fontSize: priceSize, fontFamily: 'Poppins, sans-serif' }}>₹{parseFloat(price || 0).toFixed(2)}</span>
                    {oldPrice && (
                        <span className="product-small-card-discount" style={{ color: '#FF0000', fontSize: discountSize, fontFamily: 'Poppins, sans-serif' }}>
                            {Math.round(((parseFloat(oldPrice) - parseFloat(price)) / parseFloat(oldPrice)) * 100)}% Off
                        </span>
                    )}
                </div>
            </div>
        </article>
    );
};

const ProductCardSkeleton = ({ isMobile }) => {
    if (isMobile) {
        return (
            <div className="product-cart-wrap skeleton-pulse" style={{ 
                width: '100%',
                maxWidth: '180px', 
                height: 'auto', 
                borderRadius: '5.59px', 
                border: '0.509px solid #EAEAEA', 
                backgroundColor: '#F7F7F7',
                display: 'flex',
                flexDirection: 'column',
                margin: '0 auto',
                padding: '3px'
            }}>
                <div className="skeleton-pulse" style={{ width: '100%', aspectRatio: '1 / 1', backgroundColor: '#E0E0E0', borderRadius: '4.56px' }}></div>
                <div style={{ padding: '6px', flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div className="skeleton-pulse" style={{ height: '10px', width: '80%', backgroundColor: '#E0E0E0', borderRadius: '4px' }}></div>
                    <div className="skeleton-pulse" style={{ height: '8px', width: '50%', backgroundColor: '#E0E0E0', borderRadius: '4px' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                        <div className="skeleton-pulse" style={{ height: '12px', width: '40px', backgroundColor: '#E0E0E0', borderRadius: '4px' }}></div>
                        <div className="skeleton-pulse" style={{ height: '18px', width: '50px', backgroundColor: '#E0E0E0', borderRadius: '4px' }}></div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="product-cart-wrap" style={{ 
            width: '100%',
            maxWidth: '100%', 
            height: 'auto', 
            borderRadius: '11px', 
            border: '1px solid #EAEAEA', 
            backgroundColor: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            margin: '0 auto',
            padding: '5px'
        }}>
            <div className="skeleton-pulse" style={{ width: '100%', aspectRatio: '1 / 1', backgroundColor: '#F0F0F0', borderRadius: '9px' }}></div>
            <div style={{ padding: '15px', flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div className="skeleton-pulse" style={{ height: '16px', width: '90%', backgroundColor: '#F0F0F0', borderRadius: '4px' }}></div>
                <div className="skeleton-pulse" style={{ height: '12px', width: '60%', backgroundColor: '#F0F0F0', borderRadius: '4px' }}></div>
                <div className="skeleton-pulse" style={{ height: '12px', width: '40%', backgroundColor: '#F0F0F0', borderRadius: '4px' }}></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                    <div className="skeleton-pulse" style={{ height: '24px', width: '80px', backgroundColor: '#F0F0F0', borderRadius: '4px' }}></div>
                    <div className="skeleton-pulse" style={{ height: '32px', width: '70px', backgroundColor: '#F0F0F0', borderRadius: '4px' }}></div>
                </div>
            </div>
        </div>
    );
};

const ProductSmallCardSkeleton = ({ isMobile }) => {
    const imgSize = isMobile ? '140px' : 'clamp(76px, 5.8vw, 102px)';
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '12px', width: '100%' }}>
            <div className="skeleton-pulse" style={{ width: imgSize, height: imgSize, borderRadius: '10px', backgroundColor: '#F0F0F0', flexShrink: 0 }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="skeleton-pulse" style={{ height: '14px', width: '90%', backgroundColor: '#F0F0F0', borderRadius: '4px' }} />
                <div className="skeleton-pulse" style={{ height: '10px', width: '60%', backgroundColor: '#F0F0F0', borderRadius: '4px' }} />
                <div className="skeleton-pulse" style={{ height: '14px', width: '40%', backgroundColor: '#F0F0F0', borderRadius: '4px' }} />
            </div>
        </div>
    );
};

const CategorySkeleton = () => {
    return (
        <div className="col-4 col-sm-3 col-md-2 mb-3 text-center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
            <div className="skeleton-pulse skeleton-category-img" style={{ backgroundColor: '#F0F0F0' }} />
            <div className="skeleton-pulse" style={{ height: '12px', width: '60px', backgroundColor: '#F0F0F0', borderRadius: '4px' }} />
        </div>
    );
};

const BannerSkeleton = ({ isMobile }) => {
    if (isMobile) {
        return (
            <div style={{ maxWidth: '1236px', margin: '0 auto', padding: '12px 15px 10px 15px' }}>
                <div className="skeleton-pulse" style={{ width: '100%', aspectRatio: '312/190', borderRadius: '9px', backgroundColor: '#F0F0F0' }}></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', gap: '8px' }}>
                    <div className="skeleton-pulse" style={{ flex: 1, aspectRatio: '1/1', borderRadius: '6.158px', backgroundColor: '#F0F0F0' }}></div>
                    <div className="skeleton-pulse" style={{ flex: 1, aspectRatio: '1/1', borderRadius: '9.237px', backgroundColor: '#F0F0F0' }}></div>
                    <div className="skeleton-pulse" style={{ flex: 1, aspectRatio: '1/1', borderRadius: '9.237px', backgroundColor: '#F0F0F0' }}></div>
                    <div className="skeleton-pulse" style={{ flex: 1, aspectRatio: '1/1', borderRadius: '9.237px', backgroundColor: '#F0F0F0' }}></div>
                </div>
            </div>
        );
    }

    return (
        <div className="home-hero-grid" style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '25px var(--yf-container-pad) 20px var(--yf-container-pad)' }}>
            <div className="home-hero-row" style={{ display: 'flex', gap: 'var(--hero-gap, 14px)', width: '100%' }}>
                <div className="d-none d-lg-flex home-hero-side-col" style={{ flexDirection: 'column', gap: 'var(--hero-gap, 14px)', width: 'var(--hero-side, 173px)', flexShrink: 0 }}>
                    <div className="skeleton-pulse home-hero-side-img" style={{ width: 'var(--hero-side, 173px)', height: 'var(--hero-side, 173px)', borderRadius: '9px', backgroundColor: '#F0F0F0' }}></div>
                    <div className="skeleton-pulse home-hero-side-img" style={{ width: 'var(--hero-side, 173px)', height: 'var(--hero-side, 173px)', borderRadius: '9px', backgroundColor: '#F0F0F0' }}></div>
                </div>
                <div className="skeleton-pulse home-slider-img" style={{ flex: 1, minWidth: 0, aspectRatio: '9 / 4', borderRadius: '9px', backgroundColor: '#F0F0F0' }}></div>
                <div className="d-none d-lg-flex home-hero-side-col" style={{ flexDirection: 'column', gap: 'var(--hero-gap, 14px)', width: 'var(--hero-side, 173px)', flexShrink: 0 }}>
                    <div className="skeleton-pulse home-hero-side-img" style={{ width: 'var(--hero-side, 173px)', height: 'var(--hero-side, 173px)', borderRadius: '9px', backgroundColor: '#F0F0F0' }}></div>
                    <div className="skeleton-pulse home-hero-side-img" style={{ width: 'var(--hero-side, 173px)', height: 'var(--hero-side, 173px)', borderRadius: '9px', backgroundColor: '#F0F0F0' }}></div>
                </div>
            </div>
        </div>
    );
};

const BestDealsSkeleton = ({ isMobile }) => {
    if (isMobile) {
        return (
            <div style={{ padding: '0 24px' }}>
                <div className="section-title animate__animated animate__fadeIn" style={{ margin: '0 0 12px 0' }}>
                    <h3 style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontSize: '14px', fontWeight: 600 }}>Best Deals</h3>
                </div>
                <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '5px' }}>
                    <div className="skeleton-pulse" style={{ width: '312px', height: '159px', flexShrink: 0, borderRadius: '9px', backgroundColor: '#F0F0F0' }}></div>
                    <div className="skeleton-pulse" style={{ width: '312px', height: '159px', flexShrink: 0, borderRadius: '9px', backgroundColor: '#F0F0F0' }}></div>
                </div>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
            <div className="section-title">
                <h3 style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontWeight: 600 }}>Best Deals</h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'clamp(14px, 1.8vw, 26px)', marginBottom: 'clamp(14px, 1.65vw, 24px)' }}>
                <div className="skeleton-pulse" style={{ width: '100%', height: 'clamp(220px, 23.5vw, 415px)', borderRadius: '10px', backgroundColor: '#F0F0F0' }}></div>
                <div className="skeleton-pulse" style={{ width: '100%', height: 'clamp(220px, 23.5vw, 415px)', borderRadius: '10px', backgroundColor: '#F0F0F0' }}></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2.08fr) minmax(0, 1fr)', gap: 'clamp(12px, 1.65vw, 24px)' }}>
                <div className="skeleton-pulse" style={{ width: '100%', height: 'clamp(250px, 26.8vw, 475px)', borderRadius: '10px', backgroundColor: '#F0F0F0' }}></div>
                <div className="skeleton-pulse" style={{ width: '100%', height: 'clamp(250px, 26.8vw, 475px)', borderRadius: '10px', backgroundColor: '#F0F0F0' }}></div>
                <div className="skeleton-pulse" style={{ width: '100%', height: 'clamp(250px, 26.8vw, 475px)', borderRadius: '10px', backgroundColor: '#F0F0F0' }}></div>
            </div>
        </div>
    );
};

const Slider = SliderComponent.default ? SliderComponent.default : SliderComponent;

const Home = () => {
    useSEO('home');
    const navigate = useNavigate();
    const { openLightbox } = useImageLightbox();
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    
    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const [mainSliders, setMainSliders] = useState([]);
    const [topSliders, setTopSliders] = useState([]);
    const [middleSliders, setMiddleSliders] = useState([]);
    const [bottomSliders, setBottomSliders] = useState([]);
    const [categories, setCategories] = useState([]);
    const [featuredProducts, setFeaturedProducts] = useState([]);
    const [popularProducts, setPopularProducts] = useState([]);
    const [dealProducts, setDealProducts] = useState([]);
    const [isMainLoading, setIsMainLoading] = useState(true);
    const [isPopularLoading, setIsPopularLoading] = useState(true);

    // Automated Compact Dynamic Lists
    const [topSellingList, setTopSellingList] = useState([]);
    const [trendingList, setTrendingList] = useState([]);
    const [recentlyAddedList, setRecentlyAddedList] = useState([]);
    const [topRatedList, setTopRatedList] = useState([]);

    const [sections, setSections] = useState([]);

    const [popularPage, setPopularPage] = useState(1);
    const [popularTotalPages, setPopularTotalPages] = useState(1);
    const [popularSearch, setPopularSearch] = useState('');
    const [popularInputVal, setPopularInputVal] = useState('');
    const [popularSuggestions, setPopularSuggestions] = useState([]);
    const [isPopularSuggestionsOpen, setIsPopularSuggestionsOpen] = useState(false);
    const popularSearchRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (popularSearchRef.current && !popularSearchRef.current.contains(event.target)) {
                setIsPopularSuggestionsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (popularInputVal.length > 1) {
            const delayDebounceFn = setTimeout(() => {
                api.get(`/products?search=${encodeURIComponent(popularInputVal)}&limit=7`).then(res => {
                    if (res.data.status) {
                        setPopularSuggestions(res.data.products || []);
                        setIsPopularSuggestionsOpen(true);
                    }
                });
            }, 300);
            return () => clearTimeout(delayDebounceFn);
        } else {
            setPopularSuggestions([]);
            setIsPopularSuggestionsOpen(false);
        }
    }, [popularInputVal]);

    const handlePopularSearchSubmit = (e) => {
        if (e) e.preventDefault();
        setPopularSearch(popularInputVal);
        setPopularPage(1);
        setIsPopularSuggestionsOpen(false);
    };

    useEffect(() => {
        Promise.all([
            api.get('/sliders?position=main'),
            api.get('/sliders?position=top'),
            api.get('/sliders?position=middle'),
            api.get('/sliders?position=bottom'),
            api.get('/categories?featured=true'),
            api.get('/products?featured=true&limit=10'),
            api.get('/products?deal=true&limit=10'),
            api.get('/sections'),
            api.get('/products/homepage-lists?limit=3')
        ]).then(([mainRes, topRes, midRes, bottomRes, catRes, featuredRes, dealRes, secRes, listRes]) => {
            if (mainRes.data.status) setMainSliders(mainRes.data.sliders);
            if (topRes.data.status) setTopSliders(topRes.data.sliders);
            if (midRes.data.status) setMiddleSliders(midRes.data.sliders);
            if (bottomRes.data.status) setBottomSliders(bottomRes.data.sliders);
            if (catRes.data.status) setCategories(catRes.data.categories);
            if (featuredRes.data.status) setFeaturedProducts(featuredRes.data.products);
            if (dealRes.data.status) setDealProducts(dealRes.data.products);
            if (secRes.data.status) setSections(secRes.data.sections);
            if (listRes && listRes.data.status) {
                setTopSellingList(listRes.data.topSelling || []);
                setTrendingList(listRes.data.trending || []);
                setRecentlyAddedList(listRes.data.recentlyAdded || []);
                setTopRatedList(listRes.data.topRated || []);
            }
        }).catch(err => console.error(err))
        .finally(() => setIsMainLoading(false));
    }, []);

    useEffect(() => {
        setIsPopularLoading(true);
        let url = `/products?popular=true&page=${popularPage}&limit=8`;
        if (popularSearch) {
            url += `&search=${encodeURIComponent(popularSearch)}`;
        }
        api.get(url)
            .then(res => {
                if (res.data.status) {
                    setPopularProducts(res.data.products || []);
                    setPopularTotalPages(res.data.totalPages || 1);
                }
            })
            .catch(err => console.error(err))
            .finally(() => setIsPopularLoading(false));
    }, [popularPage, popularSearch]);


    const getSliderLink = (slider) => {
        if (!slider.linkType || slider.linkType === 'none') return '#';
        if (slider.linkType === 'url') return slider.link || '#';
        if (slider.linkType === 'category') return `/shop/${slider.link}`;
        if (slider.linkType === 'brand') return `/shop?brand=${slider.link}`;
        if (slider.linkType === 'product') return `/product/${slider.link}`;
        return slider.link || '#';
    };

    // Slick Configurations
    const heroSettings = {
        dots: true,
        infinite: true,
        speed: 500,
        slidesToShow: 1,
        slidesToScroll: 1,
        autoplay: true,
        fade: true,
        arrows: false
    };

    const categorySettings = {
        dots: false,
        infinite: true,
        speed: 1000,
        slidesToShow: 8,
        slidesToScroll: 1,
        autoplay: true,
        responsive: [
            { breakpoint: 1025, settings: { slidesToShow: 4 } },
            { breakpoint: 768, settings: { slidesToShow: 3 } },
            { breakpoint: 480, settings: { slidesToShow: 2 } }
        ]
    };

    const productSliderSettings = {
        dots: false,
        infinite: true,
        speed: 1000,
        slidesToShow: 5,
        slidesToScroll: 1,
        autoplay: true,
        responsive: [
            { breakpoint: 1025, settings: { slidesToShow: 3 } },
            { breakpoint: 768, settings: { slidesToShow: 2 } },
            { breakpoint: 480, settings: { slidesToShow: 1 } }
        ]
    };

    // Reusable banner grid for static slider arrays (Top, Middle, Bottom positions)
    const SliderBanner = ({ sliders, maxCols = 4 }) => (
        <section className={`banners mb-25 ${!sliders.length ? 'd-none' : ''}`}>
            <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                <div className="row">
                    {sliders.map(slider => (
                        <div key={slider.id} className={`col-lg-${Math.floor(12 / Math.min(sliders.length, maxCols))} col-md-6 col-12 mb-10`}>
                            <div className="banner-img wow animate__animated animate__fadeInUp" data-wow-delay="0">
                                <a href={getSliderLink(slider)}>
                                    <img src={getAssetUrl(slider.image)} alt={slider.name || ''} style={{ width: '100%', borderRadius: '8px' }} />
                                </a>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );

    // Filter Main banner sliders
    const carouselSliders = mainSliders.filter(s => !s.subposition || s.subposition === 'Main' || s.subposition === '');
    const r1c1Slider = mainSliders.find(s => s.subposition === 'R1C1');
    const r2c1Slider = mainSliders.find(s => s.subposition === 'R2C1');
    const r1c2Slider = mainSliders.find(s => s.subposition === 'R1C2');
    const r2c2Slider = mainSliders.find(s => s.subposition === 'R2C2');

    // Filter homepage deal sections
    const dealSection = sections.find(s => s.isDeal && s.page === 'home');
    let dealBanners = [];
    if (dealSection && dealSection.image) {
        try {
            dealBanners = JSON.parse(dealSection.image);
        } catch (e) {
            console.error("Failed to parse deal banners JSON on Home", e);
        }
    }
    const dr1c1 = dealBanners.find(b => b.position === 'DR1C1');
    const dr1c2 = dealBanners.find(b => b.position === 'DR1C2');
    const dr2c1 = dealBanners.find(b => b.position === 'DR2C1');
    const dr2mid = dealBanners.find(b => b.position === 'DR2Mid');
    const dr2c2 = dealBanners.find(b => b.position === 'DR2C2');

    const homeDealsScrollRef = React.useRef(null);

    React.useEffect(() => {
        const el = homeDealsScrollRef.current;
        if (!el || dealBanners.length === 0) return;

        let isDown = false;
        let startX;
        let scrollLeftVal;

        const onMouseDown = (e) => {
            isDown = true;
            startX = e.pageX - el.offsetLeft;
            scrollLeftVal = el.scrollLeft;
        };
        const onMouseLeave = () => { isDown = false; };
        const onMouseUp = () => { isDown = false; };
        const onMouseMove = (e) => {
            if(!isDown) return;
            e.preventDefault();
            const x = e.pageX - el.offsetLeft;
            const walk = (x - startX) * 2;
            el.scrollLeft = scrollLeftVal - walk;
        };

        const onTouchStart = () => { isDown = true; };
        const onTouchEnd = () => { isDown = false; };

        el.addEventListener('mousedown', onMouseDown);
        el.addEventListener('mouseleave', onMouseLeave);
        el.addEventListener('mouseup', onMouseUp);
        el.addEventListener('mousemove', onMouseMove);
        el.addEventListener('touchstart', onTouchStart, { passive: true });
        el.addEventListener('touchend', onTouchEnd, { passive: true });

        const interval = setInterval(() => {
            if (isDown) return;
            const cardWidth = 312 + 16; // 328px
            const maxScroll = el.scrollWidth - el.clientWidth;
            if (el.scrollLeft >= maxScroll - 10) {
                el.scrollTo({ left: 0, behavior: 'smooth' });
            } else {
                const nextPos = Math.floor((el.scrollLeft + cardWidth) / cardWidth) * cardWidth;
                el.scrollTo({ left: nextPos, behavior: 'smooth' });
            }
        }, 3000);

        return () => {
            el.removeEventListener('mousedown', onMouseDown);
            el.removeEventListener('mouseleave', onMouseLeave);
            el.removeEventListener('mouseup', onMouseUp);
            el.removeEventListener('mousemove', onMouseMove);
            el.removeEventListener('touchstart', onTouchStart);
            el.removeEventListener('touchend', onTouchEnd);
            clearInterval(interval);
        };
    }, [dealBanners]);

    return (
        <>
            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes skeleton-glow {
                    0% { background-color: #f2f2f2; }
                    50% { background-color: #e5e5e5; }
                    100% { background-color: #f2f2f2; }
                }
                .skeleton-pulse {
                    animation: skeleton-glow 1.5s ease-in-out infinite !important;
                }
                .skeleton-category-img {
                    width: 100px;
                    height: 100px;
                    border-radius: 50%;
                }
                @media (max-width: 767px) {
                    .skeleton-category-img {
                        width: 95px !important;
                        height: 95px !important;
                    }
                }
                @media (max-width: 767px) {
                    .auto-scroll-container,
                    .manual-scroll-container {
                        flex-wrap: nowrap !important;
                        scrollbar-width: none;
                        -ms-overflow-style: none;
                    }
                    .auto-scroll-container::-webkit-scrollbar,
                    .manual-scroll-container::-webkit-scrollbar {
                        display: none !important;
                    }
                    .home-slider-img {
                        width: 100% !important;
                        height: 100% !important;
                        object-fit: cover !important;
                    }
                    .home-slider {
                        aspect-ratio: 312 / 190 !important;
                        height: auto !important;
                        min-height: unset !important;
                        padding-top: 12px !important;
                        padding-bottom: 10px !important;
                    }
                    .home-slide-cover,
                    .hero-slider-1 {
                        aspect-ratio: 312 / 190 !important;
                        height: auto !important;
                        min-height: unset !important;
                    }
                    .hero-slider-1 .slick-slider,
                    .hero-slider-1 .slick-list,
                    .hero-slider-1 .slick-track,
                    .hero-slider-1 .slick-slide,
                    .hero-slider-1 .slick-slide * {
                        height: 100% !important;
                        min-height: unset !important;
                    }
                    .popular-categories .section-title h3 {
                        font-size: 14px !important;
                        line-height: 22px !important;
                        margin-bottom: 10px !important;
                    }
                    .popular-categories .col-4 {
                        width: auto !important;
                        padding-left: 6px !important;
                        padding-right: 6px !important;
                        margin-bottom: 5px !important;
                    }
                    .popular-categories figure {
                        gap: 6px !important;
                    }
                    .popular-categories img {
                        width: 95px !important;
                        height: 95px !important;
                        border-radius: 7.639px !important;
                        border: 0.849px solid #F9F9F9 !important;
                    }
                    .popular-categories h6 span {
                        font-size: 10px !important;
                    }
                    .section-title h3 {
                        font-size: 14px !important;
                        line-height: 22px !important;
                    }
                    

                    .product-list-small-section-title {
                        font-size: 12px !important;
                        border-bottom: none !important;
                        margin-bottom: 12px !important;
                        padding-bottom: 0 !important;
                    }
                    .why-choose-logo {
                        height: 18px !important;
                        width: auto !important;
                    }
                    .product-small-card-text-container {
                        height: auto !important;
                        min-height: 140px !important;
                    }
                }
                .why-choose-logo {
                    height: 95px !important;
                    width: auto !important;
                    max-width: 80% !important;
                    max-height: 80% !important;
                }
                @media (max-width: 991px) {
                    .why-choose-logo {
                        height: 35px !important;
                        width: auto !important;
                    }
                }
                @media (min-width: 768px) {
                    .home-hero-row {
                        container-type: inline-size;
                        --hero-gap: 1.2cqi;
                        --hero-side: 14.6cqi;
                        gap: var(--hero-gap) !important;
                    }
                    .home-slide-cover {
                        aspect-ratio: 9 / 4;
                        width: 100%;
                    }
                    .home-slider-img {
                        width: 100% !important;
                        aspect-ratio: 9 / 4 !important;
                        height: auto !important;
                        object-fit: cover !important;
                        display: block !important;
                        border-radius: 9px !important;
                    }
                    .home-hero-side-col {
                        flex-direction: column !important;
                        gap: var(--hero-gap) !important;
                        width: var(--hero-side) !important;
                        flex-shrink: 0 !important;
                    }
                    .home-hero-side-img {
                        width: var(--hero-side) !important;
                        height: var(--hero-side) !important;
                        aspect-ratio: 1 / 1 !important;
                        object-fit: cover !important;
                        border-radius: 9px !important;
                    }
                    /* Global Small Card Desktop/Tablet Overrides to ensure center alignment */
                    .product-small-card-text-container {
                        display: flex !important;
                        flex-direction: column !important;
                        justify-content: center !important;
                        min-height: clamp(76px, 5.8vw, 102px) !important;
                        height: auto !important;
                    }
                    .product-small-card-article {
                        align-items: center !important;
                    }
                }
            `}} />
            {/* 1. MAIN SLIDER */}
            {isMainLoading ? (
                <BannerSkeleton isMobile={isMobile} />
            ) : (
                mainSliders.length > 0 && (
                    <section className="home-slider position-relative pt-25 pb-20">
                    <div className="home-hero-grid" style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                        <div className="home-hero-row" style={{ display: 'flex', alignItems: 'stretch', gap: 'var(--hero-gap, 14px)', width: '100%' }}>
                            {/* Left Banners — fluid square stacked, matching hero height */}
                            <div className="d-none d-lg-flex home-hero-side-col" style={{ flexDirection: 'column', gap: '15px', width: '173px', flexShrink: 0 }}>
                                {r1c1Slider ? (
                                    <a href={getSliderLink(r1c1Slider)}>
                                        <img src={getAssetUrl(r1c1Slider.image)} alt={r1c1Slider.name || ''} className="home-hero-side-img" style={{ width: '173px', height: '173px', objectFit: 'cover', borderRadius: '9px' }} />
                                    </a>
                                ) : (
                                    <img src={mainR1Left} alt="Main R1 Left" className="home-hero-side-img" style={{ width: '173px', height: '173px', objectFit: 'cover', borderRadius: '9px' }} />
                                )}
                                {r2c1Slider ? (
                                    <a href={getSliderLink(r2c1Slider)}>
                                        <img src={getAssetUrl(r2c1Slider.image)} alt={r2c1Slider.name || ''} className="home-hero-side-img" style={{ width: '173px', height: '173px', objectFit: 'cover', borderRadius: '9px' }} />
                                    </a>
                                ) : (
                                    <img src={mainR2Left} alt="Main R2 Left" className="home-hero-side-img" style={{ width: '173px', height: '173px', objectFit: 'cover', borderRadius: '9px' }} />
                                )}
                            </div>

                            {/* Main Slider — Figma: 992x361 */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div className="home-slide-cover" style={{ borderRadius: '9px', overflow: 'hidden' }}>
                                    <div className="hero-slider-1 style-2 dot-style-1 dot-style-1-position-1">
                                        <Slider {...heroSettings}>
                                            {carouselSliders.length > 0 ? (
                                                carouselSliders.map(slider => (
                                                    <div key={slider.id}>
                                                        <a href={getSliderLink(slider)}>
                                                            <img 
                                                                src={getAssetUrl((isMobile && slider.mobileImage) ? slider.mobileImage : slider.image)} 
                                                                alt={slider.name || ''} 
                                                                className="home-slider-img" 
                                                            />
                                                        </a>
                                                    </div>
                                                ))
                                            ) : (
                                                <div>
                                                    <a href="#">
                                                        <img src="/src/assets/figma/img_3.png" alt="Fallback Slider" className="home-slider-img" />
                                                    </a>
                                                </div>
                                            )}
                                        </Slider>
                                    </div>
                                </div>

                                {/* Mobile-Only Banner Grid Row (c1r1, c1r2, c2r1, c2r2) */}
                                {isMobile && (
                                    <div className="d-flex d-md-none justify-content-between" style={{ marginTop: '12px', gap: '8px' }}>
                                        {/* Box 1: c1r1 / R1C1 */}
                                        <div style={{ width: '72px', height: '72px', borderRadius: '6.158px', overflow: 'hidden', flex: 1, aspectRatio: '1/1' }}>
                                            <a href={r1c1Slider ? getSliderLink(r1c1Slider) : '#'}>
                                                <img src={r1c1Slider ? getAssetUrl(r1c1Slider.image) : mainR1Left} alt="R1C1" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            </a>
                                        </div>
                                        {/* Box 2: c1r2 / R2C1 */}
                                        <div style={{ width: '72px', height: '72px', borderRadius: '9.237px', overflow: 'hidden', flex: 1, aspectRatio: '1/1' }}>
                                            <a href={r2c1Slider ? getSliderLink(r2c1Slider) : '#'}>
                                                <img src={r2c1Slider ? getAssetUrl(r2c1Slider.image) : mainR2Left} alt="R2C1" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            </a>
                                        </div>
                                        {/* Box 3: c2r1 / R1C2 */}
                                        <div style={{ width: '72px', height: '72px', borderRadius: '9.237px', overflow: 'hidden', flex: 1, aspectRatio: '1/1' }}>
                                            <a href={r1c2Slider ? getSliderLink(r1c2Slider) : '#'}>
                                                <img src={r1c2Slider ? getAssetUrl(r1c2Slider.image) : mainR1Right} alt="R1C2" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            </a>
                                        </div>
                                        {/* Box 4: c2r2 / R2C2 with Video Icon */}
                                        <div style={{ width: '72px', height: '72px', borderRadius: '9.237px', overflow: 'hidden', flex: 1, aspectRatio: '1/1', position: 'relative' }}>
                                            <a href={r2c2Slider ? getSliderLink(r2c2Slider) : '#'}>
                                                <img src={r2c2Slider ? getAssetUrl(r2c2Slider.image) : mainR2Right} alt="R2C2" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                {/* Video Play Icon Overlay */}
                                                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '22px', height: '22px', background: 'rgba(255,255,255,0.85)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                                    <svg width="10" height="10" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5.5 11.5L11 7.5L5.5 3.5V11.5Z" fill="#0A6738" /></svg>
                                                </div>
                                            </a>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Right Banners — fluid square stacked, matching hero height */}
                            <div className="d-none d-lg-flex home-hero-side-col" style={{ flexDirection: 'column', gap: '15px', width: '173px', flexShrink: 0 }}>
                                {r1c2Slider ? (
                                    <a href={getSliderLink(r1c2Slider)}>
                                        <img src={getAssetUrl(r1c2Slider.image)} alt={r1c2Slider.name || ''} className="home-hero-side-img" style={{ width: '173px', height: '173px', objectFit: 'cover', borderRadius: '9px' }} />
                                    </a>
                                ) : (
                                    <img src={mainR1Right} alt="Main R1 Right" className="home-hero-side-img" style={{ width: '173px', height: '173px', objectFit: 'cover', borderRadius: '9px' }} />
                                )}
                                {r2c2Slider ? (
                                    <a href={getSliderLink(r2c2Slider)}>
                                        <img src={getAssetUrl(r2c2Slider.image)} alt={r2c2Slider.name || ''} className="home-hero-side-img" style={{ width: '173px', height: '173px', objectFit: 'cover', borderRadius: '9px' }} />
                                    </a>
                                ) : (
                                    <img src={mainR2Right} alt="Main R2 Right" className="home-hero-side-img" style={{ width: '173px', height: '173px', objectFit: 'cover', borderRadius: '9px' }} />
                                )}
                            </div>
                        </div>
                    </div>
                </section>
                )
            )}



            {/* 2. Featured Categories */}
            {isMainLoading ? (
                <section className="popular-categories section-padding">
                    <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                        <div className="section-title">
                            <div className="title">
                                <h3 className="global-heading-style" style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontWeight: 600 }}>Featured Categories</h3>
                            </div>
                        </div>
                        <div className="row flex-nowrap flex-md-wrap overflow-auto manual-scroll-container justify-content-center" style={{ paddingBottom: '15px' }}>
                            {Array.from({ length: isMobile ? 3 : 6 }).map((_, idx) => (
                                <CategorySkeleton key={idx} />
                            ))}
                        </div>
                    </div>
                </section>
            ) : (
                categories.length > 0 && (
                    <section className="popular-categories section-padding">
                    <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }} className="wow animate__animated animate__fadeIn">
                        <div className="section-title">
                            <div className="title">
                                <h3 className="global-heading-style" style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontWeight: 600 }}>Featured Categories</h3>
                            </div>
                        </div>
                        <div className="row flex-nowrap flex-md-wrap overflow-auto manual-scroll-container justify-content-center" style={{ paddingBottom: '15px' }}>
                            {categories.map(cat => (
                                <div key={cat.id} className="col-4 col-sm-3 col-md-2 mb-3" style={{ flexShrink: 0 }}>
                                    <figure
                                        className="img-hover-scale overflow-hidden text-center d-flex flex-column align-items-center"
                                        style={{ cursor: 'pointer', gap: '10px' }}
                                        onClick={() => navigate(`/shop/${cat.slug}`)}
                                    >
                                        <div className="end" style={{ display: 'inline-block' }}>
                                            <img src={getAssetUrl(cat.image)} alt={cat.name} style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', border: '1px solid #F9F9F9' }} />
                                        </div>
                                        <h6 className="text-center" style={{ margin: 0 }}>
                                            <span className="end" style={{ fontSize: 'clamp(11px, 0.9vw, 14px)', color: 'var(--yf-primary-dark)', fontFamily: 'var(--font-poppins)', fontWeight: 600 }}>{cat.name}</span>
                                        </h6>
                                    </figure>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
                )
            )}

            {/* 3. TOP SLIDER */}
            {topSliders.length > 0 && <SliderBanner sliders={topSliders} />}



            {/* 5. Popular Products (Figma Layout: Grid with Search and Pagination) */}
            {(popularProducts.length > 0 || popularSearch) && (
                <section className="section-padding pb-5">
                    <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                        <div className="section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', flexWrap: 'wrap', gap: '15px' }}>
                            <h1 className="global-heading-style" style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontWeight: 600, lineHeight: '22px', margin: 0 }}>Explore Premium Organic Products in Pune</h1>

                            {/* Search field in section header */}
                            <div ref={popularSearchRef} style={{ position: 'relative', width: isMobile ? '100%' : '200px' }}>
                                <form onSubmit={handlePopularSearchSubmit} style={{ display: 'flex', alignItems: 'center', backgroundColor: '#F2F2F2', borderRadius: '5px', height: '35px', padding: '0 10px' }}>
                                    <button type="submit" style={{ border: 'none', background: 'transparent', padding: 0, display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0A6738" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}>
                                            <circle cx="11" cy="11" r="8"></circle>
                                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                        </svg>
                                    </button>
                                    <input 
                                        type="text" 
                                        placeholder="Search for Product" 
                                        value={popularInputVal}
                                        onChange={(e) => {
                                            setPopularInputVal(e.target.value);
                                        }}
                                        style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '13px', color: '#333', width: '100%', fontFamily: 'Poppins, sans-serif' }} 
                                    />
                                    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginLeft: '5px' }}>
                                        <path d="M1 1L5 5L9 1" stroke="#0A6738" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </form>
                                {/* Search Suggestions Dropdown */}
                                {isPopularSuggestionsOpen && popularSuggestions.length > 0 && (
                                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: '#fff', boxShadow: '0 8px 20px rgba(0,0,0,0.15)', borderRadius: '0 0 8px 8px', zIndex: 9999, padding: '8px 0', maxHeight: '350px', overflowY: 'auto', marginTop: '2px' }}>
                                        {popularSuggestions.map(product => (
                                            <Link
                                                key={product.id}
                                                to={`/product/${product.slug}`}
                                                onClick={() => {
                                                    setIsPopularSuggestionsOpen(false);
                                                    setPopularInputVal('');
                                                }}
                                                style={{ display: 'flex', alignItems: 'center', padding: '8px 15px', color: '#333', fontSize: '13px', textDecoration: 'none', gap: '10px', fontFamily: 'Poppins, sans-serif', transition: 'background-color 0.2s', borderBottom: '1px solid #f9f9f9' }}
                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                            >
                                                {product.images?.[0] && <img src={getAssetUrl(product.images[0]?.image || product.images[0])} alt="" style={{ width: '30px', height: '30px', objectFit: 'cover', borderRadius: '4px' }} />}
                                                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.name}</span>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="row flex-wrap" style={{ paddingBottom: '20px' }}>
                            {isPopularLoading ? (
                                Array.from({ length: 8 }).map((_, idx) => (
                                    <div key={idx} className="col-6 col-sm-6 col-md-4 col-lg-3 mb-3 d-flex justify-content-center">
                                        <ProductCardSkeleton isMobile={isMobile} />
                                    </div>
                                ))
                            ) : popularProducts.length > 0 ? (
                                popularProducts.map(product => (
                                    <div key={product.id} className="col-6 col-sm-6 col-md-4 col-lg-3 mb-3 d-flex justify-content-center">
                                        <ProductCard product={product} />
                                    </div>
                                ))
                            ) : (
                                <div className="col-12 text-center" style={{ padding: '40px 0', color: '#7E7E7E', fontFamily: 'Poppins, sans-serif' }}>
                                    No popular products found matching your search.
                                </div>
                            )}
                        </div>

                        {/* Dynamic Pagination */}
                        {popularTotalPages > 1 && (
                            <div className="pagination-area mt-15 mb-sm-5 mb-lg-0" style={{ display: 'flex', justifyContent: 'center' }}>
                                <nav aria-label="Page navigation example">
                                    <ul className="pagination justify-content-start" style={{ display: 'flex', gap: '5px', listStyle: 'none', padding: 0 }}>
                                        <li className={`page-item ${popularPage === 1 ? 'disabled' : ''}`}>
                                            <a 
                                                className="page-link" 
                                                href="#!" 
                                                onClick={(e) => { 
                                                    e.preventDefault(); 
                                                    if (popularPage > 1) setPopularPage(popularPage - 1); 
                                                }}
                                                style={{ 
                                                     borderRadius: '4px', 
                                                     border: '1px solid #ECECEC', 
                                                     color: '#7E7E7E', 
                                                     display: 'flex', 
                                                     alignItems: 'center', 
                                                     justifyContent: 'center', 
                                                     width: '40px', 
                                                     height: '40px',
                                                     cursor: popularPage === 1 ? 'not-allowed' : 'pointer',
                                                     opacity: popularPage === 1 ? 0.5 : 1
                                                }}
                                             >
                                                 <svg width="6" height="10" viewBox="0 0 6 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                     <path d="M5 9L1 5L5 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                                 </svg>
                                             </a>
                                         </li>
                                         
                                         {Array.from({ length: popularTotalPages }, (_, i) => i + 1).map(pageNum => (
                                             <li key={pageNum} className={`page-item ${popularPage === pageNum ? 'active' : ''}`}>
                                                 <a 
                                                     className="page-link" 
                                                     href="#!" 
                                                     onClick={(e) => { 
                                                         e.preventDefault(); 
                                                         setPopularPage(pageNum); 
                                                     }}
                                                     style={{ 
                                                         borderRadius: '4px', 
                                                         border: '1px solid #ECECEC', 
                                                         backgroundColor: popularPage === pageNum ? '#0A6738' : '#F2F2F2', 
                                                         color: popularPage === pageNum ? '#FFF' : '#253D4E', 
                                                         fontWeight: 'bold', 
                                                         display: 'flex', 
                                                         alignItems: 'center', 
                                                         justifyContent: 'center', 
                                                         width: '40px', 
                                                         height: '40px',
                                                         cursor: 'pointer'
                                                     }}
                                                 >
                                                     {pageNum}
                                                 </a>
                                             </li>
                                         ))}

                                         <li className={`page-item ${popularPage === popularTotalPages ? 'disabled' : ''}`}>
                                             <a 
                                                 className="page-link" 
                                                 href="#!" 
                                                 onClick={(e) => { 
                                                     e.preventDefault(); 
                                                     if (popularPage < popularTotalPages) setPopularPage(popularPage + 1); 
                                                 }}
                                                 style={{ 
                                                     borderRadius: '4px', 
                                                     border: '1px solid #ECECEC', 
                                                     color: '#7E7E7E', 
                                                     display: 'flex', 
                                                     alignItems: 'center', 
                                                     justifyContent: 'center', 
                                                     width: '40px', 
                                                     height: '40px',
                                                     cursor: popularPage === popularTotalPages ? 'not-allowed' : 'pointer',
                                                     opacity: popularPage === popularTotalPages ? 0.5 : 1
                                                 }}
                                             >
                                                 <svg width="6" height="10" viewBox="0 0 6 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                     <path d="M1 9L5 5L1 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                                 </svg>
                                             </a>
                                         </li>
                                     </ul>
                                 </nav>
                             </div>
                         )}
                    </div>
                </section>
            )}

            {/* 6. MIDDLE SLIDER */}
            {middleSliders.length > 0 && <SliderBanner sliders={middleSliders} />}

            {/* 6.5 DYNAMIC SECTIONS from Admin */}
            {sections.filter(s => !s.isDeal && s.position !== 'cooking_challenge').map(section => {
                const products = section.category?.products || [];
                if (products.length === 0) return null;
                return (
                    <section key={section.id} className="section-padding pb-5">
                        <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                            <div className="section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <h3 style={{ fontStyle: 'italic', color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontWeight: 600 }}>{section.name}</h3>
                                <Link to={`/shop/${section.category?.slug}`} style={{ color: '#0A6738', fontSize: '14px', fontWeight: '600', fontFamily: 'Poppins, sans-serif' }}>View All <ArrowRight size={16} /></Link>
                            </div>
                            <div className="row product-grid-4">
                                {products.map(product => (
                                    <div key={product.id} className="col-lg-1-5 col-md-4 col-12 col-sm-6">
                                        <ProductCard product={product} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                );
            })}

            {/* 7. Deals Section (Restructured 2-over-3 Layout) */}
            {isMainLoading ? (
                isMobile ? (
                    <section className="best-deals-mobile" style={{ background: '#F2FFD6', padding: '20px 0 35px 0', marginBottom: '20px' }}>
                        <BestDealsSkeleton isMobile={true} />
                    </section>
                ) : (
                    <section className="section-padding pb-5">
                        <BestDealsSkeleton isMobile={false} />
                    </section>
                )
            ) : (
                <>
                    {!isMobile && (
                        <section className="section-padding pb-5">
                            <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                                <div className="section-title">
                                    <h3 style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontWeight: 600 }}>Best Deals</h3>
                                </div>

                                {/* Row 1: Two Equal Wide Banners */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'clamp(14px, 1.8vw, 26px)', marginBottom: 'clamp(14px, 1.65vw, 24px)' }}>
                                    <div style={{ position: 'relative' }}>
                                        {dr1c1 ? (
                                            <a href={getSliderLink(dr1c1)}>
                                                <img src={getAssetUrl(dr1c1.image)} style={{ width: '100%', height: 'clamp(220px, 23.5vw, 415px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R1 C1" />
                                            </a>
                                        ) : (
                                            <img src={bestDealsR1C1} style={{ width: '100%', height: 'clamp(220px, 23.5vw, 415px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R1 C1" />
                                        )}
                                    </div>
                                    <div style={{ position: 'relative' }}>
                                        {dr1c2 ? (
                                            <a href={getSliderLink(dr1c2)}>
                                                <img src={getAssetUrl(dr1c2.image)} style={{ width: '100%', height: 'clamp(220px, 23.5vw, 415px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R1 C2" />
                                            </a>
                                        ) : (
                                            <img src={bestDealsR1C2} style={{ width: '100%', height: 'clamp(220px, 23.5vw, 415px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R1 C2" />
                                        )}
                                    </div>
                                </div>

                                {/* Row 2: Ad | Video | Ad (1fr : 2.08fr : 1fr) */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2.08fr) minmax(0, 1fr)', gap: 'clamp(12px, 1.65vw, 24px)' }}>
                                    {/* Left Advertisement */}
                                    <div style={{ position: 'relative' }}>
                                        {dr2c1 ? (
                                            <a href={getSliderLink(dr2c1)}>
                                                <img src={getAssetUrl(dr2c1.image)} style={{ width: '100%', height: 'clamp(250px, 26.8vw, 475px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R2 Left" />
                                            </a>
                                        ) : (
                                            <img src={bestDealsR2Left} style={{ width: '100%', height: 'clamp(250px, 26.8vw, 475px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R2 Left" />
                                        )}
                                    </div>

                                    {/* Center Video Banner */}
                                    <div style={{ position: 'relative' }}>
                                        {dr2mid ? (
                                            <a href={getSliderLink(dr2mid)}>
                                                <img src={getAssetUrl(dr2mid.image)} style={{ width: '100%', height: 'clamp(250px, 26.8vw, 475px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R2 Mid" />
                                            </a>
                                        ) : (
                                            <img src={bestDealsR2Mid} style={{ width: '100%', height: 'clamp(250px, 26.8vw, 475px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R2 Mid" />
                                        )}
                                        {/* Video Play Button Overlay */}
                                        <div style={{
                                            position: 'absolute',
                                            top: '50%',
                                            left: '50%',
                                            transform: 'translate(-50%, -50%)',
                                            width: '64px',
                                            height: '64px',
                                            backgroundColor: 'rgba(255,255,255,0.2)',
                                            borderRadius: '50%',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: '#fff',
                                            cursor: 'pointer',
                                            border: '2px solid #fff',
                                            backdropFilter: 'blur(4px)'
                                        }}>
                                            <svg width="32" height="32" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M5.5 11.5L11 7.5L5.5 3.5V11.5Z" fill="currentColor" />
                                            </svg>
                                        </div>
                                    </div>

                                    {/* Right Advertisement */}
                                    <div style={{ position: 'relative' }}>
                                        {dr2c2 ? (
                                            <a href={getSliderLink(dr2c2)}>
                                                <img src={getAssetUrl(dr2c2.image)} style={{ width: '100%', height: 'clamp(250px, 26.8vw, 475px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R2 Right" />
                                            </a>
                                        ) : (
                                            <img src={bestDealsR2Right} style={{ width: '100%', height: 'clamp(250px, 26.8vw, 475px)', objectFit: 'fill', borderRadius: '10px' }} alt="Best Deal R2 Right" />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Mobile-Only Best Deals swipe carousel */}
                    {isMobile && dealSection && dealBanners.length > 0 && (
                        <section className="best-deals-mobile" style={{ background: '#F2FFD6', padding: '20px 0 35px 0', marginBottom: '20px' }}>
                            <div style={{ padding: '0 24px' }}>
                                <div className="section-title" style={{ margin: '0 0 12px 0' }}>
                                    <h3 style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontSize: '14px', fontWeight: 600, lineHeight: '22px', margin: 0 }}>Best Deals</h3>
                                </div>
                                <div ref={homeDealsScrollRef} className="d-flex flex-nowrap overflow-auto" style={{ gap: '16px', paddingBottom: '5px', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                                    {dealBanners.map((banner, idx) => (
                                        <div key={idx} style={{ width: '312px', height: '159px', flexShrink: 0, borderRadius: '9px', overflow: 'hidden', position: 'relative' }}>
                                            <a href={getSliderLink(banner)}>
                                                <img src={getAssetUrl(banner.image)} alt={banner.name || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}
                </>
            )}

            {/* 8. BOTTOM SLIDER */}
            {bottomSliders.length > 0 && <SliderBanner sliders={bottomSliders} containerClass="container-fluid" maxCols={2} />}

            {/* 9. 4-Column Compact Products Section */}
            <section className="section-padding mb-10 mt-10">
                <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                    {isMainLoading ? (
                        !isMobile ? (
                            <div className="row text-start">
                                <div className="col-12 col-md-6 col-lg-4 col-xl-3 mb-md-0 mb-4">
                                    <h4 className="section-title style-1 mb-30 product-list-small-section-title global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Top Selling</h4>
                                    <div className="product-list-small d-flex flex-column" style={{ gap: '10px' }}>
                                        {Array.from({ length: 3 }).map((_, idx) => (
                                            <ProductSmallCardSkeleton key={idx} isMobile={false} />
                                        ))}
                                    </div>
                                </div>
                                <div className="col-12 col-md-6 col-lg-4 col-xl-3 mb-md-0 mb-4">
                                    <h4 className="section-title style-1 mb-30 product-list-small-section-title global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Trending Products</h4>
                                    <div className="product-list-small d-flex flex-column" style={{ gap: '10px' }}>
                                        {Array.from({ length: 3 }).map((_, idx) => (
                                            <ProductSmallCardSkeleton key={idx} isMobile={false} />
                                        ))}
                                    </div>
                                </div>
                                <div className="col-12 col-md-6 col-lg-4 col-xl-3 mb-md-0 mb-4">
                                    <h4 className="section-title style-1 mb-30 product-list-small-section-title global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Recently Added</h4>
                                    <div className="product-list-small d-flex flex-column" style={{ gap: '10px' }}>
                                        {Array.from({ length: 3 }).map((_, idx) => (
                                            <ProductSmallCardSkeleton key={idx} isMobile={false} />
                                        ))}
                                    </div>
                                </div>
                                <div className="col-12 col-md-6 col-lg-4 col-xl-3 mb-md-0 mb-4">
                                    <h4 className="section-title style-1 mb-30 product-list-small-section-title global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Top Rated</h4>
                                    <div className="product-list-small d-flex flex-column" style={{ gap: '10px' }}>
                                        {Array.from({ length: 3 }).map((_, idx) => (
                                            <ProductSmallCardSkeleton key={idx} isMobile={false} />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="d-flex flex-column" style={{ gap: '25px' }}>
                                <div>
                                    <h4 className="section-title style-1 mb-15 global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Top Selling</h4>
                                    <div className="scroll-container" style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px' }}>
                                        {Array.from({ length: 3 }).map((_, idx) => (
                                            <div key={idx} style={{ width: '92vw', flexShrink: 0 }}>
                                                <ProductSmallCardSkeleton isMobile={true} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <h4 className="section-title style-1 mb-15 global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Trending Products</h4>
                                    <div className="scroll-container" style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px' }}>
                                        {Array.from({ length: 3 }).map((_, idx) => (
                                            <div key={idx} style={{ width: '92vw', flexShrink: 0 }}>
                                                <ProductSmallCardSkeleton isMobile={true} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <h4 className="section-title style-1 mb-15 global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Recently Added</h4>
                                    <div className="scroll-container" style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px' }}>
                                        {Array.from({ length: 3 }).map((_, idx) => (
                                            <div key={idx} style={{ width: '92vw', flexShrink: 0 }}>
                                                <ProductSmallCardSkeleton isMobile={true} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <h4 className="section-title style-1 mb-15 global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Top Rated</h4>
                                    <div className="scroll-container" style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px' }}>
                                        {Array.from({ length: 3 }).map((_, idx) => (
                                            <div key={idx} style={{ width: '92vw', flexShrink: 0 }}>
                                                <ProductSmallCardSkeleton isMobile={true} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )
                    ) : (
                        <>
                            {/* Desktop/Tablet Grid View */}
                            {!isMobile && (
                                <div className="row text-start">
                                    <div className="col-12 col-md-6 col-lg-4 col-xl-3 mb-md-0 mb-4">
                                        <h4 className="section-title style-1 mb-30 product-list-small-section-title global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Top Selling</h4>
                                        <div className="product-list-small d-flex flex-column" style={{ gap: '10px' }}>
                                            {topSellingList.map(p => (
                                                <div key={p.id}>
                                                    <ProductSmallCard product={p} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="col-12 col-md-6 col-lg-4 col-xl-3 mb-md-0 mb-4">
                                        <h4 className="section-title style-1 mb-30 product-list-small-section-title global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Trending Products</h4>
                                        <div className="product-list-small d-flex flex-column" style={{ gap: '10px' }}>
                                            {trendingList.map(p => (
                                                <div key={p.id}>
                                                    <ProductSmallCard product={p} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="col-12 col-md-6 col-lg-4 col-xl-3 mb-md-0 mb-4">
                                        <h4 className="section-title style-1 mb-30 product-list-small-section-title global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Recently Added</h4>
                                        <div className="product-list-small d-flex flex-column" style={{ gap: '10px' }}>
                                            {recentlyAddedList.map(p => (
                                                <div key={p.id}>
                                                    <ProductSmallCard product={p} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="col-12 col-md-6 col-lg-4 col-xl-3 mb-md-0 mb-4">
                                        <h4 className="section-title style-1 mb-30 product-list-small-section-title global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Top Rated</h4>
                                        <div className="product-list-small d-flex flex-column" style={{ gap: '10px' }}>
                                            {topRatedList.map(p => (
                                                <div key={p.id}>
                                                    <ProductSmallCard product={p} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Mobile Horizontal Scrolling Compact Product View (Dynamic & limited to 3 items) */}
                            {isMobile && (
                                <div className="d-flex flex-column" style={{ gap: '25px' }}>
                                    <div>
                                        <h4 className="section-title style-1 mb-15 global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Top Selling</h4>
                                        <div className="scroll-container" style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px', WebkitOverflowScrolling: 'touch' }}>
                                            {topSellingList.map(p => (
                                                <div key={p.id} style={{ width: '92vw', flexShrink: 0 }}>
                                                    <ProductSmallCard product={p} isMobile={true} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="section-title style-1 mb-15 global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Trending Products</h4>
                                        <div className="scroll-container" style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px', WebkitOverflowScrolling: 'touch' }}>
                                            {trendingList.map(p => (
                                                <div key={p.id} style={{ width: '92vw', flexShrink: 0 }}>
                                                    <ProductSmallCard product={p} isMobile={true} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="section-title style-1 mb-15 global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Recently Added</h4>
                                        <div className="scroll-container" style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px', WebkitOverflowScrolling: 'touch' }}>
                                            {recentlyAddedList.map(p => (
                                                <div key={p.id} style={{ width: '92vw', flexShrink: 0 }}>
                                                    <ProductSmallCard product={p} isMobile={true} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="section-title style-1 mb-15 global-heading-style" style={{ borderBottom: '2px solid #ececec', paddingBottom: '10px', fontWeight: 'bold', color: '#0A6738', fontFamily: 'Poppins, sans-serif' }}>Top Rated</h4>
                                        <div className="scroll-container" style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px', WebkitOverflowScrolling: 'touch' }}>
                                            {topRatedList.map(p => (
                                                <div key={p.id} style={{ width: '92vw', flexShrink: 0 }}>
                                                    <ProductSmallCard product={p} isMobile={true} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </section>

            {/* 10. Upcoming Product Categories - Commented out
            <section className="popular-categories section-padding pb-5">
                <div style={{ maxWidth: '1236px', margin: '0 auto', padding: '0 15px' }} className="wow animate__animated animate__fadeIn">
                    <div className="section-title">
                        <div className="title">
                            <h3 className="global-heading-style" style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontWeight: 600 }}>Upcoming Products & Categories</h3>
                        </div>
                    </div>
                    <div className="d-flex flex-nowrap flex-md-wrap overflow-auto justify-content-center" style={{ gap: '15px', paddingBottom: '15px' }}>
                        {['Beauty & Grooming', 'Makeup & Fragrances', 'Toys & Stationery', 'Health Wellness', 'Hardware', 'Auto Accessories', 'FMCG'].map(cat => (
                            <span key={cat} style={{ flexShrink: 0, whiteSpace: 'nowrap', background: '#EFEFEF', padding: '14px 37px', borderRadius: '20px', color: '#030303', fontSize: '16px', fontFamily: 'Poppins, sans-serif', fontWeight: 600, lineHeight: '22px', transition: 'all 0.3s ease', cursor: 'pointer' }} onMouseOver={(e) => { e.target.style.background = '#0A6738'; e.target.style.color = '#fff'; }} onMouseOut={(e) => { e.target.style.background = '#EFEFEF'; e.target.style.color = '#030303'; }}>{cat}</span>
                        ))}
                    </div>
                </div>
            </section>
            */}

            {/* 11. Dynamic Cooking Challenges Sections */}
            {!isMobile && sections.filter(s => s.position === 'cooking_challenge').map(section => {
                let items = [];
                try {
                    items = JSON.parse(section.image || '[]');
                } catch (e) {
                    console.error("Failed to parse cooking challenge JSON", e);
                }
                if (items.length === 0) return null;
                return (
                    <section key={section.id} className="section-padding" style={{ background: '#F2FFD6', margin: '20px 0', padding: '30px 0' }}>
                        <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }} className="wow animate__animated animate__fadeIn">
                            <div className="section-title" style={{ marginBottom: '10px', display: 'block' }}>
                                <h3 style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontSize: 'clamp(22px, 2.1vw, 34px)', fontWeight: 600, lineHeight: '1.25', marginBottom: '10px', textTransform: 'capitalize' }}>
                                    {section.name}
                                </h3>
                            </div>
                            <div className="d-flex flex-nowrap overflow-auto mb-2" style={{ gap: 'clamp(14px, 1.4vw, 24px)', paddingBottom: '15px', justifyContent: items.length > 4 ? 'flex-start' : 'center' }}>
                                {items.map((item, idx) => {
                                    const cardContent = (
                                        <div className="position-relative overflow-hidden hover-zoom-container" style={{ borderRadius: '12px', width: 'clamp(260px, 21.5vw, 390px)', aspectRatio: '291 / 200', flexShrink: 0, border: '1px solid #e0e0e0', boxShadow: '0 4px 10px rgba(0,0,0,0.05)', position: 'relative' }}>
                                            <img src={getAssetUrl(item.image)} alt={item.description || `Cooking ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }} className="hover-zoom" />
                                            {/* Video Play Button Overlay */}
                                            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '45px', height: '45px', background: 'rgba(255,255,255,0.85)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }}>
                                                <svg width="20" height="20" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5.5 11.5L11 7.5L5.5 3.5V11.5Z" fill="#0A6738" /></svg>
                                            </div>
                                            {item.description && (
                                                <div style={{ position: 'absolute', bottom: '0', left: '0', right: '0', background: 'rgba(10, 103, 56, 0.95)', color: '#fff', padding: '8px 12px', fontSize: '13px', fontWeight: 600, fontFamily: 'Poppins, sans-serif', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                                    {item.description}
                                                </div>
                                            )}
                                        </div>
                                    );

                                    return (
                                        <div key={idx} style={{ flexShrink: 0 }}>
                                            {item.linkType && item.linkType !== 'none' ? (
                                                <a href={getSliderLink(item)} style={{ display: 'block' }}>
                                                    {cardContent}
                                                </a>
                                            ) : cardContent}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>
                );
            })}

            {/* 11. Dynamic Cooking Challenges Sections - Mobile Version */}
            {isMobile && sections.filter(s => s.position === 'cooking_challenge').map(section => {
                let items = [];
                try {
                    items = JSON.parse(section.image || '[]');
                } catch (e) {
                    console.error("Failed to parse cooking challenge JSON", e);
                }
                if (items.length === 0) return null;
                return (
                    <section key={`mobile-${section.id}`} className="section-padding" style={{ background: '#F2FFD6', padding: '20px 0 15px 0', margin: '15px 0' }}>
                        <div style={{ padding: '0 15px' }}>
                            <div className="section-title" style={{ marginBottom: '10px', display: 'block' }}>
                                <h4 style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontSize: '13px', fontWeight: 600, textTransform: 'capitalize', margin: 0 }}>
                                    {section.name}
                                </h4>
                            </div>
                            <div className="d-flex flex-nowrap overflow-auto auto-scroll-container mb-15" style={{ gap: '14px', paddingBottom: '10px' }}>
                                {items.map((item, idx) => {
                                    const cardContent = (
                                        <div className="position-relative overflow-hidden hover-zoom-container" style={{ borderRadius: '6px', width: '149px', height: '101px', flexShrink: 0, border: '0.5px solid #ececec', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                                            <img src={getAssetUrl(item.image)} alt={item.description || `Cooking ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            {/* Video Play Button Overlay */}
                                            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '26px', height: '26px', background: 'rgba(255,255,255,0.85)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                                                <svg width="12" height="12" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5.5 11.5L11 7.5L5.5 3.5V11.5Z" fill="#0A6738" /></svg>
                                            </div>
                                            {item.description && (
                                                <div style={{ position: 'absolute', bottom: '0', left: '0', right: '0', background: 'rgba(10, 103, 56, 0.9)', color: '#fff', padding: '3px 6px', fontSize: '8px', fontWeight: 600, fontFamily: 'Poppins, sans-serif', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                                    {item.description}
                                                </div>
                                            )}
                                        </div>
                                    );

                                    return (
                                        <div key={idx} style={{ flexShrink: 0 }}>
                                            {item.linkType && item.linkType !== 'none' ? (
                                                <a href={getSliderLink(item)} style={{ display: 'block' }}>
                                                    {cardContent}
                                                </a>
                                            ) : cardContent}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>
                );
            })}

            {/* 12. Why Families Choose Section */}
            <WhyChooseSection
                heading="Buy Organic Products Online in Pune, India from Yogi's Farms"
                headingTag="h1"
                showBanner={false}
                showPillars={false}
                sectionStyle={{ backgroundColor: '#FAFDF8', paddingTop: '40px', paddingBottom: '40px' }}
                leftParagraphs={[
                    "Discover organic products for modern kitchens and everyday living. At Yogi's Farms, buy organic products online in Pune, India, and explore organic food products, natural groceries and traditional food essentials, including wood-pressed oils, stone-ground flours and wholesome staples. Our collection brings quality and tradition together, helping families find organic natural products for their homes with convenient online shopping for everyday cooking needs."
                ]}
                rightHeading={null}
                rightParagraphs={[
                    "At Yogi's Farms, we make it easier to buy organic products online in Pune, India. Our approach brings together thoughtful food choices and traditional practices that have been valued in Indian kitchens for generations.",
                    'We pay attention to the details behind the organic food products we offer, from ingredient sourcing to processing and product information. Our collection brings together a variety of traditional cooking oils, stone-ground flours and everyday food essentials. We focus on helping families discover quality products for their kitchens while making everyday food choices easier and more convenient.'
                ]}
            />

            {/* 10. Feature Banners (CorePillars above Testimonials — Home page only) */}
            <FeatureBanners showCorePillars={true} />

            {/* Home Page FAQ */}
            <FaqSection heading="Frequently Asked Questions" faqs={HOME_FAQS} />

            {/* Floating Sidebar attached to right edge */}
            <FloatingSidebar />
        </>
    );
};

export default Home;
