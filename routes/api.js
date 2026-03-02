const express = require('express');
const router = express.Router();
const { getMissingStock, getSalesTrends } = require('../controllers/inventoryController');

// TRASY ENDPOINTÓW API
router.get('/missing-stock', getMissingStock);
router.get('/sales-trends', getSalesTrends);

module.exports = router;
