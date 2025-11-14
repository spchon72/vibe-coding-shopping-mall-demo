import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import api from '../../services/api';
import { loadAuthInfo } from '../../utils/authStorage';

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
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch (error) {
    return dateString;
  }
};

const formatDateTime = (dateString) => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    return date.toLocaleString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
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
  const classMap = {
    pending: 'admin-status-warning',
    paid: 'admin-status-info',
    processing: 'admin-status-info',
    shipped: 'admin-status-info',
    completed: 'admin-status-success',
    cancelled: 'admin-status-danger',
  };
  return classMap[status] || 'admin-status-warning';
};

const AdminOrders = () => {
  const [authInfo, setAuthInfo] = useState(loadAuthInfo());
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrders, setSelectedOrders] = useState(new Set());
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelOrderId, setCancelOrderId] = useState(null);
  const [cancelReason, setCancelReason] = useState('other');
  const [cancelReasonDetail, setCancelReasonDetail] = useState('');

  useEffect(() => {
    const updateAuthInfo = () => setAuthInfo(loadAuthInfo());
    updateAuthInfo();
    window.addEventListener('storage', updateAuthInfo);
    return () => {
      window.removeEventListener('storage', updateAuthInfo);
    };
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      // 관리자는 모든 주문을 가져옴 (user 필터 없이)
      const response = await api.get('/orders', { headers });
      const ordersData = Array.isArray(response.data) ? response.data : [];
      // 최신 주문부터 정렬 (이미 서버에서 정렬되어 있을 수 있지만 확실히 하기 위해)
      const sortedOrders = ordersData.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        return dateB - dateA;
      });
      setOrders(sortedOrders);
    } catch (err) {
      console.error('Failed to load orders:', err);
      setError(err.response?.data?.message || '주문 목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, [authInfo.token]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // 검색 및 상태 필터링
  const filteredOrders = useMemo(() => {
    let filtered = orders;

    // 상태 필터
    if (statusFilter !== 'all') {
      filtered = filtered.filter((order) => order.status === statusFilter);
    }

    // 검색 필터
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((order) => {
        const orderId = order.id?.toLowerCase() || '';
        const customerName = order.user?.name?.toLowerCase() || '';
        const customerEmail = order.user?.email?.toLowerCase() || '';
        const status = getStatusLabel(order.status).toLowerCase();

        return (
          orderId.includes(query) ||
          customerName.includes(query) ||
          customerEmail.includes(query) ||
          status.includes(query)
        );
      });
    }

    return filtered;
  }, [orders, searchQuery, statusFilter]);

  // 통계 계산
  const statistics = useMemo(() => {
    const stats = {
      total: orders.length,
      totalAmount: 0,
      byStatus: {
        pending: 0,
        paid: 0,
        processing: 0,
        shipped: 0,
        completed: 0,
        cancelled: 0,
      },
    };

    orders.forEach((order) => {
      stats.totalAmount += order.pricing?.total || 0;
      if (order.status && stats.byStatus[order.status] !== undefined) {
        stats.byStatus[order.status]++;
      }
    });

    return stats;
  }, [orders]);

  // 주문 상태 변경
  const handleStatusChange = async (orderId, newStatus, cancellationData = null) => {
    setUpdatingOrderId(orderId);
    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      const updateData = { status: newStatus };
      
      // 취소인 경우 취소 정보 포함
      if (newStatus === 'cancelled' && cancellationData) {
        updateData.cancellation = {
          cancelledBy: 'admin',
          reason: cancellationData.reason || 'other',
          reasonDetail: cancellationData.reasonDetail || '',
          refundStatus: 'pending',
        };
      }

      const response = await api.put(`/orders/${orderId}`, updateData, { headers });
      
      // 주문 목록 업데이트
      setOrders((prevOrders) =>
        prevOrders.map((order) => (order.id === orderId ? response.data : order))
      );
      
      // 선택 해제
      setSelectedOrders((prev) => {
        const newSet = new Set(prev);
        newSet.delete(orderId);
        return newSet;
      });

      // 취소 모달 닫기
      if (newStatus === 'cancelled') {
        setCancelModalOpen(false);
        setCancelOrderId(null);
        setCancelReason('other');
        setCancelReasonDetail('');
      }
    } catch (err) {
      console.error('Failed to update order status:', err);
      alert(err.response?.data?.message || '주문 상태 변경에 실패했습니다.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // 취소 모달 열기
  const openCancelModal = (orderId) => {
    setCancelOrderId(orderId);
    setCancelModalOpen(true);
  };

  // 취소 확인
  const handleCancelConfirm = () => {
    if (!cancelOrderId) return;
    
    // 일괄 취소인 경우
    if (cancelOrderId === 'bulk') {
      handleBulkCancelConfirm();
      return;
    }
    
    // 개별 취소
    handleStatusChange(cancelOrderId, 'cancelled', {
      reason: cancelReason,
      reasonDetail: cancelReasonDetail,
    });
  };

  // 일괄 상태 변경
  const handleBulkStatusChange = async (newStatus) => {
    if (selectedOrders.size === 0) {
      alert('변경할 주문을 선택해주세요.');
      return;
    }

    // 취소인 경우 모달 열기
    if (newStatus === 'cancelled') {
      setCancelOrderId('bulk');
      setCancelModalOpen(true);
      return;
    }

    if (!confirm(`선택한 ${selectedOrders.size}개의 주문 상태를 "${getStatusLabel(newStatus)}"로 변경하시겠습니까?`)) {
      return;
    }

    const orderIds = Array.from(selectedOrders);
    setUpdatingOrderId('bulk');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      // 각 주문 상태 변경
      const promises = orderIds.map((orderId) =>
        api.put(`/orders/${orderId}`, { status: newStatus }, { headers })
      );

      await Promise.all(promises);

      // 주문 목록 새로고침
      await fetchOrders();
      setSelectedOrders(new Set());
    } catch (err) {
      console.error('Failed to bulk update order status:', err);
      alert('일괄 상태 변경에 실패했습니다.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // 일괄 취소 확인
  const handleBulkCancelConfirm = async () => {
    if (selectedOrders.size === 0) return;

    const orderIds = Array.from(selectedOrders);
    setUpdatingOrderId('bulk');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      // 각 주문 취소 (동일한 취소 사유 적용)
      const promises = orderIds.map((orderId) =>
        api.put(
          `/orders/${orderId}`,
          {
            status: 'cancelled',
            cancellation: {
              cancelledBy: 'admin',
              reason: cancelReason,
              reasonDetail: cancelReasonDetail,
              refundStatus: 'pending',
            },
          },
          { headers }
        )
      );

      await Promise.all(promises);

      // 주문 목록 새로고침
      await fetchOrders();
      setSelectedOrders(new Set());
      setCancelModalOpen(false);
      setCancelOrderId(null);
      setCancelReason('other');
      setCancelReasonDetail('');
    } catch (err) {
      console.error('Failed to bulk cancel orders:', err);
      alert('일괄 취소에 실패했습니다.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // 주문 선택 토글
  const toggleOrderSelection = (orderId) => {
    setSelectedOrders((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(orderId)) {
        newSet.delete(orderId);
      } else {
        newSet.add(orderId);
      }
      return newSet;
    });
  };

  // 전체 선택/해제
  const toggleSelectAll = () => {
    if (selectedOrders.size === filteredOrders.length) {
      setSelectedOrders(new Set());
    } else {
      setSelectedOrders(new Set(filteredOrders.map((order) => order.id)));
    }
  };

  const getCustomerName = (order) => {
    if (order.user) {
      if (typeof order.user === 'object') {
        return order.user.name || order.user.email || '알 수 없음';
      }
      return order.user;
    }
    return '알 수 없음';
  };

  // 주문 상품 정보를 간략하게 표시하는 함수
  const getOrderItemsSummary = (order) => {
    if (!Array.isArray(order.items) || order.items.length === 0) {
      return '상품 정보 없음';
    }

    const items = order.items;
    const itemCount = items.length;

    if (itemCount === 1) {
      const item = items[0];
      const name = item.name || '상품';
      const quantity = item.quantity || 1;
      const size = item.size ? ` - ${item.size}` : '';
      const color = item.color ? ` (${item.color})` : '';
      return `${name}${color}${size} × ${quantity}`;
    }

    if (itemCount === 2) {
      const item1 = items[0];
      const item2 = items[1];
      const name1 = item1.name || '상품1';
      const name2 = item2.name || '상품2';
      return `${name1}, ${name2}`;
    }

    // 3개 이상인 경우 첫 2개만 표시하고 나머지는 "외 N개"로 표시
    const item1 = items[0];
    const item2 = items[1];
    const name1 = item1.name || '상품1';
    const name2 = item2.name || '상품2';
    const remaining = itemCount - 2;
    return `${name1}, ${name2} 외 ${remaining}개`;
  };

  return (
    <AdminLayout title="Orders" description="Track and fulfill recent purchases from customers.">
      {/* 통계 요약 */}
      <div className="admin-orders-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-label">전체 주문</div>
          <div className="admin-stat-value">{statistics.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">총 매출</div>
          <div className="admin-stat-value">{formatCurrency(statistics.totalAmount, 'KRW')}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">대기 중</div>
          <div className="admin-stat-value">{statistics.byStatus.pending}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">처리 중</div>
          <div className="admin-stat-value">{statistics.byStatus.processing}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">배송 중</div>
          <div className="admin-stat-value">{statistics.byStatus.shipped}</div>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-toolbar-left">
          <input
            type="search"
            placeholder="주문 번호, 고객명, 이메일 검색..."
            aria-label="주문 검색"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="admin-filter-select"
          >
            <option value="all">전체 상태</option>
            <option value="pending">대기 중</option>
            <option value="paid">결제 완료</option>
            <option value="processing">처리 중</option>
            <option value="shipped">배송 중</option>
            <option value="completed">완료</option>
            <option value="cancelled">취소됨</option>
          </select>
        </div>
        <div className="admin-toolbar-right">
          {selectedOrders.size > 0 && (
            <div className="admin-bulk-actions">
              <span className="admin-selected-count">{selectedOrders.size}개 선택됨</span>
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    handleBulkStatusChange(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="admin-bulk-select"
                disabled={updatingOrderId === 'bulk'}
              >
                <option value="">일괄 상태 변경</option>
                <option value="paid">결제 완료</option>
                <option value="processing">처리 중</option>
                <option value="shipped">배송 중</option>
                <option value="completed">완료</option>
                <option value="cancelled">취소</option>
              </select>
              <button
                type="button"
                onClick={() => setSelectedOrders(new Set())}
                className="admin-clear-selection"
              >
                선택 해제
              </button>
            </div>
          )}
          <button type="button" onClick={fetchOrders} disabled={loading}>
            {loading ? '새로고침 중...' : '새로고침'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="admin-loading">
          <p>주문 목록을 불러오는 중입니다...</p>
        </div>
      ) : error ? (
        <div className="admin-error">
          <p>{error}</p>
          <button type="button" onClick={fetchOrders}>
            다시 시도
          </button>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="admin-empty">
          <p>{searchQuery ? '검색 결과가 없습니다.' : '주문 내역이 없습니다.'}</p>
        </div>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>
                  <input
                    type="checkbox"
                    checked={filteredOrders.length > 0 && selectedOrders.size === filteredOrders.length}
                    onChange={toggleSelectAll}
                    aria-label="전체 선택"
                  />
                </th>
                <th>주문 번호</th>
                <th>고객</th>
                <th>주문 상품</th>
                <th>결제 금액</th>
                <th>상태</th>
                <th>주문 일시</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id} className={selectedOrders.has(order.id) ? 'admin-row-selected' : ''}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedOrders.has(order.id)}
                      onChange={() => toggleOrderSelection(order.id)}
                      aria-label={`주문 ${order.id} 선택`}
                    />
                  </td>
                  <td>
                    <Link to={`/order/${order.id}`} className="admin-link">
                      {order.id}
                    </Link>
                  </td>
                  <td>{getCustomerName(order)}</td>
                  <td>
                    <div className="admin-order-items" title={getOrderItemsSummary(order)}>
                      {getOrderItemsSummary(order)}
                    </div>
                  </td>
                  <td>
                    {formatCurrency(order.pricing?.total || 0, order.pricing?.currency || 'KRW')}
                  </td>
                  <td>
                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      className="admin-status-select"
                      disabled={updatingOrderId === order.id}
                    >
                      <option value="pending">대기 중</option>
                      <option value="paid">결제 완료</option>
                      <option value="processing">처리 중</option>
                      <option value="shipped">배송 중</option>
                      <option value="completed">완료</option>
                      <option value="cancelled">취소됨</option>
                    </select>
                  </td>
                  <td>{formatDateTime(order.createdAt)}</td>
                  <td>
                    <div className="admin-action-buttons">
                      <Link to={`/order/${order.id}`} className="admin-link">
                        상세보기
                      </Link>
                      {order.status !== 'cancelled' && order.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => openCancelModal(order.id)}
                          className="admin-cancel-button"
                          disabled={updatingOrderId === order.id}
                        >
                          취소
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {searchQuery && (
            <div className="admin-search-info">
              <p>
                총 {filteredOrders.length}개의 주문이 검색되었습니다. (전체 {orders.length}개)
              </p>
            </div>
          )}
        </div>
      )}

      {/* 취소 모달 */}
      {cancelModalOpen && (
        <div className="admin-modal-overlay" onClick={() => setCancelModalOpen(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>주문 취소</h3>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setCancelModalOpen(false)}
                aria-label="닫기"
              >
                ×
              </button>
            </div>
            <div className="admin-modal-body">
              <p className="admin-modal-description">
                {cancelOrderId === 'bulk'
                  ? `선택한 ${selectedOrders.size}개의 주문을 취소하시겠습니까? 취소 사유를 입력해주세요.`
                  : '주문을 취소하시겠습니까? 취소 사유를 입력해주세요.'}
              </p>
              <div className="admin-form-field">
                <label htmlFor="cancel-reason">취소 사유 *</label>
                <select
                  id="cancel-reason"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="admin-form-input"
                >
                  <option value="customer_request">고객 요청</option>
                  <option value="out_of_stock">품절</option>
                  <option value="payment_failed">결제 실패</option>
                  <option value="duplicate_order">중복 주문</option>
                  <option value="fraudulent">부정 주문</option>
                  <option value="other">기타</option>
                </select>
              </div>
              <div className="admin-form-field">
                <label htmlFor="cancel-reason-detail">상세 사유</label>
                <textarea
                  id="cancel-reason-detail"
                  value={cancelReasonDetail}
                  onChange={(e) => setCancelReasonDetail(e.target.value)}
                  className="admin-form-input"
                  rows={3}
                  placeholder="취소 사유를 자세히 입력해주세요 (선택사항)"
                />
              </div>
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-modal-button admin-modal-button-secondary"
                onClick={() => setCancelModalOpen(false)}
              >
                닫기
              </button>
              <button
                type="button"
                className="admin-modal-button admin-modal-button-danger"
                onClick={handleCancelConfirm}
                disabled={updatingOrderId === 'bulk' || updatingOrderId === cancelOrderId}
              >
                {updatingOrderId === 'bulk' || updatingOrderId === cancelOrderId
                  ? '처리 중...'
                  : cancelOrderId === 'bulk'
                  ? `${selectedOrders.size}개 취소`
                  : '취소 확인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminOrders;


