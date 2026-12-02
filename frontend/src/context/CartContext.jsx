import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { useOrderPricing } from '../hooks/useOrderPricing';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  const openCartDrawer = () => setIsCartDrawerOpen(true);
  const closeCartDrawer = () => setIsCartDrawerOpen(false);

  const fetchCart = async () => {
    try {
      setLoading(true);
      const [cartRes, countRes] = await Promise.all([
        api.get('/cart'),
        api.get('/cart/count')
      ]);
      if (cartRes.data.status) {
        const sortedItems = [...(cartRes.data.items || [])].sort((a, b) => (a.id || 0) - (b.id || 0));
        setCartItems(sortedItems);
      }
      if (countRes.data.status) {
        setCartCount(countRes.data.count);
      }
    } catch (error) {
      console.error('Error fetching cart:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const addToCart = async (productId, variantId = null, quantity = 1) => {
    try {
      const response = await api.post('/cart/add', { productId, variantId, quantity });
      if (response.data.status) {
        toast.success(response.data.message);
        setCartCount(response.data.count);
        await fetchCart(); // Refresh items
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error('Failed to add to cart');
    }
  };

  const updateQuantity = async (cartId, quantity) => {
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
        await fetchCart();
      } else {
        setCartItems(previousItems);
        if (response.data.message) {
          toast.error(response.data.message);
        }
      }
    } catch (error) {
      setCartItems(previousItems);
      toast.error('Failed to update cart');
    }
  };

  const removeFromCart = async (cartId) => {
    try {
      const response = await api.delete(`/cart/remove/${cartId}`);
      if (response.data.status) {
        toast.success(response.data.message);
        await fetchCart();
      }
    } catch (error) {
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
  const pricing = useOrderPricing(cartItems);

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
