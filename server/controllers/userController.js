const User = require('../models/User');
const Order = require('../models/Order');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

// 모든 유저 조회 (고객 관리용 - 통계 포함)
const getAllUsers = async (req, res) => {
  try {
    const { user_type, status, search } = req.query;
    const filters = {};

    // 사용자 타입 필터 (all인 경우 필터 없음)
    if (user_type && user_type !== 'all') {
      filters.user_type = user_type;
    }

    // 상태 필터
    if (status) {
      filters.status = status;
    }

    // 검색 필터 (이메일, 이름)
    if (search) {
      filters.$or = [
        { email: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(filters).select('-password').sort({ createdAt: -1 });

    // 각 고객의 주문 통계 계산
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        // user._id는 이미 ObjectId이므로 그대로 사용
        const userId = user._id;
        
        // 주문 조회 (모든 상태 포함)
        const orders = await Order.find({ user: userId }).lean();
        
        const completedOrders = orders.filter((o) => o.status === 'completed');
        const totalSpent = completedOrders.reduce((sum, order) => sum + (order.pricing?.total || 0), 0);

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          address: user.address || '',
          user_type: user.user_type,
          status: user.status || 'active', // 기본값 'active'로 설정
          createdAt: user.createdAt,
          lastLoginAt: user.lastLoginAt,
          orders: orders.length, // 전체 주문 수 (취소 포함)
          completedOrders: completedOrders.length,
          totalSpent,
          currency: orders.length > 0 ? orders[0].pricing?.currency || 'KRW' : 'KRW',
        };
      })
    );

    res.status(200).json({
      success: true,
      count: usersWithStats.length,
      data: usersWithStats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '유저 조회 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
};

// 단일 유저 조회
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '유저를 찾을 수 없습니다.',
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '유저 조회 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
};

// 유저 생성
const createUser = async (req, res) => {
  try {
    const { email, name, password, user_type, address } = req.body;

    // 필수 필드 검증
    if (!email || !name || !password) {
      return res.status(400).json({
        success: false,
        message: '이메일, 이름, 비밀번호는 필수입니다.',
      });
    }

    // 비밀번호 최소 길이 검증
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: '비밀번호는 최소 6자 이상이어야 합니다.',
      });
    }

    // 이메일 중복 확인
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: '이미 존재하는 이메일입니다.',
      });
    }

    // 비밀번호 해싱
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // user_type이 제공되지 않으면 기본값 'customer' 사용
    const newUser = await User.create({
      email: email.toLowerCase().trim(),
      name: name.trim(),
      password: hashedPassword,
      user_type: user_type || 'customer',
      address: address ? address.trim() : undefined,
    });

    // password 제외하고 응답
    const userResponse = newUser.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: '유저가 성공적으로 생성되었습니다.',
      data: userResponse,
    });
  } catch (error) {
    // 중복 이메일 에러 처리 (이미 위에서 처리했지만 추가 안전장치)
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: '이미 존재하는 이메일입니다.',
      });
    }

    // 유효성 검사 에러 처리
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: '입력 데이터가 유효하지 않습니다.',
        errors: messages,
      });
    }

    res.status(500).json({
      success: false,
      message: '유저 생성 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
};

// 유저 수정
const updateUser = async (req, res) => {
  try {
    const { email, name, password, user_type, address } = req.body;
    const userId = req.params.id;

    // 기존 유저 정보 조회 (비활성화 상태 확인용)
    const existingUser = await User.findById(userId);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: '유저를 찾을 수 없습니다.',
      });
    }

    // 업데이트할 필드 구성
    const updateFields = {};
    if (email) updateFields.email = email.toLowerCase().trim();
    if (name) updateFields.name = name.trim();
    if (password) {
      // 비밀번호 최소 길이 검증
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: '비밀번호는 최소 6자 이상이어야 합니다.',
        });
      }
      // 비밀번호 해싱
      const saltRounds = 10;
      updateFields.password = await bcrypt.hash(password, saltRounds);
    }
    if (user_type) updateFields.user_type = user_type;
    if (address !== undefined) updateFields.address = address.trim();
    if (req.body.status) updateFields.status = req.body.status;
    
    // 비활성화 시 deactivatedAt 설정
    if (req.body.status === 'inactive' && !existingUser.deactivatedAt) {
      updateFields.deactivatedAt = new Date();
      updateFields.deactivationReason = req.body.deactivationReason || '관리자에 의해 비활성화됨';
    }
    
    // 활성화 시 deactivatedAt 초기화
    if (req.body.status === 'active' && existingUser.deactivatedAt) {
      updateFields.deactivatedAt = null;
      updateFields.deactivationReason = null;
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updateFields },
      {
        new: true, // 업데이트된 문서 반환
        runValidators: true, // 스키마 유효성 검사 실행
      }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '유저를 찾을 수 없습니다.',
      });
    }

    res.status(200).json({
      success: true,
      message: '유저가 성공적으로 수정되었습니다.',
      data: user,
    });
  } catch (error) {
    // 중복 이메일 에러 처리
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: '이미 존재하는 이메일입니다.',
      });
    }

    // 유효성 검사 에러 처리
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: '입력 데이터가 유효하지 않습니다.',
        errors: messages,
      });
    }

    res.status(500).json({
      success: false,
      message: '유저 수정 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
};

// 유저 삭제 (Soft Delete - 비활성화)
const deleteUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '유저를 찾을 수 없습니다.',
      });
    }

    // 주문 이력이 있는 고객은 삭제 불가 (비활성화만 가능)
    const orderCount = await Order.countDocuments({ user: userId });
    if (orderCount > 0) {
      // 주문이 있는 경우 비활성화
      const updatedUser = await User.findByIdAndUpdate(
        userId,
        {
          status: 'inactive',
          deactivatedAt: new Date(),
          deactivationReason: req.body.reason || '관리자에 의해 비활성화됨',
        },
        { new: true }
      ).select('-password');

      return res.status(200).json({
        success: true,
        message: '주문 이력이 있어 고객을 비활성화했습니다. (삭제 불가)',
        data: updatedUser,
      });
    }

    // 주문이 없는 경우에만 실제 삭제
    await User.findByIdAndDelete(userId);

    res.status(200).json({
      success: true,
      message: '유저가 성공적으로 삭제되었습니다.',
      data: {},
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '유저 삭제 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};

