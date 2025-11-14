const express = require('express');
const router = express.Router();
const {
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  deleteOrder,
} = require('../controllers/orderController');

// GET /api/orders - 주문 목록
router.get('/', getOrders);

// GET /api/orders/:orderId - 단일 주문 조회
router.get('/:orderId', getOrderById);

// POST /api/orders - 주문 생성
router.post('/', createOrder);

// PUT /api/orders/:orderId - 주문 수정
router.put('/:orderId', updateOrder);

// DELETE /api/orders/:orderId - 주문 삭제
router.delete('/:orderId', deleteOrder);

module.exports = router;


