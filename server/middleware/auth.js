const jwt = require('jsonwebtoken');
const User = require('../models/User');

// JWT 토큰 검증 미들웨어
const protect = async (req, res, next) => {
  try {
    let token;

    // 요청 헤더에서 토큰 추출
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // 토큰이 없는 경우
    if (!token) {
      return res.status(401).json({
        success: false,
        message: '인증이 필요합니다. 로그인해주세요.',
      });
    }

    try {
      // 토큰 검증
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');

      // 토큰에서 사용자 ID 추출하여 사용자 정보 조회
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: '사용자를 찾을 수 없습니다.',
        });
      }

      // 사용자 상태 확인 (비활성화 또는 정지된 계정은 접근 불가)
      if (req.user.status === 'inactive') {
        return res.status(403).json({
          success: false,
          message: '비활성화된 계정입니다. 관리자에게 문의해주세요.',
          error: 'ACCOUNT_INACTIVE',
        });
      }

      if (req.user.status === 'suspended') {
        return res.status(403).json({
          success: false,
          message: '정지된 계정입니다. 관리자에게 문의해주세요.',
          error: 'ACCOUNT_SUSPENDED',
        });
      }

      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: '유효하지 않은 토큰입니다.',
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '인증 처리 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
};

module.exports = {
  protect,
};




