/**
 * 이미지 URL 유효성 검사 및 디버깅 유틸리티
 */

const isDevelopment = process.env.NODE_ENV === 'development';

/**
 * 이미지 URL이 유효한지 확인
 * @param {string} url - 이미지 URL
 * @returns {boolean}
 */
export const isValidImageUrl = (url) => {
  if (!url || typeof url !== 'string') {
    if (isDevelopment) {
      console.warn('❌ 이미지 URL이 없거나 유효하지 않습니다:', url);
    }
    return false;
  }

  // URL 형식 검증
  try {
    const urlObj = new URL(url);
    const protocol = urlObj.protocol;
    
    if (protocol !== 'http:' && protocol !== 'https:') {
      if (isDevelopment) {
        console.warn('❌ 이미지 URL 프로토콜이 유효하지 않습니다:', protocol);
      }
      return false;
    }
  } catch (error) {
    if (isDevelopment) {
      console.warn('❌ 이미지 URL 형식이 올바르지 않습니다:', url, error);
    }
    return false;
  }

  return true;
};

/**
 * 이미지 로딩 에러 핸들링
 * @param {Event} event - 이미지 에러 이벤트
 * @param {string} fallbackUrl - 대체 이미지 URL
 * @returns {string|null}
 */
export const handleImageError = (event, fallbackUrl = null) => {
  const img = event.target;
  const originalSrc = img.src;
  
  // 프로덕션에서는 에러만 로깅
  if (isDevelopment) {
    console.error('❌ 이미지 로딩 실패:', {
      originalUrl: originalSrc,
      error: event.type,
      timestamp: new Date().toISOString(),
    });

    // 네트워크 에러 확인
    if (event.type === 'error') {
      console.error('이미지 로딩 에러 상세:', {
        url: originalSrc,
        status: img.naturalWidth === 0 ? '이미지 없음' : '로딩 실패',
        cors: 'CORS 문제일 수 있습니다',
      });
    }
  }

  // 대체 이미지가 있으면 사용
  if (fallbackUrl && img.src !== fallbackUrl) {
    if (isDevelopment) {
      console.log('🔄 대체 이미지로 전환:', fallbackUrl);
    }
    img.src = fallbackUrl;
    return fallbackUrl;
  }

  // 기본 플레이스홀더
  if (!img.src.includes('placeholder')) {
    if (isDevelopment) {
      console.log('🔄 플레이스홀더로 전환');
    }
    img.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="400"%3E%3Crect width="400" height="400" fill="%23f3f4f6"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%239ca3af" font-size="20"%3E이미지 없음%3C/text%3E%3C/svg%3E';
  }

  return null;
};

/**
 * 이미지 URL 디버깅 정보 출력 (개발 모드에서만)
 * @param {string} url - 이미지 URL
 */
export const debugImageUrl = (url) => {
  // 프로덕션에서는 디버깅 정보 출력하지 않음
  if (!isDevelopment) {
    return;
  }

  console.group('🔍 이미지 URL 디버깅');
  console.log('URL:', url);
  
  if (!url) {
    console.error('❌ URL이 비어있습니다');
    console.groupEnd();
    return;
  }

  try {
    const urlObj = new URL(url);
    console.log('✅ URL 파싱 성공');
    console.log('  - 프로토콜:', urlObj.protocol);
    console.log('  - 호스트:', urlObj.host);
    console.log('  - 경로:', urlObj.pathname);
    console.log('  - 전체 URL:', urlObj.href);
    
    // Cloudinary URL 확인
    if (urlObj.host.includes('cloudinary.com')) {
      console.log('✅ Cloudinary URL 감지');
      console.log('  - Cloudinary 계정:', urlObj.hostname.split('.')[0]);
      
      // 이미지 형식 확인
      const pathParts = urlObj.pathname.split('/');
      const uploadIndex = pathParts.indexOf('upload');
      if (uploadIndex !== -1) {
        console.log('  - 업로드 경로:', pathParts.slice(0, uploadIndex + 1).join('/'));
        console.log('  - 이미지 ID:', pathParts[pathParts.length - 1]);
      }
    }
  } catch (error) {
    console.error('❌ URL 파싱 실패:', error.message);
  }

  // 이미지 접근성 테스트 (비동기)
  const img = new Image();
  img.onload = () => {
    console.log('✅ 이미지 로딩 성공');
    console.log('  - 크기:', `${img.naturalWidth} × ${img.naturalHeight}`);
  };
  img.onerror = () => {
    console.error('❌ 이미지 로딩 실패');
    console.error('  - 가능한 원인:', [
      'URL이 잘못되었습니다',
      'CORS 정책에 의해 차단되었습니다',
      '이미지가 삭제되었습니다',
      '네트워크 연결 문제',
    ]);
  };
  img.src = url;

  console.groupEnd();
};

/**
 * Cloudinary URL 최적화
 * @param {string} url - Cloudinary URL
 * @param {Object} options - 최적화 옵션
 * @returns {string}
 */
export const optimizeCloudinaryUrl = (url, options = {}) => {
  if (!url || !url.includes('cloudinary.com')) {
    return url;
  }

  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/');
    const uploadIndex = pathParts.indexOf('upload');
    
    if (uploadIndex === -1) {
      return url;
    }

    // 기본 최적화 파라미터
    const defaultParams = {
      f_auto: 'auto', // 자동 포맷
      q_auto: 'auto', // 자동 품질
    };

    // 사용자 옵션 병합
    const params = { ...defaultParams, ...options };
    
    // 파라미터를 URL에 추가
    const paramString = Object.entries(params)
      .map(([key, value]) => `${key}_${value}`)
      .join(',');

    // upload 다음에 파라미터 삽입
    pathParts.splice(uploadIndex + 1, 0, paramString);
    urlObj.pathname = pathParts.join('/');

    return urlObj.href;
  } catch (error) {
    if (isDevelopment) {
      console.warn('Cloudinary URL 최적화 실패:', error);
    }
    return url;
  }
};

