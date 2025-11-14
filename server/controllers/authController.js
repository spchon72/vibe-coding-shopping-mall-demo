const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// JWT 토큰 생성 함수
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// 로그인
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 필수 필드 검증 (개별적으로 체크)
    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: '이메일을 입력해주세요.',
        error: 'EMAIL_REQUIRED',
      });
    }

    if (!password || !password.trim()) {
      return res.status(400).json({
        success: false,
        message: '비밀번호를 입력해주세요.',
        error: 'PASSWORD_REQUIRED',
      });
    }

    // 이메일 형식 검증
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: '유효한 이메일 형식이 아닙니다.',
        error: 'INVALID_EMAIL_FORMAT',
      });
    }

    // 이메일로 사용자 찾기
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    // 보안을 위해 사용자 존재 여부와 비밀번호 오류를 구분하지 않음
    // (공격자가 이메일 존재 여부를 확인하지 못하도록)
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '이메일 또는 비밀번호가 올바르지 않습니다.',
        error: 'INVALID_CREDENTIALS',
      });
    }

    // 사용자 상태 확인
    if (user.status === 'inactive') {
      return res.status(403).json({
        success: false,
        message: '비활성화된 계정입니다. 관리자에게 문의해주세요.',
        error: 'ACCOUNT_INACTIVE',
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: '정지된 계정입니다. 관리자에게 문의해주세요.',
        error: 'ACCOUNT_SUSPENDED',
      });
    }

    // 비밀번호 확인
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: '이메일 또는 비밀번호가 올바르지 않습니다.',
        error: 'INVALID_CREDENTIALS',
      });
    }

    // JWT 토큰 생성
    const token = generateToken(user._id);

    // password 제외하고 응답
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(200).json({
      success: true,
      message: '로그인에 성공했습니다.',
      data: {
        user: userResponse,
        token,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: '로그인 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      error: 'INTERNAL_SERVER_ERROR',
    });
  }
};

// 현재 로그인한 사용자 정보 조회
const getMe = async (req, res) => {
  try {
    // 미들웨어에서 설정한 req.user 사용
    const user = await User.findById(req.user.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '사용자를 찾을 수 없습니다.',
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '사용자 정보 조회 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
};

module.exports = {
  login,
  getMe,
};

