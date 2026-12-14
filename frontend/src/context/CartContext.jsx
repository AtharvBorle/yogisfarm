import { createContext, useContext, useState, useEffect, useRef } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { useOrderPricing } from '../hooks/useOrderPricing';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [pricingSourceItems, setPricingSourceItems] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const mutationVersionRef = useRef(0);

  const openCartDrawer = () => setIsCartDrawerOpen(true);
  const closeCartDrawer = () => setIsCartDrawerOpen(false);

  const fetchCart = async ({ silent = false, version = null } = {}) => {
    try {
      if (!silent) setLoading(true);
      const [cartRes, countRes] = await Promise.all([
        api.get('/cart'),
        api.get('/cart/count')
      ]);
      // Ignore stale responses if a newer cart mutation started in the meantime
      if (version !== null && version !== mutationVersionRef.current) {
        return;
      }
      if (cartRes.data.status) {
        const sortedItems = [...(cartRes.data.items || [])].sort((a, b) => (a.id || 0) - (b.id || 0));
        setCartItems(sortedItems);
        setPricingSourceItems(sortedItems);
      }
      if (countRes.data.status) {
        setCartCount(countRes.data.count);
      }
    } catch (error) {
      console.error('Error fetching cart:', error);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart({ silent: false });
  }, []);

  const addToCart = async (productId, variantId = null, quantity = 1) => {
    const myVersion = ++mutationVersionRef.current;
    try {
      const response = await api.post('/cart/add', { productId, variantId, quantity });
      if (response.data.status) {
        toast.success(response.data.message);
        setCartCount(response.data.count);
        await fetchCart({ silent: true, version: myVersion }); // Refresh items
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error('Failed to add to cart');
    }
  };

  const updateQuantity = async (cartId, quantity) => {
    const myVersion = ++mutationVersionRef.current;
    const previousItems = cartItems;
    // Optimistically update quantity in-place so UI order and count stay instant and stable
    if (quantity < 1) {
      setCartItems(prev => prev.filter(item => item.id !== cartId));
    } else {
      setCartItems(prev => prev.map(item => item.id === cartId ? { ...item, quantity } : item));
    }
    try {
      const response = await api.put('/cart/update', { cartId, quantity });
      if (response.data.status) {
        if (myVersion === mutationVersionRef.current) {
          await fetchCart({ silent: true, version: myVersion });
        }
      } else {
        setCartItems(previousItems);
        if (response.data.message) {
          toast.error(response.data.message);
        }
        if (myVersion === mutationVersionRef.current) {
          await fetchCart({ silent: true, version: myVersion });
        }
      }
    } catch (error) {
      setCartItems(previousItems);
      toast.error('Failed to update cart');
    }
  };

  const removeFromCart = async (cartId) => {
    const myVersion = ++mutationVersionRef.current;
    const previousItems = cartItems;
    setCartItems(prev => prev.filter(item => item.id !== cartId));
    try {
      const response = await api.delete(`/cart/remove/${cartId}`);
      if (response.data.status) {
        toast.success(response.data.message);
        await fetchCart({ silent: true, version: myVersion });
      } else {
        setCartItems(previousItems);
      }
    } catch (error) {
      setCartItems(previousItems);
      toast.error('Failed to remove item');
    }
  };

  // derived state for cart total and total quantity
  const cartTotal = cartItems.reduce((total, item) => {
    const price = item.variant
      ? parseFloat(item.variant.salePrice || item.variant.price || 0)
      : parseFloat(item.product?.salePrice || item.product?.price || 0);
    return total + (price * item.quantity);
  }, 0);

  const totalQuantity = cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const pricing = useOrderPricing(pricingSourceItems);

  return (
    <CartContext.Provider value={{
      cartItems,
      cartCount,
      totalQuantity,
      loading,
      cartTotal,
      pricing,
      isCartDrawerOpen,
      openCartDrawer,
      closeCartDrawer,
      fetchCart,
      addToCart,
      updateQuantity,
      removeFromCart
    }}>
      {children}
    </CartContext.Provider>
  );
};
