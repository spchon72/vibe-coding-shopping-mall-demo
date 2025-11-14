const express = require('express');
const router = express.Router();

// 기본 API 라우트
router.get('/', (req, res) => {
  res.json({ message: 'API is working!' });
});

router.use('/products', require('./products'));
router.use('/users', require('./users'));
router.use('/auth', require('./auth'));
router.use('/carts', require('./carts'));
router.use('/orders', require('./orders'));

module.exports = router;

