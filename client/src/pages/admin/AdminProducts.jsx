import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import { ALLOWED_CATEGORIES } from '../../services/productService';
import api from '../../services/api';

const DEFAULT_FILTERS = {
  search: '',
  category: 'all',
  sort: 'newest',
};

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const limit = 2;

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      const response = await api.get(`/products?${params.toString()}`);
      setProducts(response.data?.items || response.data || []);
      setMeta({
        total: response.data?.total ?? (response.data?.items?.length || 0),
        totalPages: response.data?.totalPages ?? 1,
      });
    } catch (err) {
      console.error('Failed to load products:', err);
      setError('상품 목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((product) => {
        const matchesSearch =
          filters.search.trim() === '' ||
          product.name.toLowerCase().includes(filters.search.toLowerCase()) ||
          product.sku.toLowerCase().includes(filters.search.toLowerCase());

        const matchesCategory =
          filters.category === 'all' ? true : product.category === filters.category;

        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        if (filters.sort === 'newest') {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        if (filters.sort === 'price-asc') {
          return a.price - b.price;
        }
        if (filters.sort === 'price-desc') {
          return b.price - a.price;
        }
        return 0;
      });
  }, [products, filters]);

  const handleDelete = async (sku) => {
    if (!window.confirm('이 상품을 삭제하시겠습니까?')) {
      return;
    }
    try {
      await api.delete(`/products/${encodeURIComponent(sku)}`);
      fetchProducts();
    } catch (err) {
      console.error('Failed to delete product:', err);
      setError('상품 삭제에 실패했습니다.');
    }
  };

  return (
    <AdminLayout
      title="Products"
      description="Manage catalog items, pricing, and stock levels."
    >
      <div className="admin-toolbar">
        <input
          type="search"
          placeholder="Search by SKU or name..."
          aria-label="제품 검색"
          value={filters.search}
          onChange={(event) => {
            setFilters((prev) => ({ ...prev, search: event.target.value }));
            setPage(1);
          }}
        />
        <select
          value={filters.category}
          onChange={(event) => {
            setFilters((prev) => ({ ...prev, category: event.target.value }));
            setPage(1);
          }}
        >
          <option value="all">전체 카테고리</option>
          {ALLOWED_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <select
          value={filters.sort}
          onChange={(event) => {
            setFilters((prev) => ({ ...prev, sort: event.target.value }));
            setPage(1);
          }}
        >
          <option value="newest">최신 등록순</option>
          <option value="price-asc">가격 낮은순</option>
          <option value="price-desc">가격 높은순</option>
        </select>
        <div className="admin-toolbar-actions">
          <Link to="/admin/products/new" className="admin-toolbar-button primary">
            Add Product
          </Link>
        </div>
      </div>

      {error && (
        <div className="admin-list-item" style={{ color: '#b91c1c', backgroundColor: '#fee2e2' }}>
          {error}
        </div>
      )}

      {loading ? (
        <p>상품을 불러오는 중입니다...</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>SKU</th>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((product) => (
              <tr key={product.sku}>
                <td>
                  <div className="admin-product-thumb">
                    <img src={product.image} alt={product.name} loading="lazy" />
                  </div>
                </td>
                <td>{product.sku}</td>
                <td>
                  <Link
                    to={`/product/${encodeURIComponent(product.sku)}`}
                    className="admin-product-link"
                  >
                    {product.name}
                  </Link>
                </td>
                <td>{product.category}</td>
                <td>
                  {product.price.toLocaleString(undefined, {
                    style: 'currency',
                    currency: 'KRW',
                  })}
                </td>
                <td>{new Date(product.updatedAt).toLocaleDateString()}</td>
                <td>
                  <div className="admin-actions">
                    <button
                      type="button"
                      className="admin-action-button"
                      aria-label={`Edit ${product.name}`}
                      onClick={() =>
                        navigate(`/admin/products/${encodeURIComponent(product.sku)}/edit`)
                      }
                    >
                      ✏️
                    </button>
                    <button
                      type="button"
                      className="admin-action-button"
                      aria-label={`Delete ${product.name}`}
                      onClick={() => handleDelete(product.sku)}
                    >
                      🗑
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {meta.totalPages > 1 && (
        <div className="admin-pagination">
          <button
            type="button"
            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            disabled={page === 1}
          >
            이전
          </button>
          <span>
            {page} / {meta.totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((prev) => Math.min(prev + 1, meta.totalPages))}
            disabled={page === meta.totalPages}
          >
            다음
          </button>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminProducts;
