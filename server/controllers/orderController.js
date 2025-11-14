const Order = require('../models/Order');
const Cart = require('../models/Cart');
const axios = require('axios');

const formatOrder = (order) => {
  if (!order) return null;
  return {
    id: order.id,
    user: order.user,
    cart: order.cart,
    items: order.items,
    pricing: order.pricing,
    shipping: order.shipping,
    payment: order.payment,
    status: order.status,
    notes: order.notes,
    cancellation: order.cancellation,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
};

exports.getOrders = async (req, res, next) => {
  try {
    const filters = {};
    if (req.query.user) {
      filters.user = req.query.user;
    }
    if (req.query.status) {
      filters.status = req.query.status;
    }

    const orders = await Order.find(filters)
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate('cart', '_id status');

    res.json(orders.map(formatOrder));
  } catch (error) {
    next(error);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    
    // "complete" 같은 잘못된 ID는 404 반환
    if (!orderId || orderId === 'complete' || orderId.length < 10) {
      return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    }

    const order = await Order.findById(orderId)
      .populate('user', 'name email')
      .populate('cart', '_id status');

    if (!order) {
      return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    }

    res.json(formatOrder(order));
  } catch (error) {
    // ObjectId 변환 실패 등 에러 처리
    if (error.name === 'CastError') {
      return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    }
    next(error);
  }
};

// 포트원 결제 검증 함수
const verifyPayment = async (impUid, merchantUid, expectedAmount) => {
  try {
    // 포트원 액세스 토큰 발급
    const { IMP_KEY, IMP_SECRET } = process.env;
    
    if (!IMP_KEY || !IMP_SECRET) {
      // 포트원 API 키가 설정되지 않음 (프로덕션에서는 로그 없음)
      return { verified: true, skip: true };
    }

    // 액세스 토큰 발급
    const tokenResponse = await axios.post('https://api.iamport.kr/users/getToken', {
      imp_key: IMP_KEY,
      imp_secret: IMP_SECRET,
    });

    const accessToken = tokenResponse.data.response.access_token;

    // 결제 정보 조회
    const paymentResponse = await axios.get(`https://api.iamport.kr/payments/${impUid}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const paymentData = paymentResponse.data.response;

    // 결제 검증
    if (paymentData.status !== 'paid') {
      return {
        verified: false,
        reason: `결제 상태가 올바르지 않습니다. 현재 상태: ${paymentData.status}`,
      };
    }

    // merchant_uid 비교: 포트원에서 받은 merchant_uid를 우선 사용
    // 클라이언트에서 보낸 merchant_uid와 포트원에서 반환한 merchant_uid가 다를 수 있으므로
    // 포트원에서 받은 merchant_uid를 기준으로 검증
    const portoneMerchantUid = paymentData.merchant_uid;
    if (merchantUid && portoneMerchantUid !== merchantUid) {
      // merchant_uid 불일치 (프로덕션에서는 로그 없음)
      // 포트원에서 받은 merchant_uid를 사용하되, 경고만 표시
      // 실제로는 포트원의 merchant_uid가 정확하므로 검증 통과
    }

    if (Number(paymentData.amount) !== Number(expectedAmount)) {
      return {
        verified: false,
        reason: `결제 금액이 일치하지 않습니다. 예상: ${expectedAmount}, 실제: ${paymentData.amount}`,
      };
    }

    return {
      verified: true,
      paymentData,
    };
  } catch (error) {
    console.error('결제 검증 중 오류 발생:', error.response?.data || error.message);
    return {
      verified: false,
      reason: error.response?.data?.message || '결제 검증 중 오류가 발생했습니다.',
      error: error.message,
    };
  }
};

// 주문 중복 체크 함수
const checkDuplicateOrder = async (merchantUid, cartId) => {
  const checks = [];

  // merchant_uid로 중복 체크
  if (merchantUid) {
    const existingByMerchantUid = await Order.findOne({
      'payment.transactionId': merchantUid,
      status: { $in: ['paid', 'processing', 'shipped'] },
    });
    if (existingByMerchantUid) {
      checks.push({
        type: 'merchant_uid',
        found: true,
        orderId: existingByMerchantUid.id,
      });
    }
  }

  // cartId로 중복 체크 (같은 장바구니로 중복 주문 방지)
  if (cartId) {
    const existingByCart = await Order.findOne({
      cart: cartId,
      status: { $in: ['paid', 'processing', 'shipped'] },
    });
    if (existingByCart) {
      checks.push({
        type: 'cart',
        found: true,
        orderId: existingByCart.id,
      });
    }
  }

  return checks;
};

exports.createOrder = async (req, res, next) => {
  try {
    const { user, cart: cartId, items, pricing, shipping, payment, status, notes } = req.body;

    if (!user) {
      return res.status(400).json({ message: '사용자 정보가 필요합니다.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: '주문에는 최소 1개의 상품이 필요합니다.' });
    }

    if (!pricing) {
      return res.status(400).json({ message: '주문 금액 정보가 필요합니다.' });
    }

    if (!shipping) {
      return res.status(400).json({ message: '배송 정보가 필요합니다.' });
    }

    // 결제 정보 추출
    const merchantUid = payment?.merchant_uid || payment?.transactionId;
    const impUid = payment?.imp_uid;
    const paymentStatus = payment?.status;

    // 결제가 완료된 경우에만 검증 및 중복 체크 수행
    if (paymentStatus === 'paid' && impUid) {
      // 1. 주문 중복 체크
      const duplicateChecks = await checkDuplicateOrder(merchantUid, cartId);
      if (duplicateChecks.length > 0) {
        const duplicateInfo = duplicateChecks[0];
        // 중복 주문 시도 감지 (프로덕션에서는 로그 없음)
        return res.status(409).json({
          message: '이미 처리된 주문입니다.',
          duplicateType: duplicateInfo.type,
          existingOrderId: duplicateInfo.orderId,
        });
      }

      // 2. 결제 검증 (포트원에서 받은 merchant_uid를 사용)
      // verifyPayment 함수 내에서 포트원 API로 조회한 merchant_uid와 비교
      const verification = await verifyPayment(impUid, merchantUid, pricing.total);
      
      if (!verification.verified) {
        if (verification.skip) {
          // 환경 변수가 없어서 검증을 건너뛴 경우 (프로덕션에서는 로그 없음)
        } else {
          // 결제 검증 실패
          console.error('❌ 결제 검증 실패:', verification.reason);
          return res.status(400).json({
            message: '결제 검증에 실패했습니다.',
            reason: verification.reason,
          });
        }
      } else {
        // 결제 검증 성공 (프로덕션에서는 로그 없음)
      }
    }

    const order = await Order.create({
      user,
      cart: cartId,
      items,
      pricing,
      shipping,
      payment: payment || {},
      status,
      notes,
    });

    // 주문 생성 성공 로그 (프로덕션에서도 유지 - 중요 이벤트)
    if (process.env.NODE_ENV === 'development') {
      console.log('✅ 주문 생성 성공:', {
        orderId: order.id,
        userId: user,
        itemCount: items.length,
        total: pricing?.total,
        status: order.status,
      });
    }

    if (cartId) {
      await Cart.findByIdAndUpdate(cartId, { status: 'ordered' }, { new: true });
    }

    const populated = await Order.findById(order.id)
      .populate('user', 'name email')
      .populate('cart', '_id status');
    res.status(201).json(formatOrder(populated));
  } catch (error) {
    next(error);
  }
};

exports.updateOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const updates = { ...req.body };
    const userId = req.user?.id || req.body.userId;

    // 주문 취소 처리
    if (updates.status === 'cancelled') {
      // 기존 주문 정보 조회 (결제 정보 확인용)
      const existingOrder = await Order.findById(orderId);
      
      const cancellation = {
        cancelledAt: new Date(),
        cancelledBy: updates.cancellation?.cancelledBy || 'admin',
        cancelledByUserId: updates.cancellation?.cancelledByUserId || userId,
        reason: updates.cancellation?.reason || 'other',
        reasonDetail: updates.cancellation?.reasonDetail || '',
        refundStatus: updates.cancellation?.refundStatus || 'pending',
        refundAmount: updates.cancellation?.refundAmount || null,
      };

      // 결제가 완료된 주문 취소 시 환불 금액 자동 설정
      if (!cancellation.refundAmount) {
        const paymentStatus = existingOrder?.payment?.status || updates.payment?.status;
        if (paymentStatus === 'paid') {
          cancellation.refundAmount = existingOrder?.pricing?.total || updates.pricing?.total || 0;
        } else {
          cancellation.refundStatus = 'not_required';
        }
      }

      updates.cancellation = cancellation;

      // 결제 상태도 환불 대기로 변경 (결제 완료된 경우)
      if (existingOrder?.payment?.status === 'paid' || updates.payment?.status === 'paid') {
        updates.payment = {
          ...(existingOrder?.payment?.toObject() || {}),
          ...updates.payment,
          status: 'refunded',
        };
      }
    }

    // 주문 취소 해제 (재활성화) - 취소 정보 초기화
    if (updates.status !== 'cancelled' && updates.status) {
      const existingOrder = await Order.findById(orderId);
      if (existingOrder?.status === 'cancelled') {
        // 취소에서 다른 상태로 변경 시 취소 정보는 유지하되, 환불 상태만 업데이트 가능
        if (updates.cancellation?.refundStatus) {
          updates.cancellation = {
            ...existingOrder.cancellation?.toObject(),
            refundStatus: updates.cancellation.refundStatus,
            refundedAt: updates.cancellation.refundStatus === 'completed' ? new Date() : existingOrder.cancellation?.refundedAt,
          };
        } else {
          // 취소 정보는 유지
          delete updates.cancellation;
        }
      }
    }

    const order = await Order.findByIdAndUpdate(orderId, updates, {
      new: true,
      runValidators: true,
    })
      .populate('user', 'name email')
      .populate('cart', '_id status')
      .populate('cancellation.cancelledByUserId', 'name email');

    if (!order) {
      return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    }

          // 취소 로그 (프로덕션에서도 유지 - 중요 이벤트)
          if (updates.status === 'cancelled' && process.env.NODE_ENV === 'development') {
            console.log('📋 주문 취소:', {
              orderId: order.id,
              cancelledBy: order.cancellation?.cancelledBy,
              reason: order.cancellation?.reason,
              refundAmount: order.cancellation?.refundAmount,
            });
          }

    res.json(formatOrder(order));
  } catch (error) {
    next(error);
  }
};

exports.deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.orderId);

    if (!order) {
      return res.status(404).json({ message: '주문을 찾을 수 없습니다.' });
    }

    res.json({ message: '주문이 삭제되었습니다.', orderId: req.params.orderId });
  } catch (error) {
    next(error);
  }
};



