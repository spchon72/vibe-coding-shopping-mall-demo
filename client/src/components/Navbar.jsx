import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const formatCartCount = (count) => {
  if (!Number.isFinite(count) || count <= 0) {
    return '0';
  }

  if (count > 99) {
    return '99+';
  }

  return String(count);
};

const Navbar = ({ isLoggedIn, isAdmin, displayName, onLogout, cartCount }) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  // 외부 클릭 시 드롭다운 닫기
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    };

    if (isUserMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isUserMenuOpen]);
  return (
    <header className="home-navbar">
      <div className="home-navbar-left">
        <span className="home-logo">ZARA</span>
        <nav className="home-nav-links">
          <a href="#new">NEW</a>
          <a href="#women">WOMAN</a>
          <a href="#men">MAN</a>
          <a href="#collection">COLLECTION</a>
        </nav>
      </div>

      <div className="home-navbar-right">
        <button type="button" className="home-icon-button" aria-label="검색">
          <span aria-hidden="true">🔍</span>
        </button>
        <Link
          to="/cart"
          className="home-icon-button home-cart-button"
          aria-label={`장바구니 ${formatCartCount(cartCount)}개`}
        >
          <span aria-hidden="true">🛍</span>
          <span className="home-cart-count" aria-live="polite">
            {formatCartCount(cartCount)}
          </span>
        </Link>
        <div className="home-divider" />
        {isLoggedIn ? (
          isAdmin ? (
            <div className="home-admin-menu-container" ref={userMenuRef}>
              <button
                type="button"
                className="home-admin-button"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                title="관리자 메뉴 열기"
                aria-expanded={isUserMenuOpen}
                aria-haspopup="true"
              >
                <span className="home-admin-label">ADMIN</span>
                <span className="home-user-icon" aria-hidden="true">
                  {isUserMenuOpen ? '▲' : '▼'}
                </span>
              </button>
              {isUserMenuOpen && (
                <div className="home-user-menu">
                  <div className="home-user-menu-header">
                    <span className="home-user-menu-name">{displayName}님</span>
                    <span className="home-user-menu-subtitle">관리자</span>
                  </div>
                  <div className="home-user-menu-divider" />
                  <Link
                    to="/admin"
                    className="home-user-menu-item"
                    onClick={() => setIsUserMenuOpen(false)}
                  >
                    <span className="home-user-menu-icon" aria-hidden="true">📊</span>
                    <span>관리자 대시보드</span>
                  </Link>
                  <Link
                    to="/orders"
                    className="home-user-menu-item"
                    onClick={() => setIsUserMenuOpen(false)}
                  >
                    <span className="home-user-menu-icon" aria-hidden="true">📦</span>
                    <span>주문 내역</span>
                  </Link>
                  <Link
                    to="/cart"
                    className="home-user-menu-item"
                    onClick={() => setIsUserMenuOpen(false)}
                  >
                    <span className="home-user-menu-icon" aria-hidden="true">🛍</span>
                    <span>장바구니</span>
                    {cartCount > 0 && (
                      <span className="home-user-menu-badge">{formatCartCount(cartCount)}</span>
                    )}
                  </Link>
                  <div className="home-user-menu-divider" />
                  <button
                    type="button"
                    className="home-user-menu-item home-user-menu-item-logout"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      onLogout();
                    }}
                  >
                    <span className="home-user-menu-icon" aria-hidden="true">🚪</span>
                    <span>로그아웃</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="home-user-menu-container" ref={userMenuRef}>
              <button
                type="button"
                className="home-user-button"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                title="사용자 메뉴 열기"
                aria-expanded={isUserMenuOpen}
                aria-haspopup="true"
              >
                <span className="home-user-greeting">{displayName}님</span>
                <span className="home-user-icon" aria-hidden="true">
                  {isUserMenuOpen ? '▲' : '▼'}
                </span>
              </button>
              {isUserMenuOpen && (
                <div className="home-user-menu">
                  <div className="home-user-menu-header">
                    <span className="home-user-menu-name">{displayName}님</span>
                    <span className="home-user-menu-subtitle">환영합니다</span>
                  </div>
                  <div className="home-user-menu-divider" />
                  <Link
                    to="/orders"
                    className="home-user-menu-item"
                    onClick={() => setIsUserMenuOpen(false)}
                  >
                    <span className="home-user-menu-icon" aria-hidden="true">📦</span>
                    <span>주문 내역</span>
                  </Link>
                  <Link
                    to="/cart"
                    className="home-user-menu-item"
                    onClick={() => setIsUserMenuOpen(false)}
                  >
                    <span className="home-user-menu-icon" aria-hidden="true">🛍</span>
                    <span>장바구니</span>
                    {cartCount > 0 && (
                      <span className="home-user-menu-badge">{formatCartCount(cartCount)}</span>
                    )}
                  </Link>
                  <div className="home-user-menu-divider" />
                  <button
                    type="button"
                    className="home-user-menu-item home-user-menu-item-logout"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      onLogout();
                    }}
                  >
                    <span className="home-user-menu-icon" aria-hidden="true">🚪</span>
                    <span>로그아웃</span>
                  </button>
                </div>
              )}
            </div>
          )
        ) : (
          <div className="home-auth-buttons">
            <Link to="/login" className="home-auth-link">
              SIGN IN
            </Link>
            <Link to="/signup" className="home-auth-link home-auth-primary">
              SIGN UP
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;


