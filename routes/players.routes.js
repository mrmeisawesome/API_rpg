const express = require("express");
const router = express.Router();
const { auth } = require("../middleware/auth");
const {
  listPlayers,
  getPlayer,
  updatePlayer,
  getStatistics,
} = require("../controllers/players.controller");

router.get("/", auth, listPlayers);
router.get("/:id", auth, getPlayer);
router.put("/:id", auth, updatePlayer);
router.get("/:id/statistics", auth, getStatistics);

module.exports = router;