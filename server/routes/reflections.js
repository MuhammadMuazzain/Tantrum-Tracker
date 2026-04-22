const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const reflectionsController = require("../controllers/reflectionsController");

const router = express.Router();

router.post("/", requireAuth, reflectionsController.submit);

module.exports = router;

