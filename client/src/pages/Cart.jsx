import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';
import { clearAuthInfo, loadAuthInfo } from '../utils/authStorage';
import { CART_COUNT_EVENT, clearCartCount, loadCartCount, saveCartCount } from '../utils/cartStorage';
import './Cart.css';

const COLOR_HEX_MAP = {
  black: '#111111',
  navy: '#001f3f',
  beige: '#f5f5dc',
  gray: '#6b7280',
  grey: '#6b7280',
  white: '#ffffff',
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  brown: '#92400e',
  yellow: '#facc15',
  pink: '#ec4899',
};

const resolveColorHex = (color) => {
  if (!color) return '#d1d5db';
  const normalized = color.trim().toLowerCase();
  return COLOR_HEX_MAP[normalized] || color;
};

const formatCurrency = (value, currency = 'KRW') => {
  if (!Number.isFinite(value)) {
    return '₩0';
  }

  try {
    return value.toLocaleString(undefined, {
      style: 'currency',
      currency,
    });
  } catch (error) {
    return `₩${value.toLocaleString()}`;
  }
};

const resolveProductInfo = (item) => {
  const product = item?.product;
  const productId =
    (typeof product === 'object' && (product._id || product.id)) || (typeof product === 'string' ? product : null);

  return {
    id: productId ? String(productId) : undefined,
    name: item?.nameSnapshot || (typeof product === 'object' ? product?.name : '') || '상품명 미확인',
    image: item?.imageSnapshot || (typeof product === 'object' ? product?.image : '') || '',
    sku: typeof product === 'object' ? product?.sku : undefined,
    price:
      Number.isFinite(item?.price) && item.price > 0
        ? item.price
        : Number.isFinite(product?.price)
        ? product.price
        : 0,
    color: item?.color || '',
    size: item?.size || '',
  };
};

