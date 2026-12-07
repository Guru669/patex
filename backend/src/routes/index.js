const express = require('express');
const { requireOwner } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const auth = require('../controllers/authController');
const companies = require('../controllers/companyController');
const orders = require('../controllers/orderController');
const materials = require('../controllers/materialController');
const receipts = require('../controllers/receiptController');
const inventory = require('../controllers/inventoryController');
const workers = require('../controllers/workerController');
const stitching = require('../controllers/stitchingController');
const packing = require('../controllers/packingController');
const dispatches = require('../controllers/dispatchController');
const payments = require('../controllers/paymentController');
const dashboard = require('../controllers/dashboardController');
const reports = require('../controllers/reportController');
const settings = require('../controllers/settingsController');
const print = require('../controllers/printController');
const insights = require('../controllers/insightsController');

const router = express.Router();

router.get('/health', (_req, res) => res.json({ ok: true, name: 'PATEX API' }));
router.get('/auth/status', auth.status);
router.post('/auth/setup', auth.setup);
router.post('/auth/login', auth.login);
router.post('/auth/reset-password', auth.resetPassword);

router.use(requireOwner);
router.get('/auth/me', auth.me);
router.put('/auth/password', auth.changePassword);

router.get('/companies/locations', companies.locations);
router.get('/companies', companies.list);
router.post('/companies', companies.create);
router.get('/companies/:id', companies.get);
router.put('/companies/:id', companies.update);
router.delete('/companies/:id', companies.remove);
router.get('/companies/:id/summary', companies.summary);
router.get('/companies/:id/360', companies.view360);

router.get('/orders', orders.list);
router.post('/orders', upload.array('attachments', 8), orders.create);
router.get('/orders/:id', orders.get);
router.put('/orders/:id', upload.array('attachments', 8), orders.update);
router.delete('/orders/:id', orders.remove);
router.post('/orders/:id/status', orders.transition);
router.get('/orders/:id/print', print.orderSheet);
router.get('/orders/:id/share', orders.share);

router.get('/materials', materials.list);
router.post('/materials', materials.create);
router.put('/materials/:id', materials.update);
router.delete('/materials/:id', materials.remove);

router.get('/receipts', receipts.list);
router.post('/receipts', upload.array('attachments', 8), receipts.create);
router.get('/receipts/:id', receipts.get);
router.put('/receipts/:id', receipts.update);
router.delete('/receipts/:id', receipts.remove);
router.post('/receipts/:id/confirm', receipts.confirm);
router.get('/receipts/:id/print', receipts.print);

router.get('/inventory', inventory.list);
router.get('/inventory/balances', inventory.balances);
router.post('/inventory/adjust', inventory.adjust);
router.delete('/inventory/:id', inventory.remove);

router.get('/workers', workers.list);
router.post('/workers', workers.create);
router.put('/workers/:id', workers.update);
router.delete('/workers/:id', workers.remove);
router.get('/workers/:id/history', workers.history);
router.get('/workers/:id/ledger', workers.ledger);
router.get('/workers/:id/advance-balance', workers.advanceBalance);
router.post('/workers/:id/advance', workers.recordAdvance);
router.get('/workers/:id/payslip', print.workerPayslip);
router.get('/workers/:id/share', workers.share);

router.get('/stitching', stitching.list);
router.post('/stitching', stitching.create);
router.delete('/stitching/:id', stitching.remove);
router.post('/stitching/:id/return', stitching.returnWork);
router.get('/stitching/:id/print', print.issueSlip);
router.get('/charges', stitching.charges);
router.get('/charges/:id/payslip', print.chargePayslip);

router.get('/packing', packing.list);
router.post('/packing', packing.create);
router.post('/packing/:id/pay', packing.pay);
router.delete('/packing/:id', packing.remove);

router.get('/dispatches', dispatches.list);
router.post('/dispatches', upload.array('attachments', 8), dispatches.create);
router.delete('/dispatches/:id', dispatches.remove);
router.get('/dispatches/:id/challan', dispatches.challan);
router.get('/dispatches/:id/share', dispatches.share);

router.get('/payments', payments.list);
router.post('/payments', payments.create);
router.delete('/payments/:id', payments.remove);

router.get('/dashboard', dashboard.get);
router.get('/insights', insights.getInsights);
router.get('/reports', reports.summary);
router.get('/reports/export.xlsx', reports.csv);
router.get('/reports/export.pdf', reports.pdf);
router.get('/reports/period', reports.period);

router.get('/settings', settings.get);
router.put('/settings', settings.update);
router.get('/audit-logs', settings.audit);

module.exports = router;
