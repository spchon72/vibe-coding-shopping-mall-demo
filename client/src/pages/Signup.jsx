import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './Signup.css';

const Signup = () => {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [agreements, setAgreements] = useState({
    all: false,
    terms: false,
    privacy: false,
    marketing: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // 에러 초기화
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleAgreementChange = (type) => {
    if (type === 'all') {
      const newValue = !agreements.all;
      setAgreements({
        all: newValue,
        terms: newValue,
        privacy: newValue,
        marketing: newValue,
      });
    } else {
      const newAgreements = {
        ...agreements,
        [type]: !agreements[type],
      };
      // 개별 체크박스가 모두 체크되면 전체 동의도 체크
      newAgreements.all =
        newAgreements.terms &&
        newAgreements.privacy &&
        newAgreements.marketing;
      setAgreements(newAgreements);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = '이름을 입력하세요.';
    }
    if (!formData.email.trim()) {
      newErrors.email = '이메일을 입력하세요.';
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      newErrors.email = '유효한 이메일 형식이 아닙니다.';
    }
    if (!formData.password) {
      newErrors.password = '비밀번호를 입력하세요.';
    } else if (
      !/^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(
        formData.password
      )
    ) {
      newErrors.password =
        '비밀번호는 8자 이상, 영문, 숫자, 특수문자를 포함해야 합니다.';
    }
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = '비밀번호 확인을 입력하세요.';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = '비밀번호가 일치하지 않습니다.';
    }
    if (!agreements.terms) {
      newErrors.terms = '이용약관에 동의해야 합니다.';
    }
    if (!agreements.privacy) {
      newErrors.privacy = '개인정보처리방침에 동의해야 합니다.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // 서버 컨트롤러에 맞춰 데이터 구성
      // 컨트롤러가 기대하는 필드: email(필수), name(필수), password(필수), user_type(선택, 기본값: 'customer'), address(선택)
      const userData = {
        name: formData.name.trim(), // 이름
        email: formData.email.trim().toLowerCase(), // 이메일 소문자 변환
        password: formData.password,
        user_type: 'customer', // 기본값 설정
        // address는 선택사항이므로 전송하지 않음 (undefined로 처리)
      };

      const response = await api.post('/users', userData);

      if (response.data.success) {
        // 성공 메시지와 함께 메인 페이지로 이동
        alert('회원가입이 완료되었습니다!');
        navigate('/');
      }
    } catch (error) {
      // 서버 에러 메시지 처리
      if (error.response?.data?.message) {
        // ValidationError나 중복 이메일 등 서버에서 보낸 메시지
        if (error.response.data.errors) {
          // 여러 에러 메시지가 있는 경우
          const errorMessages = Array.isArray(error.response.data.errors)
            ? error.response.data.errors.join('\n')
            : error.response.data.message;
          alert(errorMessages);
        } else {
          alert(error.response.data.message);
        }
      } else {
        alert('회원가입 중 오류가 발생했습니다. 다시 시도해주세요.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="signup-container">
      <div className="signup-content">
        <button
          type="button"
          className="back-button"
          onClick={() => navigate('/')}
        >
          ← 뒤로가기
        </button>
        <h1 className="signup-title">회원가입</h1>
        <p className="signup-subtitle">
          새로운 계정을 만들어 쇼핑을 시작하세요
        </p>

        <form onSubmit={handleSubmit} className="signup-form">
          {/* 이름 필드 */}
          <div className="form-group">
            <label htmlFor="name">이름</label>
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
                  d="M10 10C12.7614 10 15 7.76142 15 5C15 2.23858 12.7614 0 10 0C7.23858 0 5 2.23858 5 5C5 7.76142 7.23858 10 10 10Z"
                  fill="currentColor"
                />
                <path
                  d="M10 12C5.58172 12 2 14.6863 2 18V20H18V18C18 14.6863 14.4183 12 10 12Z"
                  fill="currentColor"
                />
              </svg>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="이름"
                className={errors.name ? 'error' : ''}
              />
            </div>
            {errors.name && (
              <span className="error-message">{errors.name}</span>
            )}
          </div>

          {/* 이메일 필드 */}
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
                value={formData.email}
                onChange={handleChange}
                placeholder="your@email.com"
                className={errors.email ? 'error' : ''}
              />
            </div>
            {errors.email && (
              <span className="error-message">{errors.email}</span>
            )}
          </div>

          {/* 비밀번호 필드 */}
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
                value={formData.password}
                onChange={handleChange}
                placeholder="비밀번호를 입력하세요"
                className={errors.password ? 'error' : ''}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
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
            <p className="password-hint">
              8자 이상, 영문, 숫자, 특수문자 포함
            </p>
            {errors.password && (
              <span className="error-message">{errors.password}</span>
            )}
          </div>

          {/* 비밀번호 확인 필드 */}
          <div className="form-group">
            <label htmlFor="confirmPassword">비밀번호 확인</label>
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
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="비밀번호를 다시 입력하세요"
                className={errors.confirmPassword ? 'error' : ''}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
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
            {errors.confirmPassword && (
              <span className="error-message">{errors.confirmPassword}</span>
            )}
          </div>

          {/* 동의 체크박스 */}
          <div className="agreement-section">
            <label className="agreement-item all-agreement">
              <input
                type="checkbox"
                checked={agreements.all}
                onChange={() => handleAgreementChange('all')}
              />
              <span>전체 동의</span>
            </label>

            <div className="agreement-list">
              <label className="agreement-item">
                <input
                  type="checkbox"
                  checked={agreements.terms}
                  onChange={() => handleAgreementChange('terms')}
                />
                <span>이용약관 동의 (필수)</span>
                <a href="#" className="view-link">
                  보기
                </a>
              </label>
              {errors.terms && (
                <span className="error-message">{errors.terms}</span>
              )}

              <label className="agreement-item">
                <input
                  type="checkbox"
                  checked={agreements.privacy}
                  onChange={() => handleAgreementChange('privacy')}
                />
                <span>개인정보처리방침 동의 (필수)</span>
                <a href="#" className="view-link">
                  보기
                </a>
              </label>
              {errors.privacy && (
                <span className="error-message">{errors.privacy}</span>
              )}

              <label className="agreement-item">
                <input
                  type="checkbox"
                  checked={agreements.marketing}
                  onChange={() => handleAgreementChange('marketing')}
                />
                <span>마케팅 정보 수신 동의 (선택)</span>
              </label>
            </div>
          </div>

          {/* 제출 버튼 */}
          <button
            type="submit"
            className="submit-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? '처리 중...' : '회원가입'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Signup;

