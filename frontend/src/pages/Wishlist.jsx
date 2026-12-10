import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import api, { getAssetUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useImageLightbox } from '../context/ImageLightboxContext';
import FeatureBanners from '../components/FeatureBanners';
import ImageZoomButton from '../components/ImageZoomButton';
import toast from 'react-hot-toast';
import useSEO from '../hooks/useSEO';

const Wishlist = () => {
    useSEO('wishlist');
    const { user, loading: authLoading } = useAuth();
    const { addToCart, cartItems, updateQuantity, removeFromCart } = useCart();
    const { toggleWishlist } = useWishlist();
    const { openLightbox } = useImageLightbox();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const handleAddToCart = async (productId, variantId) => {
        if (actionLoading) return;
        setActionLoading(true);
        try {
            await addToCart(productId, variantId, 1);
        } finally {
            setActionLoading(false);
        }
    };

    const fetchWishlist = () => {
        if(user) {
            api.get('/wishlist')
                .then(res => {
                    if(res.data.status) setItems(res.data.items);
                    setLoading(false);
                })
                .catch(() => setLoading(false));
        }
    };

    useEffect(() => {
        fetchWishlist();
    }, [user]);

    if (!user || !user.name || !user.email) {
        return <Navigate to="/login?redirect=/wishlist" />;
    }

    const handleRemove = async (productId) => {
        await toggleWishlist(productId);
        fetchWishlist();
    };


    if (authLoading) return <div style={{height: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center'}}><img src="/assets/imgs/theme/loader.gif" alt="Loading..." style={{ width: '50px' }} /></div>;

    return (
        <main className="main">
            <div className="page-header breadcrumb-wrap" style={{ margin: '0 0 20px 0' }}>
                <div className="container">
                    <div className="breadcrumb">
                        <Link to="/" rel="nofollow"><i className="fi-rs-home mr-5"></i>Home</Link>
                        <span></span> Wishlist
                    </div>
                </div>
            </div>

            <div className="container mt-50 mb-50">
                <div className="row">
                    <div className="col-12 text-center text-md-left mb-40">
                        <h2 style={{ color: '#253D4E', fontWeight: '800', fontSize: '40px' }}>Your Wishlist</h2>
                        <h6 className="text-muted mt-10">There Are <span style={{ color: '#046938', fontWeight: 'bold' }}>{items.length}</span> Products In This List</h6>
                    </div>
                </div>

                <div className="row">
                    <div className="col-12">
                        {loading ? (
                            <p>Loading your wishlist...</p>
                        ) : items.length === 0 ? (
                            <div className="text-center mt-50 mb-50">
                                <h4>Your wishlist is empty</h4>
                                <Link to="/shop" className="btn mt-20" style={{ background: '#046938', color: '#fff', border: 'none' }}>Go to Shop</Link>
                            </div>
                        ) : (
                            <div className="table-responsive" style={{ background: '#F8F9FA', borderRadius: '15px', padding: '20px' }}>
                                <table className="table shopping-summery text-center mb-0">
                                    <thead>
                                        <tr className="main-heading" style={{ color: '#253D4E', fontWeight: 'bold' }}>
                                            <th scope="col" colSpan="2" className="text-start" style={{ borderBottom: '1px solid #ececec', borderTop: 'none' }}>Product</th>
                                            <th scope="col" style={{ borderBottom: '1px solid #ececec', borderTop: 'none' }}>Price</th>
                                            <th scope="col" style={{ borderBottom: '1px solid #ececec', borderTop: 'none' }}>Stock Status</th>
                                            <th scope="col" style={{ borderBottom: '1px solid #ececec', borderTop: 'none' }}>Action</th>
                                            <th scope="col" style={{ borderBottom: '1px solid #ececec', borderTop: 'none' }}>Remove</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {items.map(item => {
                                            const variants = item.product.variants || [];
                                            const firstStockedVariant = variants.find(v => v.stock > 0) || variants[0];
                                            const hasVariants = variants.length > 0;
                                            const isOutOfStock = !hasVariants || variants.every(v => v.stock <= 0);
                                            const price = firstStockedVariant ? (firstStockedVariant.salePrice || firstStockedVariant.price) : null;

                                            return (
                                            <tr key={item.id}>
                                                <td className="image product-thumbnail text-start" style={{ verticalAlign: 'middle', borderBottom: '1px solid #ececec', paddingTop: '15px' }}>
                                                    <div style={{ position: 'relative', display: 'inline-block', width: '80px' }}>
                                                        <img src={getAssetUrl(item.product.image)} alt={item.product.name} style={{ width: '80px', borderRadius: '8px', border: '1px solid #ececec', display: 'block' }} />
                                                        <ImageZoomButton
                                                            size="sm"
                                                            ariaLabel={`View full image of ${item.product.name}`}
                                                            onClick={() => openLightbox({
                                                                images: [getAssetUrl(item.product.image)],
                                                                initialIndex: 0,
                                                                title: item.product.name
                                                            })}
                                                        />
                                                    </div>
                                                </td>
                                                <td className="product-des product-name text-start" style={{ verticalAlign: 'middle', borderBottom: '1px solid #ececec' }}>
                                                    <h6 className="product-name mb-10"><Link to={`/product/${item.product.slug}`} style={{ color: '#046938', fontWeight: 'bold' }}>{item.product.name}</Link></h6>
                                                </td>
                                                <td className="price" data-title="Price" style={{ verticalAlign: 'middle', borderBottom: '1px solid #ececec' }}>
                                                    {isOutOfStock ? (
                                                        <h5 style={{ color: '#ea4335', fontSize: '18px' }}>Out of Stock</h5>
                                                    ) : price !== null ? (
                                                        <h5 style={{ color: '#7E7E7E', fontSize: '18px' }}>₹{parseFloat(price).toFixed(2)}</h5>
                                                    ) : null}
                                                </td>
                                                <td className="text-center" data-title="Stock" style={{ verticalAlign: 'middle', borderBottom: '1px solid #ececec' }}>
                                                    {isOutOfStock ? (
                                                        <span style={{ background: '#f8d7da', color: '#721c24', padding: '5px 15px', borderRadius: '5px', fontSize: '14px', fontWeight: 'bold', border: '1px solid #f5c6cb' }}>Out of Stock</span>
                                                    ) : (
                                                        <span style={{ background: '#e8f5e9', color: '#28a745', padding: '5px 15px', borderRadius: '5px', fontSize: '14px', fontWeight: 'bold', border: '1px solid #28a745' }}>In Stock</span>
                                                    )}
                                                </td>
                                                <td className="text-right" data-title="Cart" style={{ verticalAlign: 'middle', borderBottom: '1px solid #ececec' }}>
                                                    {!isOutOfStock && firstStockedVariant && (() => {
                                                        const cartItem = cartItems?.find(c => c.product?.id === item.product.id && c.variantId === firstStockedVariant.id);
                                                        if (cartItem) {
                                                            return (
                                                                <div style={{ 
                                                                    display: 'inline-flex', 
                                                                    alignItems: 'center', 
                                                                    backgroundColor: '#f0f9f4', 
                                                                    borderRadius: '6px', 
                                                                    border: '1px solid #046938',
                                                                    height: '35px',
                                                                    width: '100px',
                                                                    justifyContent: 'space-between',
                                                                    padding: '0 10px',
                                                                    margin: '0 auto',
                                                                    opacity: actionLoading ? 0.7 : 1
                                                                }}>
                                                                    <a onClick={async (e) => { 
                                                                        e.preventDefault(); 
                                                                        if (actionLoading) return;
                                                                        setActionLoading(true);
                                                                        try {
                                                                            cartItem.quantity > 1 ? await updateQuantity(cartItem.id, cartItem.quantity - 1) : await removeFromCart(cartItem.id); 
                                                                        } finally {
                                                                            setActionLoading(false);
                                                                        }
                                                                    }} href="#!" style={{ color: '#046938', fontSize: '16px', fontWeight: 'bold', textDecoration: 'none' }}>-</a>
                                                                    <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#253D4E' }}>{cartItem.quantity}</span>
                                                                    <a onClick={async (e) => { 
                                                                        e.preventDefault(); 
                                                                        if (actionLoading) return;
                                                                        setActionLoading(true);
                                                                        try {
                                                                            cartItem.quantity < firstStockedVariant.stock && await updateQuantity(cartItem.id, cartItem.quantity + 1); 
                                                                        } finally {
                                                                            setActionLoading(false);
                                                                        }
                                                                    }} href="#!" style={{ color: cartItem.quantity >= firstStockedVariant.stock ? '#ccc' : '#046938', fontSize: '16px', fontWeight: 'bold', textDecoration: 'none' }}>+</a>
                                                                </div>
                                                            );
                                                        }
                                                        return (
                                                            <button 
                                                                disabled={actionLoading}
                                                                onClick={() => handleAddToCart(item.product.id, firstStockedVariant.id)} 
                                                                className="btn btn-sm" 
                                                                style={{ background: '#046938', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: actionLoading ? 'not-allowed' : 'pointer', opacity: actionLoading ? 0.7 : 1 }}
                                                            >
                                                                <i className="fi-rs-shopping-cart mr-5"></i>Add
                                                            </button>
                                                        );
                                                    })()}
                                                </td>
                                                <td className="action" data-title="Remove" style={{ verticalAlign: 'middle', borderBottom: '1px solid #ececec' }}>
                                                    <a href="#!" onClick={() => handleRemove(item.productId)} style={{ color: '#7E7E7E' }}><i className="fi-rs-trash"></i></a>
                                                </td>
                                            </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            
            <FeatureBanners />
        </main>
    );
};

export default Wishlist;
