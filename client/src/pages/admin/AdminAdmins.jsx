import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import api from '../../services/api';
import { loadAuthInfo } from '../../utils/authStorage';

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

const AdminAdmins = () => {
  const [authInfo, setAuthInfo] = useState(loadAuthInfo());
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingAdminId, setUpdatingAdminId] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newAdmin, setNewAdmin] = useState({
    name: '',
    email: '',
    password: '',
    user_type: 'admin',
  });

  useEffect(() => {
    const updateAuthInfo = () => setAuthInfo(loadAuthInfo());
    updateAuthInfo();
    window.addEventListener('storage', updateAuthInfo);
    return () => {
      window.removeEventListener('storage', updateAuthInfo);
    };
  }, []);

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      // 관리자만 조회
      const params = new URLSearchParams({ user_type: 'admin' });
      if (statusFilter !== 'all') {
        params.append('status', statusFilter);
      }
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }

      const response = await api.get(`/users?${params.toString()}`, { headers });
      const adminsData = Array.isArray(response.data?.data) ? response.data.data : [];
      setAdmins(adminsData);
    } catch (err) {
      console.error('Failed to load admins:', err);
      setError(err.response?.data?.message || '관리자 목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, [authInfo.token, statusFilter, searchQuery]);

  useEffect(() => {
    fetchAdmins();
  }, [fetchAdmins]);

  // 관리자 상태 변경
  const handleStatusChange = async (adminId, newStatus) => {
    setUpdatingAdminId(adminId);
    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      const response = await api.put(`/users/${adminId}`, { status: newStatus }, { headers });

      setAdmins((prevAdmins) =>
        prevAdmins.map((admin) => (admin.id === adminId ? response.data.data : admin))
      );
    } catch (err) {
      console.error('Failed to update admin status:', err);
      alert(err.response?.data?.message || '관리자 상태 변경에 실패했습니다.');
    } finally {
      setUpdatingAdminId(null);
    }
  };

  // 관리자 추가
  const handleAddAdmin = async () => {
    if (!newAdmin.name || !newAdmin.email || !newAdmin.password) {
      alert('이름, 이메일, 비밀번호를 모두 입력해주세요.');
      return;
    }

    if (newAdmin.password.length < 6) {
      alert('비밀번호는 최소 6자 이상이어야 합니다.');
      return;
    }

    setUpdatingAdminId('new');
    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      await api.post('/users', newAdmin, { headers });

      setAddModalOpen(false);
      setNewAdmin({ name: '', email: '', password: '', user_type: 'admin' });
      await fetchAdmins();
    } catch (err) {
      console.error('Failed to add admin:', err);
      alert(err.response?.data?.message || '관리자 추가에 실패했습니다.');
    } finally {
      setUpdatingAdminId(null);
    }
  };

  // 관리자 삭제/비활성화
  const handleDeleteAdmin = async (adminId, adminName, currentUserId) => {
    // 자기 자신은 삭제 불가
    if (adminId === currentUserId) {
      alert('자기 자신은 삭제할 수 없습니다.');
      return;
    }

    if (!confirm(`관리자 "${adminName}"을(를) 삭제하시겠습니까?`)) {
      return;
    }

    setUpdatingAdminId(adminId);
    try {
      const headers = authInfo.token
        ? {
            Authorization: `Bearer ${authInfo.token}`,
          }
        : undefined;

      await api.delete(`/users/${adminId}`, { headers });
      await fetchAdmins();
    } catch (err) {
      console.error('Failed to delete admin:', err);
      alert(err.response?.data?.message || '관리자 삭제에 실패했습니다.');
    } finally {
      setUpdatingAdminId(null);
    }
  };

  // 통계 계산
  const statistics = useMemo(() => {
    const stats = {
      total: admins.length,
      active: 0,
      inactive: 0,
      suspended: 0,
    };

    admins.forEach((admin) => {
      if (admin.status === 'active') stats.active++;
      else if (admin.status === 'inactive') stats.inactive++;
      else if (admin.status === 'suspended') stats.suspended++;
    });

    return stats;
  }, [admins]);

  const currentUserId = authInfo.user?._id || authInfo.user?.id;

  return (
    <AdminLayout
      title="Admins"
      description="Control administrator roles, privileges, and invitations."
    >
      {/* 통계 요약 */}
      <div className="admin-orders-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-label">전체 관리자</div>
          <div className="admin-stat-value">{statistics.total}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">활성 관리자</div>
          <div className="admin-stat-value">{statistics.active}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">비활성 관리자</div>
          <div className="admin-stat-value">{statistics.inactive}</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-label">정지된 관리자</div>
          <div className="admin-stat-value">{statistics.suspended}</div>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-toolbar-left">
          <input
            type="search"
            placeholder="관리자명, 이메일 검색..."
            aria-label="관리자 검색"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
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
          <button type="button" onClick={() => setAddModalOpen(true)}>
            관리자 추가
          </button>
          <button type="button" onClick={fetchAdmins} disabled={loading}>
            {loading ? '새로고침 중...' : '새로고침'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="admin-loading">
          <p>관리자 목록을 불러오는 중입니다...</p>
        </div>
      ) : error ? (
        <div className="admin-error">
          <p>{error}</p>
          <button type="button" onClick={fetchAdmins}>
            다시 시도
          </button>
        </div>
      ) : admins.length === 0 ? (
        <div className="admin-empty">
          <p>{searchQuery ? '검색 결과가 없습니다.' : '관리자가 없습니다.'}</p>
        </div>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>이름</th>
                <th>이메일</th>
                <th>주문 수</th>
                <th>상태</th>
                <th>가입일</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((admin) => (
                <tr key={admin.id}>
                  <td>{admin.name}</td>
                  <td>{admin.email}</td>
                  <td>
                    {admin.orders > 0 ? (
                      <Link to={`/orders?user=${admin.id}`} className="admin-link">
                        {admin.orders}개
                      </Link>
                    ) : (
                      '0개'
                    )}
                  </td>
                  <td>
                    <select
                      value={admin.status || 'active'}
                      onChange={(e) => handleStatusChange(admin.id, e.target.value)}
                      className="admin-status-select"
                      disabled={updatingAdminId === admin.id || admin.id === currentUserId}
                    >
                      <option value="active">활성</option>
                      <option value="inactive">비활성</option>
                      <option value="suspended">정지</option>
                    </select>
                  </td>
                  <td>{formatDate(admin.createdAt)}</td>
                  <td>
                    <div className="admin-action-buttons">
                      <Link
                        to={`/orders?user=${admin.id}`}
                        className="admin-link"
                        title="주문 내역 보기"
                      >
                        주문보기
                      </Link>
                      {admin.id !== currentUserId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAdmin(admin.id, admin.name, currentUserId)}
                          className="admin-cancel-button"
                          disabled={updatingAdminId === admin.id}
                          title="관리자 삭제/비활성화"
                        >
                          삭제
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 관리자 추가 모달 */}
      {addModalOpen && (
        <div className="admin-modal-overlay" onClick={() => setAddModalOpen(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>관리자 추가</h3>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setAddModalOpen(false)}
                aria-label="닫기"
              >
                ×
              </button>
            </div>
            <div className="admin-modal-body">
              <div className="admin-form-field">
                <label htmlFor="admin-name">이름 *</label>
                <input
                  id="admin-name"
                  type="text"
                  value={newAdmin.name}
                  onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
                  className="admin-form-input"
                  placeholder="관리자 이름"
                />
              </div>
              <div className="admin-form-field">
                <label htmlFor="admin-email">이메일 *</label>
                <input
                  id="admin-email"
                  type="email"
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                  className="admin-form-input"
                  placeholder="admin@example.com"
                />
              </div>
              <div className="admin-form-field">
                <label htmlFor="admin-password">비밀번호 *</label>
                <input
                  id="admin-password"
                  type="password"
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                  className="admin-form-input"
                  placeholder="최소 6자 이상"
                />
              </div>
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-modal-button admin-modal-button-secondary"
                onClick={() => {
                  setAddModalOpen(false);
                  setNewAdmin({ name: '', email: '', password: '', user_type: 'admin' });
                }}
              >
                닫기
              </button>
              <button
                type="button"
                className="admin-modal-button admin-modal-button-danger"
                onClick={handleAddAdmin}
                disabled={updatingAdminId === 'new'}
              >
                {updatingAdminId === 'new' ? '추가 중...' : '추가'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminAdmins;



