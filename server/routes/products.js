const express = require('express');
const router = express.Router();
const {
  getAllProducts,
  getProductBySku,
  createProduct,
  updateProduct,
  deleteProduct,
  checkSkuExists,
} = require('../controllers/productController');

// GET /api/products - 전체 상품 조회
router.get('/', getAllProducts);

// GET /api/products/sku/:sku - SKU 존재 여부 확인
router.get('/sku/:sku', checkSkuExists);

// GET /api/products/:sku - 단일 상품 조회
router.get('/:sku', getProductBySku);

// POST /api/products - 상품 생성
router.post('/', createProduct);

// PUT /api/products/:sku - 상품 수정
router.put('/:sku', updateProduct);

// DELETE /api/products/:sku - 상품 삭제
router.delete('/:sku', deleteProduct);

module.exports = router;

