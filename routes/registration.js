// routes/registration.js
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/registrationController');
const { validateRegistration, validatePaymentConfirm } = require('../middleware/validate');

router.post('/register',            validateRegistration,   ctrl.submitRegistration);
router.get( '/pay/:registrationId',                         ctrl.getPaymentInfo);
router.post('/confirm-payment',     validatePaymentConfirm, ctrl.confirmPayment);
router.post('/contact',                                     ctrl.contactForm);
router.post('/admin/cancel',                                ctrl.adminCancel);
router.post('/admin/edit',                                  ctrl.adminEditParticipant);
router.get( '/admin/registrations',                         ctrl.adminGetAll);
router.get( '/admin/export',                                ctrl.adminExportCSV);

module.exports = router;