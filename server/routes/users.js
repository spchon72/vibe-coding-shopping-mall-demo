const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');

// GET /api/users - 모든 유저 조회
router.get('/', getAllUsers);

// GET /api/users/:id - 단일 유저 조회
router.get('/:id', getUserById);

// POST /api/users - 유저 생성
router.post('/', createUser);

// PUT /api/users/:id - 유저 수정
router.put('/:id', updateUser);

// DELETE /api/users/:id - 유저 삭제
router.delete('/:id', deleteUser);

module.exports = router;

