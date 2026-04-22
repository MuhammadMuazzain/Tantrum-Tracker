const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const notificationsController = require("../controllers/notificationsController");

const router = express.Router();

router.post("/register", requireAuth, notificationsController.registerDeviceToken);

module.exports = router;

