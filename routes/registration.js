// routes/registration.js — API route definitions
const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/registrationController');
const { validateRegistration, validatePaymentConfirm } = require('../middleware/validate');

// POST /api/register         — Step 1: save registration
router.post('/register', validateRegistration, controller.submitRegistration);

// GET  /api/pay/:id          — Step 2: get payment page data
router.get('/pay/:registrationId', controller.getPaymentInfo);

// POST /api/confirm-payment  — Step 3: confirm payment + send emails + QR
router.post('/confirm-payment', validatePaymentConfirm, controller.confirmPayment);

// GET  /api/admin/registrations?secret=xxx  — View all
router.get('/admin/registrations', controller.adminGetAll);

// GET  /api/admin/export?secret=xxx         — Download CSV
router.get('/admin/export', controller.adminExportCSV);

module.exports = router;