import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';
import { clearAuthInfo, loadAuthInfo } from '../utils/authStorage';
import { CART_COUNT_EVENT, clearCartCount, loadCartCount, saveCartCount } from '../utils/cartStorage';
import './Checkout.css';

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

const resolveColorHex = (value) => {
  if (!value) return '#d1d5db';
  const normalized = value.trim().toLowerCase();
  return COLOR_HEX_MAP[normalized] || value;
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

const Checkout = () => {
  const navigate = useNavigate();
  const [authInfo, setAuthInfo] = useState(loadAuthInfo());
  const [cartCount, setCartCount] = useState(() => loadCartCount());
  const [cartData, setCartData] = useState(null);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState('');

  const [shipping, setShipping] = useState({
    recipient: '',
    phone: '',
    address1: '',
    address2: '',
    postalCode: '',
    city: '',
    state: '',
    memo: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const updateAuthInfo = () => setAuthInfo(loadAuthInfo());
    updateAuthInfo();
    window.addEventListener('storage', updateAuthInfo);
    return () => {
      window.removeEventListener('storage', updateAuthInfo);
    };
  }, []);

  useEffect(() => {
    const handleCartCountChange = (event) => {
      const nextCount = Number.isFinite(event.detail) && event.detail > 0 ? Math.floor(event.detail) : 0;
      setCartCount(nextCount);
      if (nextCount === 0) {
        setCartData(null);
      }
    };
    window.addEventListener(CART_COUNT_EVENT, handleCartCountChange);
    return () => {
      window.removeEventListener(CART_COUNT_EVENT, handleCartCountChange);
    };
  }, []);

  useEffect(() => {
    if (authInfo.user?.name) {
      setShipping((prev) =>
        prev.recipient
          ? prev
          : {
              ...prev,
              recipient: authInfo.user.name,
            }
      );
    }
  }, [authInfo.user]);

  // 포트원(아임포트) 결제 모듈 초기화
  useEffect(() => {
    let retryTimer = null;
    let retryCount = 0;
    const maxRetries = 50; // 최대 5초 대기 (100ms * 50)

    const initPortOne = () => {
      if (typeof window !== 'undefined' && window.IMP) {
        window.IMP.init('imp18007182');
        // 포트원 결제 모듈 초기화 완료
      } else if (retryCount < maxRetries) {
        retryCount++;
        retryTimer = setTimeout(() => {
          initPortOne();
        }, 100);
      } else {
        console.warn('포트원 스크립트를 로드할 수 없습니다.');
      }
    };

    initPortOne();

    return () => {
      if (retryTimer) {
        clearTimeout(retryTimer);
      }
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
      setCartLoading(false);
      return;
    }

    setCartLoading(true);
    setCartError('');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      const response = await api.get(`/carts/user/${encodeURIComponent(userId)}`, { headers });
      const cart = response.data;
      setCartData(cart);

      const totalQuantity =
        cart?.totalQuantity ??
        (Array.isArray(cart?.items) && cart.items.length > 0
          ? cart.items.reduce((sum, item) => sum + (item.quantity || 0), 0)
          : 0);

      const normalized = totalQuantity || 0;
      setCartCount(normalized);
      saveCartCount(normalized);
    } catch (error) {
      if (error.response?.status === 404) {
        // 404는 정상적인 경우 (장바구니가 없음)
        setCartData(null);
        // 무한 루프 방지: 현재 카운트가 0이 아니면 업데이트
        if (cartCount !== 0) {
          setCartCount(0);
          saveCartCount(0);
        }
        setCartError(''); // 404는 에러가 아님
      } else {
        console.error('Failed to load cart for checkout:', error);
        setCartError(error.response?.data?.message || '장바구니 정보를 불러오지 못했습니다.');
        // 에러 발생 시에도 cartData를 null로 설정하여 안전하게 처리
        setCartData(null);
      }
    } finally {
      setCartLoading(false);
    }
  }, [authInfo.token, isLoggedIn, userId]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const cartItems = useMemo(() => {
    try {
      if (!cartData) {
        return [];
      }
      if (!cartData.items) {
        return [];
      }
      if (!Array.isArray(cartData.items)) {
        // cartData.items가 배열이 아님 (프로덕션에서는 로그 없음)
        return [];
      }
      return cartData.items;
    } catch (error) {
      console.error('Error processing cartItems:', error, { cartData });
      return [];
    }
  }, [cartData]);
  const currency = 'KRW';

  const subtotal = useMemo(
    () => {
      try {
        if (!cartItems) {
          return 0;
        }
        if (!Array.isArray(cartItems)) {
          // cartItems가 배열이 아님 (프로덕션에서는 로그 없음)
          return 0;
        }
        if (cartItems.length === 0) {
          return 0;
        }
        return cartItems.reduce((acc, item) => {
          if (!item) {
            return acc;
          }
          const unit = Number.isFinite(item.price) ? item.price : 0;
          const qty = Number.isFinite(item.quantity) ? item.quantity : 0;
          return acc + unit * qty;
        }, 0);
      } catch (error) {
        console.error('Error calculating subtotal:', error, { cartItems });
        return 0;
      }
    },
    [cartItems]
  );

  const shippingFee = subtotal > 0 ? 0 : 0;
  const discount = 0;
  const tax = 0;
  const total = subtotal - discount + shippingFee + tax;

  const handleShippingChange = (event) => {
    const { name, value } = event.target;
    setShipping((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleLogout = () => {
    clearAuthInfo();
    clearCartCount();
    setAuthInfo({ token: null, user: null });
    setCartData(null);
    setCartCount(0);
    alert('로그아웃되었습니다.');
    navigate('/');
  };

  const validateForm = () => {
    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      setOrderError('장바구니에 담긴 상품이 없습니다.');
      return false;
    }

    if (!shipping.recipient.trim()) {
      setOrderError('수령인을 입력해주세요.');
      return false;
    }
    if (!shipping.address1.trim()) {
      setOrderError('주소를 입력해주세요.');
      return false;
    }
    if (!shipping.phone.trim()) {
      setOrderError('연락처를 입력해주세요.');
      return false;
    }
    if (!agreeTerms) {
      setOrderError('주문 약관에 동의해주세요.');
      return false;
    }

    setOrderError('');
    return true;
  };

  const createOrder = async (paymentResult, orderData) => {
    const headers = authInfo.token
      ? {
          Authorization: `Bearer ${authInfo.token}`,
        }
      : undefined;

    if (!orderData || !orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
      throw new Error('주문할 상품 정보가 없습니다.');
    }

    const orderPayload = {
      user: userId,
      cart: orderData.cartId,
      items: orderData.items.map((item) => {
        const productRef =
          typeof item.product === 'object' ? item.product?._id || item.product?.id : item.product;
        const unitPrice = Number.isFinite(item.price) ? item.price : 0;
        const quantity = Number.isFinite(item.quantity) ? item.quantity : 0;
        return {
          product: productRef,
          sku: item.product?.sku,
          name: item.nameSnapshot || item.product?.name || '상품',
          image: item.imageSnapshot || item.product?.image || '',
          color: item.color || '',
          size: item.size || '',
          unitPrice,
          quantity,
          lineTotal: unitPrice * quantity,
          currency: orderData.currency,
        };
      }),
      pricing: {
        subtotal: orderData.subtotal,
        discount: orderData.discount,
        shipping: orderData.shippingFee,
        tax: orderData.tax,
        total: orderData.total,
        currency: orderData.currency,
      },
      shipping: {
        recipient: shipping.recipient.trim(),
        phone: shipping.phone.trim(),
        address1: shipping.address1.trim(),
        address2: shipping.address2.trim(),
        postalCode: shipping.postalCode.trim(),
        city: shipping.city.trim(),
        state: shipping.state.trim(),
        country: 'KR',
        memo: shipping.memo.trim(),
      },
      payment: {
        method: paymentMethod,
        status: paymentResult.success ? 'paid' : 'failed',
        imp_uid: paymentResult.imp_uid || '',
        merchant_uid: paymentResult.merchant_uid || '',
        transactionId: paymentResult.imp_uid || paymentResult.merchant_uid || '',
        paidAt: paymentResult.success ? new Date() : null,
      },
      status: paymentResult.success ? 'paid' : 'pending',
      notes: shipping.memo?.trim(),
    };

    const response = await api.post('/orders', orderPayload, { headers });
    return response.data;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    if (typeof window === 'undefined' || !window.IMP) {
      setOrderError('결제 모듈을 불러올 수 없습니다. 페이지를 새로고침해주세요.');
      return;
    }

    setSubmitting(true);
    setOrderError('');

    // 결제 전 현재 장바구니 데이터를 저장 (클로저 문제 방지)
    const currentCartItems = Array.isArray(cartItems) ? cartItems : [];
    const currentCartId = cartData?.id;
    const currentSubtotal = subtotal;
    const currentShippingFee = shippingFee;
    const currentDiscount = discount;
    const currentTax = tax;
    const currentTotal = total;

    if (!currentCartItems.length) {
      setOrderError('장바구니에 담긴 상품이 없습니다.');
      setSubmitting(false);
      return;
    }

    // 주문 고유번호 생성 (merchant_uid)
    const merchantUid = `ORDER_${Date.now()}_${userId}`;
    const productName =
      currentCartItems.length === 1
        ? currentCartItems[0].nameSnapshot || currentCartItems[0].product?.name || '상품'
        : `${currentCartItems[0].nameSnapshot || currentCartItems[0].product?.name || '상품'} 외 ${currentCartItems.length - 1}개`;

    // 주문 데이터 준비
    const orderData = {
      cartId: currentCartId,
      items: currentCartItems,
      subtotal: currentSubtotal,
      discount: currentDiscount,
      shippingFee: currentShippingFee,
      tax: currentTax,
      total: currentTotal,
      currency,
    };

    // 포트원 결제 요청
    window.IMP.request_pay(
      {
        pg: paymentMethod === 'card' ? 'html5_inicis' : paymentMethod === 'bank_transfer' ? 'kcp_bank' : 'html5_inicis',
        pay_method: paymentMethod === 'card' ? 'card' : paymentMethod === 'bank_transfer' ? 'trans' : 'card',
        merchant_uid: merchantUid,
        name: productName,
        amount: currentTotal,
        buyer_name: shipping.recipient.trim(),
        buyer_tel: shipping.phone.trim(),
        buyer_email: authInfo.user?.email || '',
        buyer_addr: `${shipping.address1.trim()} ${shipping.address2.trim()}`.trim(),
        buyer_postcode: shipping.postalCode.trim() || '',
        m_redirect_url: `${window.location.origin}/checkout/complete`,
      },
      async (response) => {
        try {
          if (response.success) {
            // 결제 성공 시 주문 생성
            const createdOrder = await createOrder(
              {
                success: true,
                imp_uid: response.imp_uid,
                merchant_uid: response.merchant_uid,
                paid_amount: response.paid_amount,
              },
              orderData
            );

            clearCartCount();
            saveCartCount(0);
            setCartData(null);
            // 주문 완료 페이지로 이동
            navigate(`/checkout/complete`, { replace: true, state: { orderId: createdOrder?.id } });
          } else {
            // 결제 실패 - 주문 실패 페이지로 이동
            const errorMessage = response.error_msg || '결제가 취소되었습니다.';
            navigate(`/checkout/complete`, {
              replace: true,
              state: {
                failed: true,
                error: errorMessage,
                paymentResult: response,
              },
            });
            setSubmitting(false);
          }
        } catch (error) {
          console.error('Failed to create order after payment:', error);
          console.error('Error details:', {
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            message: error.message,
          });
          
          // 서버 에러 응답에서 상세 메시지 추출
          let message = '주문 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.';
          if (error.response?.data) {
            if (error.response.data.message) {
              message = error.response.data.message;
            } else if (typeof error.response.data === 'string') {
              message = error.response.data;
            } else if (error.response.data.error?.message) {
              message = error.response.data.error.message;
            } else if (error.response.data.reason) {
              message = error.response.data.reason;
            }
          } else if (error.message) {
            message = error.message;
          }
          
          // 주문 실패 페이지로 이동
          navigate(`/checkout/complete`, {
            replace: true,
            state: {
              failed: true,
              error: message,
              errorDetails: {
                status: error.response?.status,
                statusText: error.response?.statusText,
                data: error.response?.data,
              },
            },
          });
          setSubmitting(false);
        }
      }
    );
  };

  if (!isLoggedIn) {
    return (
      <div className="checkout-page">
        <Navbar
          isLoggedIn={false}
          isAdmin={false}
          displayName={displayName}
          onLogout={handleLogout}
          cartCount={cartCount}
        />
        <main className="checkout-main">
          <section className="checkout-empty">
            <h1>로그인이 필요합니다</h1>
            <p>주문을 진행하려면 먼저 로그인해주세요.</p>
            <div className="checkout-empty-actions">
              <Link to="/login" className="checkout-button checkout-button-primary">
                로그인하러 가기
              </Link>
              <Link to="/" className="checkout-button">
                쇼핑 계속하기
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <Navbar
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        displayName={displayName}
        onLogout={handleLogout}
        cartCount={cartCount}
      />

      <main className="checkout-main">
        <header className="checkout-header">
          <Link to="/cart" className="checkout-back">
            ← Back to cart
          </Link>
          <h1>Checkout</h1>
          <p>결제를 진행하고 배송 정보를 입력해주세요.</p>
        </header>

        {cartLoading ? (
          <section className="checkout-status">
            <p>장바구니를 불러오는 중입니다...</p>
          </section>
        ) : cartError ? (
          <section className="checkout-status checkout-status-error">
            <p>{cartError}</p>
            <button type="button" className="checkout-button" onClick={fetchCart}>
              다시 시도
            </button>
          </section>
        ) : !Array.isArray(cartItems) || cartItems.length === 0 ? (
          <section className="checkout-empty">
            <h2>장바구니가 비어 있습니다.</h2>
            <p>상품을 담은 후 주문을 진행할 수 있습니다.</p>
            <button type="button" className="checkout-button checkout-button-primary" onClick={() => navigate('/')}>
              쇼핑 계속하기
            </button>
          </section>
        ) : (
          <div className="checkout-layout">
            <form id="checkout-form" className="checkout-form" onSubmit={handleSubmit} noValidate>
              <section className="checkout-section">
                <h2>배송 정보</h2>
                <div className="checkout-grid">
                  <label className="checkout-field">
                    <span>수령인 *</span>
                    <input
                      type="text"
                      name="recipient"
                      value={shipping.recipient}
                      onChange={handleShippingChange}
                      placeholder="이름"
                      required
                    />
                  </label>
                  <label className="checkout-field">
                    <span>연락처 *</span>
                    <input
                      type="tel"
                      name="phone"
                      value={shipping.phone}
                      onChange={handleShippingChange}
                      placeholder="010-0000-0000"
                      required
                    />
                  </label>
                </div>
                <label className="checkout-field">
                  <span>주소 *</span>
                  <input
                    type="text"
                    name="address1"
                    value={shipping.address1}
                    onChange={handleShippingChange}
                    placeholder="도로명 주소"
                    required
                  />
                </label>
                <label className="checkout-field">
                  <span>상세 주소</span>
                  <input
                    type="text"
                    name="address2"
                    value={shipping.address2}
                    onChange={handleShippingChange}
                    placeholder="동/호수"
                  />
                </label>
                <div className="checkout-grid">
                  <label className="checkout-field">
                    <span>우편번호</span>
                    <input
                      type="text"
                      name="postalCode"
                      value={shipping.postalCode}
                      onChange={handleShippingChange}
                      placeholder="우편번호"
                    />
                  </label>
                  <label className="checkout-field">
                    <span>도시</span>
                    <input
                      type="text"
                      name="city"
                      value={shipping.city}
                      onChange={handleShippingChange}
                      placeholder="서울"
                    />
                  </label>
                  <label className="checkout-field">
                    <span>주/도</span>
                    <input
                      type="text"
                      name="state"
                      value={shipping.state}
                      onChange={handleShippingChange}
                      placeholder="서울특별시"
                    />
                  </label>
                </div>
                <label className="checkout-field">
                  <span>배송 메모</span>
                  <textarea
                    name="memo"
                    value={shipping.memo}
                    onChange={handleShippingChange}
                    placeholder="배송 기사님께 전달할 내용을 입력하세요."
                    rows={3}
                  />
                </label>
              </section>

              <section className="checkout-section">
                <h2>결제 수단</h2>
                <div className="checkout-methods">
                  {[
                    { value: 'card', label: '신용/체크카드' },
                    { value: 'bank_transfer', label: '계좌이체' },
                    { value: 'virtual_account', label: '가상계좌' },
                    { value: 'mobile', label: '모바일 결제' },
                  ].map((method) => (
                    <button
                      key={method.value}
                      type="button"
                      className={
                        paymentMethod === method.value
                          ? 'checkout-method checkout-method-active'
                          : 'checkout-method'
                      }
                      onClick={() => setPaymentMethod(method.value)}
                    >
                      {method.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="checkout-section checkout-terms">
                <label className="checkout-checkbox">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(event) => setAgreeTerms(event.target.checked)}
                  />
                  <span>주문 내용과 개인정보 처리에 동의합니다.</span>
                </label>
              </section>

              {orderError && <p className="checkout-error">{orderError}</p>}
            </form>

            <aside className="checkout-summary">
              <h2>Order Summary</h2>
              <div className="checkout-summary-items">
                {Array.isArray(cartItems) && cartItems.length > 0 ? (
                  cartItems.map((item, index) => {
                    const unit = Number.isFinite(item.price) ? item.price : 0;
                    const qty = Number.isFinite(item.quantity) ? item.quantity : 0;
                    const lineTotal = unit * qty;
                    return (
                      <div key={`${item.product}-${index}`} className="checkout-summary-item">
                        <div className="checkout-summary-info">
                          <p className="checkout-summary-name">{item.nameSnapshot || item.product?.name}</p>
                          <div className="checkout-summary-meta">
                            <span>{qty}개</span>
                            {item.color && (
                              <span className="checkout-summary-color">
                                <span
                                  className="checkout-summary-color-dot"
                                  style={{ backgroundColor: resolveColorHex(item.color) }}
                                  aria-hidden="true"
                                />
                                {item.color}
                              </span>
                            )}
                            {item.size && <span>사이즈 {item.size}</span>}
                          </div>
                        </div>
                        <span className="checkout-summary-price">{formatCurrency(lineTotal, currency)}</span>
                      </div>
                    );
                  })
                ) : (
                  <p>장바구니가 비어 있습니다.</p>
                )}
              </div>

              <dl className="checkout-summary-totals">
                <div className="checkout-summary-row">
                  <dt>Subtotal</dt>
                  <dd>{formatCurrency(subtotal, currency)}</dd>
                </div>
                <div className="checkout-summary-row">
                  <dt>Shipping</dt>
                  <dd>{formatCurrency(shippingFee, currency)}</dd>
                </div>
                <div className="checkout-summary-row">
                  <dt>Discount</dt>
                  <dd>{formatCurrency(discount, currency)}</dd>
                </div>
                <div className="checkout-summary-row checkout-summary-total">
                  <dt>Total</dt>
                  <dd>{formatCurrency(total, currency)}</dd>
                </div>
              </dl>

              <button
                type="submit"
                form="checkout-form"
                className="checkout-button checkout-button-primary checkout-submit"
                disabled={submitting || !agreeTerms || !Array.isArray(cartItems) || cartItems.length === 0}
              >
                {submitting ? 'Processing...' : 'Place Order'}
              </button>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
};

export default Checkout;


