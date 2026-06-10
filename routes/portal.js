// routes/portal.js — Portal API Routes
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/portalController');

// ── Auth ──────────────────────────────────────────────────────
router.post('/login',              ctrl.portalLogin);
router.post('/participant-login',  ctrl.participantLogin);

// ── Events (coordinator) ──────────────────────────────────────
router.get( '/events/all',                         ctrl.getAllEventsSummary);
router.get( '/event/:eventName',                   ctrl.getEventScores);
router.post('/event/:eventName/update',            ctrl.updateEventScore);
router.post('/event/:eventName/add',               ctrl.addToEvent);
router.post('/event/:eventName/remove',            ctrl.removeFromEvent);

// ── Workshops (organizer) ─────────────────────────────────────
router.get( '/workshop/:workshopName',             ctrl.getWorkshopData);
router.post('/workshop/:workshopName/update',      ctrl.updateWorkshopProgress);
router.post('/workshop/:workshopName/add',         ctrl.addToWorkshop);
router.post('/workshop/:workshopName/remove',      ctrl.removeFromWorkshop);

// ── Updates / Notifications (public read, auth write) ─────────
router.get( '/updates',                            ctrl.getUpdates);
router.post('/updates',                            ctrl.postUpdate);
router.put( '/updates/:id',                        ctrl.editUpdate);
router.delete('/updates/:id',                      ctrl.deleteUpdate);

// ── Spot / Manual Registration (admin only) ───────────────────
router.post('/spot-register',                      ctrl.spotRegister);

// ── Bulk Email (admin only) ───────────────────────────────────
router.post('/send-email',                         ctrl.sendBulkEmail);

module.exports = router;