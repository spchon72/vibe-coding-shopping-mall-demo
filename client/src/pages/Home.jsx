import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { clearAuthInfo, loadAuthInfo } from '../utils/authStorage';
import { CART_COUNT_EVENT, clearCartCount, loadCartCount, saveCartCount } from '../utils/cartStorage';
import { handleImageError, debugImageUrl, isValidImageUrl } from '../utils/imageUtils';
import Navbar from '../components/Navbar';
import './Home.css';

const Home = () => {
  const [authInfo, setAuthInfo] = useState({ token: null, user: null });
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ totalPages: 1, total: 0 });
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState(null);
  const [cartCount, setCartCount] = useState(() => loadCartCount());
  const limit = 6;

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
    } catch (error) {
      if (error.response?.status === 404) {
        setCartCount(0);
        saveCartCount(0);
      } else {
        console.error('Failed to load cart data:', error);
      }
    }
  }, [authInfo.token, isLoggedIn, userId]);

  useEffect(() => {
    fetchCartCount();
  }, [fetchCartCount]);

  const handleLogout = () => {
    clearAuthInfo();
    setAuthInfo({ token: null, user: null });
    setCartCount(0);
    clearCartCount();
    alert('로그아웃되었습니다.');
  };

  const fetchProducts = useCallback(
    async (targetPage = 1) => {
      setProductsLoading(true);
      setProductsError(null);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(limit),
        });
        const response = await api.get(`/products?${params.toString()}`);
        const items = response.data?.items || response.data || [];
        const total = response.data?.total ?? items.length;
        const totalPages = response.data?.totalPages ?? Math.max(Math.ceil(total / limit), 1);

        setProducts(items);
        setMeta({
          total,
          totalPages,
        });

        if (totalPages > 0 && targetPage > totalPages) {
          setPage(totalPages);
        }
      } catch (error) {
        console.error('Failed to load products:', error);
        setProductsError('상품 정보를 불러오지 못했습니다.');
      } finally {
        setProductsLoading(false);
      }
    },
    [limit]
  );

  useEffect(() => {
    fetchProducts(page);
  }, [fetchProducts, page]);

  return (
    <div className="home-page">
      <Navbar
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        displayName={displayName}
        onLogout={handleLogout}
        cartCount={cartCount}
      />

      <main>
        <section className="home-hero">
          <div className="home-hero-content">
            <p className="home-hero-kicker">New Collection</p>
            <h1 className="home-hero-title">Discover our latest designs</h1>
            <button type="button" className="home-hero-button">
              SHOP NOW
            </button>
          </div>
        </section>

        <section className="home-featured" id="featured">
          <div className="home-section-header">
            <h2>Featured</h2>
            <p>Carefully selected pieces for you</p>
          </div>

          {productsLoading ? (
            <p className="home-featured-status">상품을 불러오는 중입니다...</p>
          ) : productsError ? (
            <p className="home-featured-status home-featured-status-error">{productsError}</p>
          ) : products.length === 0 ? (
            <p className="home-featured-status">등록된 상품이 없습니다.</p>
          ) : (
            <>
              <div className="home-featured-grid">
                {products.map((product) => (
                  <Link
                    key={product.sku}
                    to={`/product/${encodeURIComponent(product.sku)}`}
                    className="home-product-card"
                  >
                    <div className="home-product-media">
                      {isValidImageUrl(product.image) ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          onError={(e) => {
                            handleImageError(e);
                            // 디버깅 모드에서만 상세 정보 출력
                            if (process.env.NODE_ENV === 'development') {
                              debugImageUrl(product.image);
                            }
                          }}
                          onLoad={() => {
                            // 이미지 로딩 성공 (프로덕션에서는 로그 없음)
                          }}
                        />
                      ) : (
                        <div className="home-product-image-placeholder">
                          <span>📦</span>
                        </div>
                      )}
                      <button type="button" className="home-product-favorite" aria-label="관심 상품">
                        <span aria-hidden="true">♡</span>
                      </button>
                    </div>
                    <div className="home-product-info">
                      <span className="home-product-category">{product.category}</span>
                      <h3>{product.name}</h3>
                      <div className="home-product-pricing">
                        <span className="home-product-price">
                          {product.price?.toLocaleString?.(undefined, {
                            style: 'currency',
                            currency: 'KRW',
                          }) ?? `₩${product.price?.toLocaleString?.() ?? product.price}`}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {meta.totalPages > 1 && (
                <div className="home-featured-pagination">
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
            </>
          )}
        </section>

        <section className="home-subscribe">
          <div className="home-subscribe-inner">
            <h2>Stay Updated</h2>
            <p>Subscribe to our newsletter for exclusive offers and early releases.</p>
            <form className="home-subscribe-form">
              <label htmlFor="subscribe-email" className="sr-only">
                이메일 주소 입력
              </label>
              <input
                id="subscribe-email"
                type="email"
                placeholder="Enter your email"
                aria-label="이메일 입력"
              />
              <button type="submit">SUBSCRIBE</button>
            </form>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer-columns">
          <div>
            <h4>ZARA</h4>
            <p>Minimalist fashion for the modern lifestyle.</p>
          </div>
          <div>
            <h5>ABOUT</h5>
            <ul>
              <li>
                <a href="#company">Company</a>
              </li>
              <li>
                <a href="#careers">Careers</a>
              </li>
              <li>
                <a href="#press">Press</a>
              </li>
            </ul>
          </div>
          <div>
            <h5>HELP</h5>
            <ul>
              <li>
                <a href="#faq">FAQ</a>
              </li>
              <li>
                <a href="#shipping">Shipping</a>
              </li>
              <li>
                <a href="#returns">Returns</a>
              </li>
            </ul>
          </div>
          <div>
            <h5>LEGAL</h5>
            <ul>
              <li>
                <a href="#privacy">Privacy</a>
              </li>
              <li>
                <a href="#terms">Terms</a>
              </li>
              <li>
                <a href="#cookies">Cookies</a>
              </li>
            </ul>
          </div>
        </div>
        <p className="home-footer-note">© {new Date().getFullYear()} ZARA. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Home;

