const express = require('express');
const router = express.Router();
const controller = require('../controllers/note.controller');

router.post('/bulk', controller.createBulkNotes);
router.delete('/bulk', controller.deleteBulkNotes);
