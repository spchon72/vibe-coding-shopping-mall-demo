import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { clearAuthInfo, loadAuthInfo, saveAuthInfo } from '../utils/authStorage';
import { clearCartCount } from '../utils/cartStorage';
import './Login.css';

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authInfo, setAuthInfo] = useState({ token: null, user: null });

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
  const displayName = authInfo.user?.name || authInfo.user?.email || '사용자';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }

    if (generalError) {
      setGeneralError('');
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.email.trim()) {
      newErrors.email = '이메일을 입력해주세요.';
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      newErrors.email = '유효한 이메일 형식이 아닙니다.';
    }

    if (!formData.password.trim()) {
      newErrors.password = '비밀번호를 입력해주세요.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    setGeneralError('');

    try {
      const response = await api.post('/auth/login', {
        email: formData.email.trim(),
        password: formData.password,
      });

      if (response.data.success) {
        const { token, user } = response.data.data;

        saveAuthInfo({ token, user }, rememberMe);

        setAuthInfo({ token, user });
        alert('로그인에 성공했습니다.');
        navigate('/');
      }
    } catch (error) {
      const message =
        error.response?.data?.message || '로그인에 실패했습니다. 다시 시도해주세요.';
      setGeneralError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    clearAuthInfo();
    clearCartCount();
    setAuthInfo({ token: null, user: null });
    alert('로그아웃되었습니다.');
    navigate('/');
  };

  if (isLoggedIn) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h1 className="login-brand">CIDER</h1>
          <h2 className="login-title">이미 로그인되어 있습니다.</h2>
          <p className="login-subtitle">{displayName}님, 환영합니다!</p>

          <div className="login-logged-actions">
            <button
              type="button"
              className="login-button"
              onClick={() => navigate('/')}
            >
              메인 화면으로 이동
            </button>
            <button type="button" className="btn-logout" onClick={handleLogout}>
              로그아웃
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-brand">CIDER</h1>
        <h2 className="login-title">로그인</h2>
        <p className="login-subtitle">계정에 로그인하여 쇼핑을 시작하세요</p>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="email">이메일</label>
            <div className="input-wrapper">
              <svg
                className="input-icon"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M18 4H2C0.9 4 0 4.9 0 6V14C0 15.1 0.9 16 2 16H18C19.1 16 20 15.1 20 14V6C20 4.9 19.1 4 18 4ZM18 6L10 11L2 6H18ZM2 14V8L10 13L18 8V14H2Z"
                  fill="currentColor"
                />
              </svg>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={handleChange}
                className={errors.email ? 'error' : ''}
              />
            </div>
            {errors.email && <span className="error-message">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="password">비밀번호</label>
            <div className="input-wrapper">
              <svg
                className="input-icon"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15 8H14V6C14 3.24 11.76 1 9 1C6.24 1 4 3.24 4 6V8H3C2.45 8 2 8.45 2 9V17C2 17.55 2.45 18 3 18H15C15.55 18 16 17.55 16 17V9C16 8.45 15.55 8 15 8ZM9 13C8.45 13 8 12.55 8 12C8 11.45 8.45 11 9 11C9.55 11 10 11.45 10 12C10 12.55 9.55 13 9 13ZM12 8H6V6C6 4.35 7.35 3 9 3C10.65 3 12 4.35 12 6V8Z"
                  fill="currentColor"
                />
              </svg>
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                placeholder="비밀번호를 입력하세요"
                value={formData.password}
                onChange={handleChange}
                className={errors.password ? 'error' : ''}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
              >
                {showPassword ? (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M10 4C4.477 4 0 8.477 0 14C0 19.523 4.477 24 10 24C15.523 24 20 19.523 20 14C20 8.477 15.523 4 10 4ZM10 18C8.343 18 7 16.657 7 15C7 13.343 8.343 12 10 12C11.657 12 13 13.343 13 15C13 16.657 11.657 18 10 18Z"
                      fill="currentColor"
                    />
                  </svg>
                ) : (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M10 4C4.477 4 0 8.477 0 14C0 19.523 4.477 24 10 24C15.523 24 20 19.523 20 14C20 8.477 15.523 4 10 4ZM10 6C14.418 6 18 9.582 18 14C18 18.418 14.418 22 10 22C5.582 22 2 18.418 2 14C2 9.582 5.582 6 10 6ZM10 8C8.343 8 7 9.343 7 11C7 12.657 8.343 14 10 14C11.657 14 13 12.657 13 11C13 9.343 11.657 8 10 8Z"
                      fill="currentColor"
                    />
                  </svg>
                )}
              </button>
            </div>
            {errors.password && <span className="error-message">{errors.password}</span>}
          </div>

          <div className="login-options">
            <label className="remember-me">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>로그인 상태 유지</span>
            </label>
            <Link to="#" className="link-inline">
              비밀번호 찾기
            </Link>
          </div>

          {generalError && <div className="general-error">{generalError}</div>}

          <button type="submit" className="login-button" disabled={isSubmitting}>
            {isSubmitting ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <div className="divider">
          <span>또는</span>
        </div>

        <div className="social-buttons">
          <button type="button" className="social-button google">
            <span className="social-icon">G</span>
            Google로 로그인
          </button>
          <button type="button" className="social-button facebook">
            <span className="social-icon">f</span>
            Facebook으로 로그인
          </button>
          <button type="button" className="social-button apple">
            <span className="social-icon"></span>
            Apple로 로그인
          </button>
        </div>

        <p className="signup-prompt">
          아직 계정이 없으신가요?{' '}
          <Link to="/signup" className="link-inline">
            회원가입
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
