// routes/admin.js
const express = require('express');
const router = express.Router();
const { getAllUsers, getGlobalStats, deleteUser } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.get('/users', protect, authorize('admin'), getAllUsers);
router.get('/stats', protect, authorize('admin'), getGlobalStats);
router.delete('/users/:id', protect, authorize('admin'), deleteUser);

module.exports = router;
