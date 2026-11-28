// GET /api/departments - the official UNN faculty/department list.
// Public (no login): the signup page needs it for the department dropdown.
const express = require('express');
const { UNN_FACULTIES, ALL_DEPARTMENTS } = require('../utils/departments');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({ faculties: UNN_FACULTIES, all: ALL_DEPARTMENTS });
});

module.exports = router;
