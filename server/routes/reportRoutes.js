const express = require('express');
const { getWorkforceReport } = require('../controllers/reportController');

const router = express.Router();

router.get('/', getWorkforceReport);

module.exports = router;
