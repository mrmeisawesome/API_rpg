const express = require("express");
const router = express.Router();
const { auth } = require("../middleware/auth");
const {
  createGame,
  listGames,
  getGame,
  joinGame,
  finishGame
} = require("../controllers/games.controller");
const { executeAction, getHistory } = require("../controllers/actions.controller");

router.post("/", auth, createGame);
router.get("/", auth, listGames);
router.get("/:id", auth, getGame);
router.post("/:id/join", auth, joinGame);
router.post("/:id/finish", auth, finishGame);
router.post("/:id/actions", auth, executeAction);
router.get("/:id/history", auth, getHistory);

module.exports = router;