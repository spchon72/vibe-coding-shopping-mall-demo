import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';
import { clearAuthInfo, loadAuthInfo } from '../utils/authStorage';
import { clearCartCount, loadCartCount } from '../utils/cartStorage';
import './OrderConfirmation.css';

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

const formatDate = (dateString) => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    return date.toLocaleString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (error) {
    return dateString;
  }
};

const OrderConfirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams();
  const [authInfo, setAuthInfo] = useState(loadAuthInfo());
  const [cartCount, setCartCount] = useState(() => loadCartCount());
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFailed, setIsFailed] = useState(false);
  const [failureReason, setFailureReason] = useState('');
  const [errorDetails, setErrorDetails] = useState(null);

  // orderId는 state, URL 파라미터, 또는 URL 경로에서 가져옴
  // "complete"는 제외 (URL 경로가 /checkout/complete일 때)
  const pathOrderId = location.pathname.split('/').pop();
  const orderId = location.state?.orderId || params.orderId || (pathOrderId !== 'complete' ? pathOrderId : null);
  
  // 주문 실패 정보 확인
  useEffect(() => {
    if (location.state?.failed) {
      setIsFailed(true);
      setFailureReason(location.state.error || '주문 처리에 실패했습니다.');
      setErrorDetails(location.state.errorDetails || null);
      setLoading(false);
    }
  }, [location.state]);

  useEffect(() => {
    const updateAuthInfo = () => setAuthInfo(loadAuthInfo());
    updateAuthInfo();
    window.addEventListener('storage', updateAuthInfo);
    return () => {
      window.removeEventListener('storage', updateAuthInfo);
    };
  }, []);

  useEffect(() => {
    const fetchOrder = async () => {
      // 주문 실패인 경우 API 호출하지 않음
      if (isFailed) {
        return;
      }

      if (!orderId) {
        setError('주문 정보를 찾을 수 없습니다.');
        setLoading(false);
        return;
      }

      try {
        const headers = authInfo.token
          ? {
              Authorization: `Bearer ${authInfo.token}`,
            }
          : undefined;

        const response = await api.get(`/orders/${encodeURIComponent(orderId)}`, { headers });
        setOrder(response.data);
      } catch (err) {
        console.error('Failed to load order:', err);
        setError(err.response?.data?.message || '주문 정보를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId, authInfo.token, isFailed]);

  const isLoggedIn = Boolean(authInfo.token);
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

  const handleLogout = () => {
    clearAuthInfo();
    clearCartCount();
    setAuthInfo({ token: null, user: null });
    setCartCount(0);
    alert('로그아웃되었습니다.');
    navigate('/');
  };

  if (loading) {
    return (
      <div className="order-confirmation-page">
        <Navbar
          isLoggedIn={isLoggedIn}
          isAdmin={isAdmin}
          displayName={displayName}
          onLogout={handleLogout}
          cartCount={cartCount}
        />
        <main className="order-confirmation-main">
          <section className="order-confirmation-loading">
            <p>주문 정보를 불러오는 중입니다...</p>
          </section>
        </main>
      </div>
    );
  }

  // 주문 실패 화면
  if (isFailed) {
    return (
      <div className="order-confirmation-page">
        <Navbar
          isLoggedIn={isLoggedIn}
          isAdmin={isAdmin}
          displayName={displayName}
          onLogout={handleLogout}
          cartCount={cartCount}
        />
        <main className="order-confirmation-main">
          <div className="order-confirmation-container">
            <div className="order-confirmation-header order-confirmation-header-failed">
              <div className="order-confirmation-icon order-confirmation-icon-failed">✕</div>
              <h1>주문 처리에 실패했습니다</h1>
              <p className="order-confirmation-subtitle">주문 처리 중 문제가 발생했습니다.</p>
            </div>

            <div className="order-confirmation-content">
              <section className="order-confirmation-section order-confirmation-section-error">
                <h2>실패 원인</h2>
                <div className="order-confirmation-error-message">
                  <p>{failureReason}</p>
                  {errorDetails && (
                    <details className="order-confirmation-error-details">
                      <summary>상세 정보</summary>
                      <div className="order-confirmation-error-details-content">
                        {errorDetails.status && (
                          <p>
                            <strong>상태 코드:</strong> {errorDetails.status} {errorDetails.statusText}
                          </p>
                        )}
                        {errorDetails.data && (
                          <pre>{JSON.stringify(errorDetails.data, null, 2)}</pre>
                        )}
                      </div>
                    </details>
                  )}
                </div>
              </section>

              <div className="order-confirmation-actions">
                <Link to="/checkout" className="order-confirmation-button order-confirmation-button-primary">
                  다시 주문하기
                </Link>
                <Link to="/cart" className="order-confirmation-button">
                  장바구니로 가기
                </Link>
                <Link to="/" className="order-confirmation-button">
                  홈으로 가기
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="order-confirmation-page">
        <Navbar
          isLoggedIn={isLoggedIn}
          isAdmin={isAdmin}
          displayName={displayName}
          onLogout={handleLogout}
          cartCount={cartCount}
        />
        <main className="order-confirmation-main">
          <section className="order-confirmation-error">
            <h1>주문 정보를 불러올 수 없습니다</h1>
            <p>{error || '주문 정보를 찾을 수 없습니다.'}</p>
            <div className="order-confirmation-actions">
              <Link to="/" className="order-confirmation-button order-confirmation-button-primary">
                홈으로 가기
              </Link>
              <Link to="/cart" className="order-confirmation-button">
                장바구니로 가기
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  // 주문 상태에 따른 메시지 및 아이콘 결정
  const getOrderStatusInfo = (status) => {
    switch (status) {
      case 'paid':
      case 'processing':
      case 'shipped':
      case 'completed':
        return {
          icon: '✓',
          iconClass: 'order-confirmation-icon',
          title: '주문이 성공적으로 완료되었습니다!',
          subtitle: '주문해주셔서 감사합니다. 주문 정보는 아래와 같습니다.',
        };
      case 'pending':
        return {
          icon: '⏳',
          iconClass: 'order-confirmation-icon order-confirmation-icon-pending',
          title: '주문이 접수되었습니다',
          subtitle: '주문이 접수되었습니다. 결제 확인 후 처리됩니다. 주문 정보는 아래와 같습니다.',
        };
      case 'failed':
      case 'cancelled':
        return {
          icon: '✕',
          iconClass: 'order-confirmation-icon order-confirmation-icon-failed',
          title: '주문 처리에 문제가 발생했습니다',
          subtitle: '주문 처리 중 문제가 발생했습니다. 자세한 내용은 아래를 확인해주세요.',
        };
      default:
        return {
          icon: '✓',
          iconClass: 'order-confirmation-icon',
          title: '주문 정보',
          subtitle: '주문 정보는 아래와 같습니다.',
        };
    }
  };

  const statusInfo = getOrderStatusInfo(order.status);

  return (
    <div className="order-confirmation-page">
      <Navbar
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        displayName={displayName}
        onLogout={handleLogout}
        cartCount={cartCount}
      />

      <main className="order-confirmation-main">
        <div className="order-confirmation-container">
          <div className="order-confirmation-header">
            <div className={statusInfo.iconClass}>{statusInfo.icon}</div>
            <h1>{statusInfo.title}</h1>
            <p className="order-confirmation-subtitle">{statusInfo.subtitle}</p>
          </div>

          <div className="order-confirmation-content">
            {/* 주요 정보 그리드 레이아웃 */}
            <div className="order-confirmation-grid">
              {/* 왼쪽: 주문 정보 & 진행 상황 */}
              <div className="order-confirmation-grid-left">
                <section className="order-confirmation-section">
                  <h2>주문 정보</h2>
                  <dl className="order-confirmation-details">
                    <div className="order-confirmation-detail-row">
                      <dt>주문 번호</dt>
                      <dd>{order.id}</dd>
                    </div>
                    <div className="order-confirmation-detail-row">
                      <dt>주문 일시</dt>
                      <dd>{formatDate(order.createdAt)}</dd>
                    </div>
                    <div className="order-confirmation-detail-row">
                      <dt>주문 상태</dt>
                      <dd>
                        <span className={`order-status order-status-${order.status}`}>
                          {order.status === 'paid' ? '결제 완료' : order.status === 'processing' ? '처리 중' : order.status === 'shipped' ? '배송 중' : order.status === 'completed' ? '완료' : '대기 중'}
                        </span>
                      </dd>
                    </div>
                    {order.payment?.transactionId && (
                      <div className="order-confirmation-detail-row">
                        <dt>결제 번호</dt>
                        <dd>{order.payment.transactionId}</dd>
                      </div>
                    )}
                    {order.cancellation && (
                      <>
                        <div className="order-confirmation-detail-row">
                          <dt>취소 일시</dt>
                          <dd>{formatDate(order.cancellation.cancelledAt)}</dd>
                        </div>
                        <div className="order-confirmation-detail-row">
                          <dt>취소 사유</dt>
                          <dd>
                            {order.cancellation.reason === 'customer_request'
                              ? '고객 요청'
                              : order.cancellation.reason === 'out_of_stock'
                              ? '품절'
                              : order.cancellation.reason === 'payment_failed'
                              ? '결제 실패'
                              : order.cancellation.reason === 'duplicate_order'
                              ? '중복 주문'
                              : order.cancellation.reason === 'fraudulent'
                              ? '부정 주문'
                              : '기타'}
                            {order.cancellation.reasonDetail && ` - ${order.cancellation.reasonDetail}`}
                          </dd>
                        </div>
                        {order.cancellation.refundAmount > 0 && (
                          <div className="order-confirmation-detail-row">
                            <dt>환불 금액</dt>
                            <dd>
                              {formatCurrency(order.cancellation.refundAmount, order.pricing?.currency || 'KRW')}
                              <span className="order-refund-status">
                                {' '}
                                ({order.cancellation.refundStatus === 'completed'
                                  ? '환불 완료'
                                  : order.cancellation.refundStatus === 'processing'
                                  ? '환불 처리 중'
                                  : order.cancellation.refundStatus === 'failed'
                                  ? '환불 실패'
                                  : '환불 대기 중'})
                              </span>
                            </dd>
                          </div>
                        )}
                      </>
                    )}
                  </dl>
                </section>

                <section className="order-confirmation-section">
                  <h2>주문 진행 상황</h2>
              <div className="order-timeline">
                {[
                  {
                    key: 'pending',
                    label: '주문 접수',
                    icon: '📝',
                    date: order.createdAt,
                    description: '주문이 접수되었습니다',
                  },
                  {
                    key: 'paid',
                    label: '결제 완료',
                    icon: '💳',
                    date: order.payment?.paidAt || (order.status !== 'pending' && order.payment?.status === 'paid' ? order.createdAt : null),
                    description: '결제가 완료되었습니다',
                  },
                  {
                    key: 'processing',
                    label: '처리 중',
                    icon: '📦',
                    date: order.status === 'processing' || order.status === 'shipped' || order.status === 'completed' ? order.updatedAt : null,
                    description: '주문을 처리하고 있습니다',
                  },
                  {
                    key: 'shipped',
                    label: '배송 중',
                    icon: '🚚',
                    date: order.status === 'shipped' || order.status === 'completed' ? order.updatedAt : null,
                    description: '배송 중입니다',
                  },
                  {
                    key: 'completed',
                    label: '완료',
                    icon: '✅',
                    date: order.status === 'completed' ? order.updatedAt : null,
                    description: '주문이 완료되었습니다',
                  },
                ].map((step, index, steps) => {
                  const statusOrder = ['pending', 'paid', 'processing', 'shipped', 'completed'];
                  const currentStatusIndex = statusOrder.indexOf(order.status);
                  const stepIndex = statusOrder.indexOf(step.key);
                  const isCompleted = stepIndex <= currentStatusIndex;
                  const isCurrent = stepIndex === currentStatusIndex;
                  const isCancelled = order.status === 'cancelled';

                  return (
                    <div key={step.key} className={`order-timeline-item ${isCompleted ? 'order-timeline-item-completed' : ''} ${isCurrent ? 'order-timeline-item-current' : ''} ${isCancelled && step.key !== 'pending' ? 'order-timeline-item-cancelled' : ''}`}>
                      <div className="order-timeline-icon">
                        {isCompleted && !isCancelled ? (
                          <span className="order-timeline-check">✓</span>
                        ) : isCancelled && step.key !== 'pending' ? (
                          <span className="order-timeline-cancel">✕</span>
                        ) : (
                          <span className="order-timeline-icon-placeholder">{step.icon}</span>
                        )}
                      </div>
                      <div className="order-timeline-content">
                        <div className="order-timeline-header">
                          <h3 className="order-timeline-label">{step.label}</h3>
                          {isCurrent && !isCancelled && (
                            <span className="order-timeline-badge">진행 중</span>
                          )}
                        </div>
                        <p className="order-timeline-description">{step.description}</p>
                        {step.date && (
                          <p className="order-timeline-date">{formatDate(step.date)}</p>
                        )}
                      </div>
                      {index < steps.length - 1 && (
                        <div className={`order-timeline-line ${isCompleted && !isCancelled ? 'order-timeline-line-completed' : ''}`} />
                      )}
                    </div>
                  );
                })}
                {order.status === 'cancelled' && (
                  <div className="order-timeline-cancelled-notice">
                    <span className="order-timeline-cancelled-icon">⚠️</span>
                    <span>이 주문은 취소되었습니다.</span>
                  </div>
                )}
              </div>
                </section>
              </div>

              {/* 오른쪽: 결제 정보 & 배송 정보 */}
              <div className="order-confirmation-grid-right">
                <section className="order-confirmation-section">
                  <h2>결제 정보</h2>
                  <dl className="order-confirmation-details">
                    {order.pricing && (
                      <>
                        <div className="order-confirmation-detail-row">
                          <dt>상품 금액</dt>
                          <dd>{formatCurrency(order.pricing.subtotal || 0, order.pricing.currency || 'KRW')}</dd>
                        </div>
                        {order.pricing.discount > 0 && (
                          <div className="order-confirmation-detail-row">
                            <dt>할인 금액</dt>
                            <dd>-{formatCurrency(order.pricing.discount, order.pricing.currency || 'KRW')}</dd>
                          </div>
                        )}
                        {order.pricing.shipping > 0 && (
                          <div className="order-confirmation-detail-row">
                            <dt>배송비</dt>
                            <dd>{formatCurrency(order.pricing.shipping, order.pricing.currency || 'KRW')}</dd>
                          </div>
                        )}
                        {order.pricing.tax > 0 && (
                          <div className="order-confirmation-detail-row">
                            <dt>세금</dt>
                            <dd>{formatCurrency(order.pricing.tax, order.pricing.currency || 'KRW')}</dd>
                          </div>
                        )}
                        <div className="order-confirmation-detail-row order-confirmation-total">
                          <dt>총 결제 금액</dt>
                          <dd>{formatCurrency(order.pricing.total || 0, order.pricing.currency || 'KRW')}</dd>
                        </div>
                      </>
                    )}
                    {order.payment && (
                      <>
                        <div className="order-confirmation-detail-row">
                          <dt>결제 수단</dt>
                          <dd>
                            {order.payment.method === 'card'
                              ? '신용/체크카드'
                              : order.payment.method === 'bank_transfer'
                              ? '계좌이체'
                              : order.payment.method === 'virtual_account'
                              ? '가상계좌'
                              : order.payment.method === 'mobile'
                              ? '모바일 결제'
                              : order.payment.method || '기타'}
                          </dd>
                        </div>
                        <div className="order-confirmation-detail-row">
                          <dt>결제 상태</dt>
                          <dd>
                            <span className={`payment-status payment-status-${order.payment.status}`}>
                              {order.payment.status === 'paid' ? '결제 완료' : order.payment.status === 'failed' ? '결제 실패' : '대기 중'}
                            </span>
                          </dd>
                        </div>
                        {order.payment.paidAt && (
                          <div className="order-confirmation-detail-row">
                            <dt>결제 일시</dt>
                            <dd>{formatDate(order.payment.paidAt)}</dd>
                          </div>
                        )}
                      </>
                    )}
                  </dl>
                </section>

                {order.shipping && (
                  <section className="order-confirmation-section">
                    <h2>배송 정보</h2>
                    <dl className="order-confirmation-details">
                      <div className="order-confirmation-detail-row">
                        <dt>수령인</dt>
                        <dd>{order.shipping.recipient}</dd>
                      </div>
                      {order.shipping.phone && (
                        <div className="order-confirmation-detail-row">
                          <dt>연락처</dt>
                          <dd>{order.shipping.phone}</dd>
                        </div>
                      )}
                      <div className="order-confirmation-detail-row">
                        <dt>배송 주소</dt>
                        <dd>
                          {order.shipping.address1}
                          {order.shipping.address2 && ` ${order.shipping.address2}`}
                          {order.shipping.postalCode && ` (${order.shipping.postalCode})`}
                        </dd>
                      </div>
                      {order.shipping.city && (
                        <div className="order-confirmation-detail-row">
                          <dt>도시</dt>
                          <dd>{order.shipping.city}</dd>
                        </div>
                      )}
                      {order.shipping.state && (
                        <div className="order-confirmation-detail-row">
                          <dt>주/도</dt>
                          <dd>{order.shipping.state}</dd>
                        </div>
                      )}
                      {order.shipping.memo && (
                        <div className="order-confirmation-detail-row">
                          <dt>배송 메모</dt>
                          <dd>{order.shipping.memo}</dd>
                        </div>
                      )}
                    </dl>
                  </section>
                )}
              </div>
            </div>

            {/* 주문 상품 (전체 너비) */}
            <section className="order-confirmation-section order-confirmation-section-full">
              <h2>주문 상품</h2>
              <div className="order-confirmation-items">
                {Array.isArray(order.items) && order.items.length > 0 ? (
                  order.items.map((item, index) => (
                    <div key={index} className="order-confirmation-item">
                      <div className="order-confirmation-item-image">
                        {item.image ? (
                          <img src={item.image} alt={item.name || '상품'} />
                        ) : (
                          <div className="order-confirmation-item-image-placeholder">
                            <span>📦</span>
                          </div>
                        )}
                      </div>
                      <div className="order-confirmation-item-info">
                        <h3>{item.name || '상품'}</h3>
                        <div className="order-confirmation-item-meta">
                          <span>수량: {item.quantity || 0}개</span>
                          {item.color && (
                            <span className="order-confirmation-item-color">
                              <span
                                className="order-confirmation-color-dot"
                                style={{ backgroundColor: resolveColorHex(item.color) }}
                                aria-hidden="true"
                              />
                              {item.color}
                            </span>
                          )}
                          {item.size && <span>사이즈: {item.size}</span>}
                        </div>
                        <div className="order-confirmation-item-price">
                          단가: {formatCurrency(item.unitPrice || 0, order.pricing?.currency || 'KRW')} × {item.quantity || 0} = {formatCurrency((item.unitPrice || 0) * (item.quantity || 0), order.pricing?.currency || 'KRW')}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p>주문 상품 정보가 없습니다.</p>
                )}
              </div>
            </section>

            <div className="order-confirmation-actions">
              <Link to="/" className="order-confirmation-button order-confirmation-button-primary">
                쇼핑 계속하기
              </Link>
              <Link to="/orders" className="order-confirmation-button">
                주문목록보기
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default OrderConfirmation;

