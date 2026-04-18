const express = require('express');
const router = express.Router();
const encodeController = require('../controllers/encodeController');

router.post('/multiple', encodeController.encodeMultiple);

module.exports = router;
