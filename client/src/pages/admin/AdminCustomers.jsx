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

const getStatusLabel = (status) => {
  const statusMap = {
    active: '활성',
    inactive: '비활성',
    suspended: '정지',
  };
  return statusMap[status] || status;
};

const getStatusClass = (status) => {
  const classMap = {
    active: 'admin-status-success',
    inactive: 'admin-status-warning',
    suspended: 'admin-status-danger',
  };
  return classMap[status] || 'admin-status-warning';
};

const AdminCustomers = () => {
  const [authInfo, setAuthInfo] = useState(loadAuthInfo());
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [userTypeFilter, setUserTypeFilter] = useState('customer'); // customer, admin, all
  const [updatingCustomerId, setUpdatingCustomerId] = useState(null);

  useEffect(() => {
    const updateAuthInfo = () => setAuthInfo(loadAuthInfo());
    updateAuthInfo();
    window.addEventListener('storage', updateAuthInfo);
    return () => {
      window.removeEventListener('storage', updateAuthInfo);
    };
  }, []);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      // 사용자 타입 필터
      const params = new URLSearchParams();
      if (userTypeFilter !== 'all') {
        params.append('user_type', userTypeFilter);
      }
      if (statusFilter !== 'all') {
        params.append('status', statusFilter);
      }
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }

      const response = await api.get(`/users?${params.toString()}`, { headers });
      const customersData = Array.isArray(response.data?.data) ? response.data.data : [];
      setCustomers(customersData);
    } catch (err) {
      console.error('Failed to load customers:', err);
      setError(err.response?.data?.message || '고객 목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, [authInfo.token, statusFilter, searchQuery, userTypeFilter]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // 고객 상태 변경
  const handleStatusChange = async (customerId, newStatus) => {
    setUpdatingCustomerId(customerId);
    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      const response = await api.put(
        `/users/${customerId}`,
        { status: newStatus },
        { headers }
      );

      // 고객 목록 업데이트
      setCustomers((prevCustomers) =>
        prevCustomers.map((customer) => (customer.id === customerId ? response.data.data : customer))
      );
    } catch (err) {
      console.error('Failed to update customer status:', err);
      alert(err.response?.data?.message || '고객 상태 변경에 실패했습니다.');
    } finally {
      setUpdatingCustomerId(null);
    }
  };

  // 고객 삭제/비활성화
  const handleDeleteCustomer = async (customerId, customerName) => {
    if (!confirm(`고객 "${customerName}"을(를) 삭제하시겠습니까?\n\n주문 이력이 있는 고객은 삭제되지 않고 비활성화됩니다.`)) {
      return;
    }

    setUpdatingCustomerId(customerId);
    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      await api.delete(`/users/${customerId}`, { headers });

      // 고객 목록 새로고침
      await fetchCustomers();
    } catch (err) {
      console.error('Failed to delete customer:', err);
      const message = err.response?.data?.message || '고객 삭제에 실패했습니다.';
      alert(message);
    } finally {
      setUpdatingCustomerId(null);
    }
  };

  // 통계 계산
  const statistics = useMemo(() => {
    const stats = {
      total: customers.length,
      active: 0,
      inactive: 0,
      suspended: 0,
      totalRevenue: 0,
      totalOrders: 0,
    };

    customers.forEach((customer) => {
      if (customer.status === 'active') stats.active++;
      else if (customer.status === 'inactive') stats.inactive++;
      else if (customer.status === 'suspended') stats.suspended++;

      stats.totalRevenue += customer.totalSpent || 0;
      stats.totalOrders += customer.orders || 0;
    });

    return stats;
  }, [customers]);

  return (
    <AdminLayout title="Customers" description="Manage shopper profiles, order history, and account status.">
      {/* 통계 요약 */}
      <div className="admin-orders-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-label">전체 고객</div>
          <div className="admin-stat-value">{statistics.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">활성 고객</div>
          <div className="admin-stat-value">{statistics.active}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">총 매출</div>
          <div className="admin-stat-value">{formatCurrency(statistics.totalRevenue, 'KRW')}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">총 주문 수</div>
          <div className="admin-stat-value">{statistics.totalOrders}</div>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-toolbar-left">
          <input
            type="search"
            placeholder="고객명, 이메일 검색..."
            aria-label="고객 검색"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            value={userTypeFilter}
            onChange={(e) => setUserTypeFilter(e.target.value)}
            className="admin-filter-select"
          >
            <option value="customer">고객만</option>
            <option value="admin">관리자만</option>
            <option value="all">모든 사용자</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="admin-filter-select"
          >
            <option value="all">전체 상태</option>
            <option value="active">활성</option>
            <option value="inactive">비활성</option>
            <option value="suspended">정지</option>
          </select>
        </div>
        <div className="admin-toolbar-right">
          <button type="button" onClick={fetchCustomers} disabled={loading}>
            {loading ? '새로고침 중...' : '새로고침'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="admin-loading">
          <p>고객 목록을 불러오는 중입니다...</p>
        </div>
      ) : error ? (
        <div className="admin-error">
          <p>{error}</p>
          <button type="button" onClick={fetchCustomers}>
            다시 시도
          </button>
        </div>
      ) : customers.length === 0 ? (
        <div className="admin-empty">
          <p>{searchQuery ? '검색 결과가 없습니다.' : '고객이 없습니다.'}</p>
        </div>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>이름</th>
                <th>이메일</th>
                <th>유형</th>
                <th>주소</th>
                <th>주문 수</th>
                <th>총 구매 금액</th>
                <th>상태</th>
                <th>가입일</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.email}</td>
                  <td>
                    <span
                      className={`admin-badge ${
                        customer.user_type === 'admin' ? 'admin-badge-admin' : 'admin-badge-customer'
                      }`}
                    >
                      {customer.user_type === 'admin' ? '관리자' : '고객'}
                    </span>
                  </td>
                  <td>{customer.address || '-'}</td>
                  <td>{customer.orders || 0}개</td>
                  <td>{formatCurrency(customer.totalSpent || 0, customer.currency || 'KRW')}</td>
                  <td>
                    <select
                      value={customer.status || 'active'}
                      onChange={(e) => handleStatusChange(customer.id, e.target.value)}
                      className="admin-status-select"
                      disabled={updatingCustomerId === customer.id}
                    >
                      <option value="active">활성</option>
                      <option value="inactive">비활성</option>
                      <option value="suspended">정지</option>
                    </select>
                  </td>
                  <td>{formatDate(customer.createdAt)}</td>
                  <td>
                    <div className="admin-action-buttons">
                      <Link
                        to={`/orders?user=${customer.id}`}
                        className="admin-link"
                        title="주문 내역 보기"
                      >
                        주문보기
                      </Link>
                      {customer.user_type === 'customer' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomer(customer.id, customer.name)}
                          className="admin-cancel-button"
                          disabled={updatingCustomerId === customer.id || (customer.orders && customer.orders > 0)}
                          title={
                            customer.orders && customer.orders > 0
                              ? '주문 이력이 있어 삭제할 수 없습니다. 비활성화만 가능합니다.'
                              : '고객 삭제/비활성화'
                          }
                        >
                          삭제
                        </button>
                      )}
                      {customer.user_type === 'admin' && (
                        <Link
                          to="/admin/admins"
                          className="admin-link"
                          title="관리자 페이지에서 관리"
                        >
                          관리
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminCustomers;



