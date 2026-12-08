const express = require("express");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const { getHubs, toggleHubStatus } = require("../controllers/hubController");

const router = express.Router();

router.get("/", getHubs);
router.patch("/:id", authGuard, authorize("agent"), toggleHubStatus);

module.exports = router;
