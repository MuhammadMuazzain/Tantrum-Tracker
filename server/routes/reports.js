const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const reportsController = require("../controllers/reportsController");

const router = express.Router();

router.post("/generate", requireAuth, reportsController.generate);

module.exports = router;

