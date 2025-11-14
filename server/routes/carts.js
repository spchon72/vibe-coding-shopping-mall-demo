const express = require('express');
const router = express.Router();
const {
  getActiveCartByUser,
  getCartById,
  createCart,
  updateCart,
  deleteCart,
  removeCartItem,
  updateCartItem,
} = require('../controllers/cartController');

// GET /api/carts/user/:userId - 사용자 활성 장바구니 조회
router.get('/user/:userId', getActiveCartByUser);

// GET /api/carts/:cartId - 장바구니 단일 조회
router.get('/:cartId', getCartById);

// POST /api/carts - 장바구니 생성
router.post('/', createCart);

// PUT /api/carts/:cartId - 장바구니 업데이트
router.put('/:cartId', updateCart);

// DELETE /api/carts/:cartId - 장바구니 삭제
router.delete('/:cartId', deleteCart);

// DELETE /api/carts/:cartId/items - 장바구니 상품 제거
router.delete('/:cartId/items', removeCartItem);

// PATCH /api/carts/:cartId/items - 장바구니 상품 수량 변경
router.patch('/:cartId/items', updateCartItem);

module.exports = router;