const Cart = () => {
  const navigate = useNavigate();
  const [authInfo, setAuthInfo] = useState(loadAuthInfo());
  const [cartCount, setCartCount] = useState(() => loadCartCount());
  const [cartData, setCartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingKey, setRemovingKey] = useState(null);
  const [updatingKey, setUpdatingKey] = useState(null);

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

  const fetchCart = useCallback(async () => {
    if (!isLoggedIn || !userId) {
      setCartData(null);
      setCartCount(0);
      saveCartCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      const response = await api.get(`/carts/user/${encodeURIComponent(userId)}`, {
        headers,
      });

      const cart = response.data;
      setCartData(cart);

      const totalQuantity =
        cart?.totalQuantity ??
        (Array.isArray(cart?.items) ? cart.items.reduce((sum, item) => sum + (item.quantity || 0), 0) : 0);

      const normalized = totalQuantity || 0;
      setCartCount(normalized);
      saveCartCount(normalized);
    } catch (err) {
      if (err.response?.status === 404) {
        // 404는 정상적인 경우 (장바구니가 없음)
        setCartData(null);
        // 무한 루프 방지: 현재 카운트가 0이 아니면 업데이트
        if (cartCount !== 0) {
          setCartCount(0);
          saveCartCount(0);
        }
      } else {
        console.error('Failed to load cart information:', err);
        setError(err.response?.data?.message || '장바구니를 불러오지 못했습니다.');
      }
    } finally {
      setLoading(false);
    }
  }, [authInfo.token, isLoggedIn, userId]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  useEffect(() => {
    let isMounted = true;
    let lastFetchTime = 0;
    const MIN_FETCH_INTERVAL = 1000; // 최소 1초 간격으로만 요청

    const handleCartCountChange = (event) => {
      if (!isMounted) return;

      const nextCount = Number.isFinite(event.detail) && event.detail > 0 ? Math.floor(event.detail) : 0;
      setCartCount(nextCount);

      // 무한 루프 방지: 최소 간격 내에는 다시 요청하지 않음
      const now = Date.now();
      if (now - lastFetchTime < MIN_FETCH_INTERVAL) {
        return;
      }

      // When cart count changes externally, refresh cart detail
      lastFetchTime = now;
      fetchCart();
    };

    window.addEventListener(CART_COUNT_EVENT, handleCartCountChange);
    return () => {
      isMounted = false;
      window.removeEventListener(CART_COUNT_EVENT, handleCartCountChange);
    };
  }, [fetchCart]);

  const handleLogout = () => {
    clearAuthInfo();
    clearCartCount();
    setAuthInfo({ token: null, user: null });
    setCartData(null);
    setCartCount(0);
    alert('로그아웃되었습니다.');
    navigate('/');
  };

  const subtotal = useMemo(() => {
    if (!cartData?.items?.length) {
      return 0;
    }

    return cartData.items.reduce((sum, item) => {
      const { price } = resolveProductInfo(item);
      return sum + price * (item.quantity || 0);
    }, 0);
  }, [cartData]);

  const handleUpdateQuantity = async (item, itemKey, nextQuantity) => {
    if (!cartData?.id || nextQuantity < 1) {
      return;
    }

    const productInfo = resolveProductInfo(item);
    const productId =
      productInfo.id ||
      (typeof item.product === 'object' ? item.product?._id || item.product?.id : item.product);

    if (!productId) {
      alert('이 상품은 수정할 수 없습니다. 새로고침 후 다시 시도해주세요.');
      return;
    }

    setUpdatingKey(itemKey);
    setError('');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      const payload = {
        productId,
        quantity: nextQuantity,
        color: item.color || '',
        size: item.size || '',
      };

      const response = await api.patch(`/carts/${encodeURIComponent(cartData.id)}/items`, payload, {
        headers,
      });

      const updatedCart = response.data;
      const updatedCount =
        updatedCart?.totalQuantity ??
        (Array.isArray(updatedCart?.items)
          ? updatedCart.items.reduce((sum, current) => sum + (current.quantity || 0), 0)
          : 0);

      setCartData(updatedCart);
      setCartCount(updatedCount || 0);
      saveCartCount(updatedCount || 0);
    } catch (err) {
      if (err.response?.status === 404) {
        setCartData(null);
        setCartCount(0);
        saveCartCount(0);
      } else {
        console.error('Failed to update cart item:', err);
        setError(err.response?.data?.message || '수량을 변경하지 못했습니다.');
      }
    } finally {
      setUpdatingKey(null);
    }
  };

  const handleRemoveItem = async (item, itemKey) => {
    if (!cartData?.id) {
      return;
    }

    const productId =
      resolveProductInfo(item).id ||
      (typeof item.product === 'object' ? item.product?._id || item.product?.id : item.product);

    if (!productId) {
      alert('이 상품은 제거할 수 없습니다. 새로고침 후 다시 시도해주세요.');
      return;
    }

    setRemovingKey(itemKey);
    setError('');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      const payload = {
        productId,
        color: item.color || '',
        size: item.size || '',
      };

      const response = await api.delete(`/carts/${encodeURIComponent(cartData.id)}/items`, {
        headers,
        data: payload,
      });

      const updatedCart = response.data;
      const updatedCount =
        updatedCart?.totalQuantity ??
        (Array.isArray(updatedCart?.items)
          ? updatedCart.items.reduce((sum, current) => sum + (current.quantity || 0), 0)
          : 0);

      setCartData(updatedCart);
      setCartCount(updatedCount || 0);
      saveCartCount(updatedCount || 0);
    } catch (err) {
      if (err.response?.status === 404) {
        setCartData(null);
        setCartCount(0);
        saveCartCount(0);
      } else {
        console.error('Failed to remove cart item:', err);
        setError(err.response?.data?.message || '상품을 제거하지 못했습니다.');
      }
    } finally {
      setRemovingKey(null);
    }
  };
  const totalQuantity = cartData?.totalQuantity ?? cartCount ?? 0;
  const totalPrice =
    Number.isFinite(cartData?.totalPrice) && cartData.totalPrice > 0 ? cartData.totalPrice : subtotal;

  if (!isLoggedIn) {
    return (
      <div className="cart-page">
        <Navbar
          isLoggedIn={false}
          isAdmin={false}
          displayName={displayName}
          onLogout={handleLogout}
          cartCount={cartCount}
        />
        <main className="cart-main">
          <section className="cart-empty">
            <div className="cart-empty-icon" aria-hidden="true">
              📦
            </div>
            <h1>로그인이 필요합니다</h1>
            <p>장바구니를 확인하려면 먼저 로그인해주세요.</p>
            <div className="cart-empty-actions">
              <Link to="/login" className="cart-button cart-button-primary">
                로그인하러 가기
              </Link>
              <Link to="/" className="cart-button">
                쇼핑 계속하기
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <Navbar
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        displayName={displayName}
        onLogout={handleLogout}
        cartCount={cartCount}
      />

      <main className="cart-main">
        <header className="cart-header">
          <Link to="/" className="cart-back">
            ← Continue Shopping
          </Link>
          <h1>Shopping Cart</h1>
          <p>{totalQuantity > 0 ? `현재 ${totalQuantity}개의 상품이 담겨 있습니다.` : '장바구니가 비어 있습니다.'}</p>
        </header>

        {loading ? (
          <section className="cart-status">
            <p>장바구니를 불러오는 중입니다...</p>
          </section>
        ) : error ? (
          <section className="cart-status cart-status-error">
            <p>{error}</p>
            <button type="button" className="cart-button" onClick={fetchCart}>
              다시 시도
            </button>
          </section>
        ) : !cartData?.items?.length ? (
          <section className="cart-empty">
            <div className="cart-empty-icon" aria-hidden="true">
              📦
            </div>
            <h2>Your cart is empty</h2>
            <p>Add some items to get started</p>
            <button type="button" className="cart-button cart-button-primary" onClick={() => navigate('/')}>
              Continue Shopping
            </button>
          </section>
        ) : (
          <div className="cart-content">
            <section className="cart-items">
              {cartData.items.map((item, index) => {
                const productInfo = resolveProductInfo(item);
                const itemKey = `${productInfo.id || productInfo.name || index}-${productInfo.color || ''}-${
                  productInfo.size || ''
                }-${index}`;
                const quantity = item.quantity || 0;
                const color = productInfo.color;
                const size = productInfo.size;
                const lineTotal = productInfo.price * quantity;
                const detailPath =
                  productInfo.sku || productInfo.id
                    ? `/product/${encodeURIComponent(productInfo.sku || productInfo.id)}`
                    : null;

                return (
                  <article key={itemKey} className="cart-item">
                    <div className="cart-item-media">
                      {detailPath ? (
                        <Link to={detailPath} aria-label={`${productInfo.name} 상세보기`}>
                          {productInfo.image ? (
                            <img src={productInfo.image} alt={productInfo.name} loading="lazy" />
                          ) : (
                            <div className="cart-item-placeholder" aria-hidden="true">
                              🛍
                            </div>
                          )}
                        </Link>
                      ) : productInfo.image ? (
                        <img src={productInfo.image} alt={productInfo.name} loading="lazy" />
                      ) : (
                        <div className="cart-item-placeholder" aria-hidden="true">
                          🛍
                        </div>
                      )}
                    </div>
                    <div className="cart-item-info">
                      {detailPath ? (
                        <Link to={detailPath} className="cart-item-name-link">
                          <h3>{productInfo.name}</h3>
                        </Link>
                      ) : (
                        <h3>{productInfo.name}</h3>
                      )}
                      <div className="cart-item-meta">
                        <span className="cart-item-price">{formatCurrency(productInfo.price)}</span>
                        <div className="cart-item-quantity">
                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(item, itemKey, quantity - 1)}
                            disabled={quantity <= 1 || updatingKey === itemKey}
                            aria-label="수량 감소"
                          >
                            −
                          </button>
                          <span>{quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(item, itemKey, quantity + 1)}
                            disabled={updatingKey === itemKey}
                            aria-label="수량 증가"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="cart-item-variants">
                        {color && (
                          <span className="cart-item-variant cart-item-variant-color">
                            <span
                              className="cart-color-dot"
                              style={{ backgroundColor: resolveColorHex(color) }}
                              aria-hidden="true"
                            />
                            <span className="cart-color-label">{color}</span>
                          </span>
                        )}
                        {size && <span className="cart-item-variant">사이즈: {size}</span>}
                      </div>
                      <div className="cart-item-total">라인 합계: {formatCurrency(lineTotal)}</div>
                      <button
                        type="button"
                        className="cart-item-remove"
                        onClick={() => handleRemoveItem(item, itemKey)}
                        disabled={removingKey === itemKey}
                      >
                        {removingKey === itemKey ? 'Removing...' : 'Remove'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="cart-summary">
              <h2>Order Summary</h2>
              <dl>
                <div className="cart-summary-row">
                  <dt>Subtotal</dt>
                  <dd>{formatCurrency(subtotal)}</dd>
                </div>
                <div className="cart-summary-row">
                  <dt>Items</dt>
                  <dd>{totalQuantity}</dd>
                </div>
              </dl>
              <div className="cart-summary-total">
                <span>Total</span>
                <strong>{formatCurrency(totalPrice)}</strong>
              </div>
              <button
                type="button"
                className="cart-button cart-button-primary"
                onClick={() => navigate('/checkout')}
                disabled={!cartData?.items?.length}
              >
                Checkout
              </button>
              <button type="button" className="cart-button cart-button-secondary" onClick={() => navigate('/')}>
                쇼핑 계속하기
              </button>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
};

export default Cart;


