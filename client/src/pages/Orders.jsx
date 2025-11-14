import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';
import { clearAuthInfo, loadAuthInfo } from '../utils/authStorage';
import { clearCartCount, loadCartCount } from '../utils/cartStorage';
import './Orders.css';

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

const getStatusLabel = (status) => {
  const statusMap = {
    pending: '대기 중',
    paid: '결제 완료',
    processing: '처리 중',
    shipped: '배송 중',
    completed: '완료',
    cancelled: '취소됨',
  };
  return statusMap[status] || status;
};

const getStatusClass = (status) => {
  return `order-status order-status-${status}`;
};

// 상태별 탭 정보
const statusTabs = [
  { key: 'all', label: '전체', status: null },
  { key: 'paid', label: '결제완료', status: 'paid' },
  { key: 'processing', label: '상품준비중', status: 'processing' },
  { key: 'shipped', label: '배송중', status: 'shipped' },
  { key: 'completed', label: '배송완료', status: 'completed' },
  { key: 'cancelled', label: '주문취소', status: 'cancelled' },
];

const Orders = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [authInfo, setAuthInfo] = useState(loadAuthInfo());
  const [cartCount, setCartCount] = useState(() => loadCartCount());
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');

  useEffect(() => {
    const updateAuthInfo = () => setAuthInfo(loadAuthInfo());
    updateAuthInfo();
    window.addEventListener('storage', updateAuthInfo);
    return () => {
      window.removeEventListener('storage', updateAuthInfo);
    };
  }, []);

  const isLoggedIn = Boolean(authInfo.token);
  const currentUserId = useMemo(
    () => authInfo.user?._id || authInfo.user?.id || authInfo.user?.userId || null,
    [authInfo.user]
  );
  const isAdmin =
    isLoggedIn &&
    Boolean(
      authInfo.user?.isAdmin ||
        authInfo.user?.role?.toLowerCase?.() === 'admin' ||
        authInfo.user?.roles?.some?.((role) => role?.toLowerCase?.() === 'admin') ||
        authInfo.user?.user_type === 'admin' ||
        authInfo.user?.email?.toLowerCase?.().includes('admin') ||
        authInfo.user?.name?.toLowerCase?.() === 'admin'
    );
  const displayName = authInfo.user?.name || authInfo.user?.email || '사용자';

  // URL 쿼리 파라미터에서 user ID 가져오기 (Admin이 고객 주문을 볼 때 사용)
  const targetUserId = useMemo(() => {
    const userParam = searchParams.get('user');
    // Admin인 경우 쿼리 파라미터의 user를 우선 사용, 없으면 자신의 ID
    if (isAdmin && userParam) {
      return userParam;
    }
    // 일반 사용자는 항상 자신의 ID 사용
    return currentUserId;
  }, [searchParams, isAdmin, currentUserId]);

  const fetchOrders = useCallback(async () => {
    if (!isLoggedIn || !targetUserId) {
      setOrders([]);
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

      // targetUserId를 사용하여 주문 조회 (Admin인 경우 쿼리 파라미터의 user, 일반 사용자는 자신의 ID)
      const response = await api.get(`/orders?user=${encodeURIComponent(targetUserId)}`, { headers });
      const ordersData = Array.isArray(response.data) ? response.data : [];
      // 모든 상태의 주문을 표시 (pending, paid, processing, shipped, completed 등)
      setOrders(ordersData);
    } catch (err) {
      console.error('Failed to load orders:', err);
      setError(err.response?.data?.message || '주문 목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, [authInfo.token, isLoggedIn, targetUserId]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // 페이지 포커스 시 주문 목록 새로고침 (다른 페이지에서 돌아왔을 때 최신 상태 반영)
  useEffect(() => {
    const handleFocus = () => {
      if (isLoggedIn && targetUserId) {
        fetchOrders();
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [isLoggedIn, targetUserId, fetchOrders]);

  const handleLogout = () => {
    clearAuthInfo();
    clearCartCount();
    setAuthInfo({ token: null, user: null });
    setCartCount(0);
    alert('로그아웃되었습니다.');
    navigate('/');
  };

  // 상태별 주문 개수 계산
  const getStatusCounts = useMemo(() => {
    const counts = {
      all: orders.length,
      paid: 0,
      processing: 0,
      shipped: 0,
      completed: 0,
      cancelled: 0,
    };

    orders.forEach((order) => {
      if (order.status === 'paid') counts.paid++;
      else if (order.status === 'processing') counts.processing++;
      else if (order.status === 'shipped') counts.shipped++;
      else if (order.status === 'completed') counts.completed++;
      else if (order.status === 'cancelled') counts.cancelled++;
    });

    return counts;
  }, [orders]);

  // 선택된 상태에 따라 주문 필터링
  const filteredOrders = useMemo(() => {
    if (selectedStatus === 'all') {
      return orders;
    }
    return orders.filter((order) => order.status === selectedStatus);
  }, [orders, selectedStatus]);

  if (!isLoggedIn) {
    return (
      <div className="orders-page">
        <Navbar
          isLoggedIn={false}
          isAdmin={false}
          displayName={displayName}
          onLogout={handleLogout}
          cartCount={cartCount}
        />
        <main className="orders-main">
          <section className="orders-empty">
            <h1>로그인이 필요합니다</h1>
            <p>주문 목록을 확인하려면 먼저 로그인해주세요.</p>
            <div className="orders-empty-actions">
              <Link to="/login" className="orders-button orders-button-primary">
                로그인하러 가기
              </Link>
              <Link to="/" className="orders-button">
                쇼핑 계속하기
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <Navbar
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        displayName={displayName}
        onLogout={handleLogout}
        cartCount={cartCount}
      />

      <main className="orders-main">
        <header className="orders-header">
          <Link to="/" className="orders-back">
            ← 홈으로
          </Link>
          <h1>주문 목록</h1>
          <p>
            {isAdmin && searchParams.get('user') && searchParams.get('user') !== currentUserId
              ? '고객의 주문 내역을 확인하실 수 있습니다.'
              : '주문 내역을 확인하실 수 있습니다.'}
          </p>
          {isAdmin && searchParams.get('user') && searchParams.get('user') !== currentUserId && (
            <Link
              to="/orders"
              className="orders-button orders-button-outline"
              style={{ marginTop: '1rem', display: 'inline-block' }}
            >
              내 주문 목록 보기
            </Link>
          )}
        </header>

        {/* 상태별 탭 */}
        <div className="orders-tabs">
          {statusTabs.map((tab) => {
            const count = getStatusCounts[tab.key] || 0;
            const isActive = selectedStatus === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                className={`orders-tab ${isActive ? 'orders-tab-active' : ''}`}
                onClick={() => setSelectedStatus(tab.key)}
              >
                {tab.label}
                {count > 0 && <span className="orders-tab-count">{count}</span>}
              </button>
            );
          })}
        </div>

        {loading ? (
          <section className="orders-status">
            <p>주문 목록을 불러오는 중입니다...</p>
          </section>
        ) : error ? (
          <section className="orders-status orders-status-error">
            <p>{error}</p>
            <button type="button" className="orders-button" onClick={fetchOrders}>
              다시 시도
            </button>
          </section>
        ) : filteredOrders.length === 0 ? (
          <section className="orders-empty">
            <div className="orders-empty-icon" aria-hidden="true">
              📦
            </div>
            <h2>
              {selectedStatus === 'all'
                ? '주문 내역이 없습니다'
                : `${statusTabs.find((t) => t.key === selectedStatus)?.label || ''} 상태의 주문이 없습니다`}
            </h2>
            <p>
              {selectedStatus === 'all'
                ? '아직 주문한 상품이 없습니다.'
                : '다른 탭에서 주문을 확인해보세요.'}
            </p>
            {selectedStatus !== 'all' && (
              <button
                type="button"
                className="orders-button orders-button-primary"
                onClick={() => setSelectedStatus('all')}
              >
                전체 주문 보기
              </button>
            )}
            {selectedStatus === 'all' && (
              <button type="button" className="orders-button orders-button-primary" onClick={() => navigate('/')}>
                쇼핑하러 가기
              </button>
            )}
          </section>
        ) : (
          <div className="orders-list">
            {filteredOrders.map((order) => (
              <article key={order.id} className="orders-item">
                <div className="orders-item-header">
                  <div className="orders-item-info">
                    <h3>
                      <Link to={`/order/${order.id}`} className="orders-item-link">
                        주문 번호: {order.id}
                      </Link>
                    </h3>
                    <p className="orders-item-date">{formatDate(order.createdAt)}</p>
                  </div>
                  <div className="orders-item-status">
                    <span className={getStatusClass(order.status)}>{getStatusLabel(order.status)}</span>
                  </div>
                </div>

                <div className="orders-item-content">
                  <div className="orders-item-products">
                    <h4>주문 상품</h4>
                    <ul>
                      {Array.isArray(order.items) && order.items.length > 0 ? (
                        order.items.map((item, index) => (
                          <li key={index}>
                            {item.name || '상품'} × {item.quantity || 0}
                            {item.color && ` (${item.color})`}
                            {item.size && ` - ${item.size}`}
                          </li>
                        ))
                      ) : (
                        <li>상품 정보 없음</li>
                      )}
                    </ul>
                  </div>

                  <div className="orders-item-summary">
                    <div className="orders-item-total">
                      <span>총 결제 금액</span>
                      <strong>
                        {formatCurrency(order.pricing?.total || 0, order.pricing?.currency || 'KRW')}
                      </strong>
                    </div>
                    {order.shipping && (
                      <div className="orders-item-shipping">
                        <span>배송지</span>
                        <span>
                          {order.shipping.recipient} | {order.shipping.address1}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="orders-item-actions">
                  <Link to={`/order/${order.id}`} className="orders-button orders-button-outline">
                    상세보기
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Orders;

