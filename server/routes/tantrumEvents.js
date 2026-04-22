const express = require("express");
const upload = require("../middleware/uploadMiddleware");
const { requireAuth } = require("../middleware/requireAuth");
const tantrumEventsController = require("../controllers/tantrumEventsController");

const router = express.Router();

router.get("/", requireAuth, tantrumEventsController.list);
router.post("/", requireAuth, upload.single("audio"), tantrumEventsController.create);
router.get("/:id", requireAuth, tantrumEventsController.getById);
router.get("/:id/audio-url", requireAuth, tantrumEventsController.getAudioUrl);

module.exports = router;

