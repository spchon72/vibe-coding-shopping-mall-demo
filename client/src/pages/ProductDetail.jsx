import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import Navbar from '../components/Navbar';
import { clearAuthInfo, loadAuthInfo } from '../utils/authStorage';
import { CART_COUNT_EVENT, clearCartCount, loadCartCount, saveCartCount } from '../utils/cartStorage';
import { handleImageError, debugImageUrl, isValidImageUrl } from '../utils/imageUtils';
import './ProductDetail.css';

const COLOR_HEX_MAP = {
  Black: '#111111',
  Navy: '#001f3f',
  Beige: '#f5f5dc',
  Gray: '#6b7280',
  Grey: '#6b7280',
  White: '#ffffff',
  Red: '#ef4444',
  Blue: '#3b82f6',
  Green: '#22c55e',
  Brown: '#92400e',
  Yellow: '#facc15',
  Pink: '#ec4899',
};

const resolveColorHex = (color) => {
  if (!color) return '#d1d5db';
  return COLOR_HEX_MAP[color] || color;
};

const getContrastingText = (hexColor) => {
  const hex = hexColor.replace('#', '');
  if (hex.length !== 6) {
    return '#111';
  }
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  // Relative luminance
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.6 ? '#111' : '#fff';
};

const COLOR_OPTIONS = ['Black', 'Navy', 'Beige', 'Gray'];
const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const ProductDetail = () => {
  const { sku } = useParams();
  const navigate = useNavigate();
  const [authInfo, setAuthInfo] = useState(loadAuthInfo());
  const [cartCount, setCartCount] = useState(() => loadCartCount());
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);
  const [selectedSize, setSelectedSize] = useState(SIZE_OPTIONS[2]);
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartError, setCartError] = useState('');

  useEffect(() => {
    const updateAuthInfo = () => {
      setAuthInfo(loadAuthInfo());
    };

    updateAuthInfo();
    window.addEventListener('storage', updateAuthInfo);

    return () => {
      window.removeEventListener('storage', updateAuthInfo);
    };
  }, []);

  useEffect(() => {
    const handleCartCountChange = (event) => {
      setCartCount(
        Number.isFinite(event.detail) && event.detail > 0 ? Math.floor(event.detail) : 0
      );
    };

    window.addEventListener(CART_COUNT_EVENT, handleCartCountChange);
    return () => {
      window.removeEventListener(CART_COUNT_EVENT, handleCartCountChange);
    };
  }, []);

  const isLoggedIn = Boolean(authInfo.token);
  const userId = useMemo(
    () => authInfo.user?._id || authInfo.user?.id || authInfo.user?.userId || null,
    [authInfo.user]
  );
  const isAdmin =
    isLoggedIn &&
    Boolean(
      authInfo.user?.isAdmin ||
        authInfo.user?.role?.toLowerCase?.() === 'admin' ||
        authInfo.user?.roles?.some?.((role) => role?.toLowerCase?.() === 'admin') ||
        authInfo.user?.email?.toLowerCase?.().includes('admin') ||
        authInfo.user?.name?.toLowerCase?.() === 'admin'
    );
  const displayName = authInfo.user?.name || authInfo.user?.email || '사용자';

  const fetchCartCount = useCallback(async () => {
    if (!isLoggedIn || !userId) {
      setCartCount(0);
      saveCartCount(0);
      return;
    }

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      const response = await api.get(`/carts/user/${encodeURIComponent(userId)}`, {
        headers,
      });

      const totalQuantity =
        response.data?.totalQuantity ??
        (Array.isArray(response.data?.items)
          ? response.data.items.reduce((sum, item) => sum + (item.quantity || 0), 0)
          : 0);

      const normalized = totalQuantity || 0;
      setCartCount(normalized);
      saveCartCount(normalized);
    } catch (err) {
      if (err.response?.status === 404) {
        setCartCount(0);
        saveCartCount(0);
      } else {
        console.error('Failed to load cart data:', err);
      }
    }
  }, [authInfo.token, isLoggedIn, userId]);

  useEffect(() => {
    fetchCartCount();
  }, [fetchCartCount]);

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/products/${encodeURIComponent(sku)}`);
        setProduct(response.data);
        setSelectedColor(COLOR_OPTIONS[0]);
        setSelectedSize(SIZE_OPTIONS[2]);
      } catch (err) {
        console.error('Failed to fetch product detail:', err);
        setError('상품 정보를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [sku]);

  const handleLogout = () => {
    clearAuthInfo();
    clearCartCount();
    setAuthInfo({ token: null, user: null });
    setCartCount(0);
    alert('로그아웃되었습니다.');
    navigate('/');
  };

  const resolveProductId = (value) => {
    if (!value) return undefined;
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
      return value._id || value.id || value.product || undefined;
    }
    return String(value);
  };

  const normalizeCartItems = (items = []) =>
    items
      .map((item) => {
        const productId = resolveProductId(item.product);
        if (!productId) {
          return null;
        }
        const normalizedProductId = productId.toString();
        return {
          product: normalizedProductId,
          quantity: Number.isFinite(item.quantity) ? item.quantity : 1,
          price: Number(item.price) || 0,
          color: item.color || '',
          size: item.size || '',
          nameSnapshot: item.nameSnapshot || '',
          imageSnapshot: item.imageSnapshot || '',
        };
      })
      .filter(Boolean);

  const handleAddToCart = async () => {
    if (!product?.id) {
      setCartError('상품 정보가 올바르지 않아 장바구니에 담을 수 없습니다.');
      return;
    }

    if (!isLoggedIn || !userId) {
      const confirmed = window.confirm('장바구니 기능은 로그인 후 이용 가능합니다. 로그인 페이지로 이동할까요?');
      if (confirmed) {
        navigate('/login');
      }
      return;
    }

    setAddingToCart(true);
    setCartError('');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      let activeCart = null;
      try {
        const response = await api.get(`/carts/user/${encodeURIComponent(userId)}`, {
          headers,
        });
        activeCart = response.data;
      } catch (err) {
        if (err.response?.status !== 404) {
          throw err;
        }
      }

      const newItem = {
        product: product.id,
        quantity,
        price: Number(product.price) || 0,
        color: selectedColor,
        size: selectedSize,
        nameSnapshot: product.name,
        imageSnapshot: product.image,
      };

      let updatedCart;
      if (activeCart?.id) {
        const cartId = activeCart.id;
        const items = normalizeCartItems(activeCart.items);
        const existingIndex = items.findIndex(
          (item) => item.product === product.id && item.color === selectedColor && item.size === selectedSize
        );

        if (existingIndex >= 0) {
          items[existingIndex].quantity += quantity;
          items[existingIndex].price = newItem.price;
          items[existingIndex].nameSnapshot = newItem.nameSnapshot;
          items[existingIndex].imageSnapshot = newItem.imageSnapshot;
          items[existingIndex].color = newItem.color;
          items[existingIndex].size = newItem.size;
        } else {
          items.push(newItem);
        }

        const response = await api.put(
          `/carts/${encodeURIComponent(cartId)}`,
          {
            items,
          },
          {
            headers,
          }
        );
        updatedCart = response.data;
      } else {
        const response = await api.post(
          '/carts',
          {
            user: userId,
            items: [newItem],
          },
          {
            headers,
          }
        );
        updatedCart = response.data;
      }

      const totalQuantity =
        updatedCart?.totalQuantity ??
        (Array.isArray(updatedCart?.items)
          ? updatedCart.items.reduce((sum, item) => sum + (item.quantity || 0), 0)
          : 0);

      const normalized = totalQuantity || quantity;
      setCartCount(normalized);
      saveCartCount(normalized);
      setQuantity(1);
      alert('상품이 장바구니에 추가되었습니다.');
    } catch (err) {
      console.error('Failed to add to cart:', err);
      const message =
        err.response?.data?.message || '장바구니에 상품을 추가하지 못했습니다. 잠시 후 다시 시도해주세요.';
      setCartError(message);
    } finally {
      setAddingToCart(false);
    }
  };

  const displayPrice = useMemo(() => {
    if (!product) {
      return null;
    }

    if (typeof product.price === 'number') {
      return product.price.toLocaleString(undefined, { style: 'currency', currency: 'KRW' });
    }

    return product.price;
  }, [product]);

  if (loading) {
    return (
      <div className="product-detail-page">
        <p className="product-detail-status">상품 정보를 불러오는 중입니다...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="product-detail-page">
        <p className="product-detail-status product-detail-status-error">{error}</p>
        <button type="button" className="product-detail-back" onClick={() => navigate(-1)}>
          ← Back to shopping
        </button>
      </div>
    );
  }

  if (!product) {
    return null;
  }

  return (
    <div className="product-detail-page">
      <Navbar
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        displayName={displayName}
        onLogout={handleLogout}
        cartCount={cartCount}
      />

      <div className="product-detail-header">
        <Link to="/" className="product-detail-back">
          ← Back to shopping
        </Link>
      </div>

      <div className="product-detail-content">
        <div className="product-detail-media">
          {isValidImageUrl(product.image) ? (
            <img
              src={product.image}
              alt={product.name}
              onError={(e) => {
                handleImageError(e);
                if (process.env.NODE_ENV === 'development') {
                  debugImageUrl(product.image);
                }
              }}
              onLoad={() => {
                // 이미지 로딩 성공 (프로덕션에서는 로그 없음)
              }}
            />
          ) : (
            <div className="product-detail-image-placeholder">
              <span>📦</span>
              <p>이미지를 불러올 수 없습니다</p>
            </div>
          )}
        </div>

        <div className="product-detail-info">
          <h1>{product.name}</h1>
          <div className="product-detail-price">
            <span>{displayPrice}</span>
            <span className="product-detail-rating">★ 4.5 (128 reviews)</span>
          </div>
          <p className="product-detail-description">
            {product.description ||
              'Premium quality product perfect for elevating your everyday style.'}
          </p>

          <div className="product-detail-section">
            <h3>Color</h3>
            <div className="product-detail-options">
              {COLOR_OPTIONS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={
                    selectedColor === color
                      ? 'product-detail-option product-detail-option-active'
                      : 'product-detail-option'
                  }
                  style={{
                    backgroundColor: resolveColorHex(color),
                    color: getContrastingText(resolveColorHex(color)),
                    boxShadow:
                      selectedColor === color
                        ? '0 0 0 2px rgba(17,17,17,0.25)'
                        : '0 0 0 1px rgba(17,17,17,0.1)',
                    borderColor: selectedColor === color ? '#111' : 'transparent',
                  }}
                  onClick={() => setSelectedColor(color)}
                  title={color}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          <div className="product-detail-section">
            <h3>Size</h3>
            <div className="product-detail-options">
              {SIZE_OPTIONS.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={
                    selectedSize === size
                      ? 'product-detail-option product-detail-option-active'
                      : 'product-detail-option'
                  }
                  onClick={() => setSelectedSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="product-detail-quantity">
            <h3>Quantity</h3>
            <div className="product-detail-quantity-controls">
              <button
                type="button"
                onClick={() => setQuantity((prev) => Math.max(prev - 1, 1))}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((prev) => prev + 1)}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          <div className="product-detail-actions">
            <button
              type="button"
              className="product-detail-add"
              onClick={handleAddToCart}
              disabled={addingToCart}
            >
              {addingToCart ? 'Adding...' : 'Add to Cart'}
            </button>
            <button type="button" className="product-detail-action-icon" aria-label="Add to wishlist">
              ♡
            </button>
            <button type="button" className="product-detail-action-icon" aria-label="Share product">
              ⤴
            </button>
          </div>
          {cartError && <p className="product-detail-cart-error">{cartError}</p>}

          <div className="product-detail-meta">
            <div>
              <span className="meta-label">SKU</span>
              <span>{product.sku}</span>
            </div>
            <div>
              <span className="meta-label">Category</span>
              <span>{product.category}</span>
            </div>
            <div>
              <span className="meta-label">Availability</span>
              <span className="meta-availability">In Stock</span>
            </div>
          </div>
        </div>
      </div>

  {/* Placeholder reviews */}
      <section className="product-detail-reviews">
        <h2>Customer Reviews</h2>
        {[1, 2, 3].map((item) => (
          <article key={item} className="product-detail-review">
            <div>
              <h4>John Doe</h4>
              <span className="product-detail-review-rating">★★★★★</span>
            </div>
            <p>Excellent product quality and great fit! Highly recommended.</p>
            <span className="product-detail-review-time">2 days ago</span>
          </article>
        ))}
      </section>
    </div>
  );
};

export default ProductDetail;


