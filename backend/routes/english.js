const express = require('express');
const router = express.Router();
const englishController = require('../controllers/englishController');

router.post('/percentage', englishController.getPercentage);

module.exports = router;
