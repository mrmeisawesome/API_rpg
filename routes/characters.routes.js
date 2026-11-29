const express = require("express");
const router = express.Router();
const { auth } = require("../middleware/auth");
const {
  createCharacter,
  listCharacters,
  getCharacter,
  updateCharacter,
  deleteCharacter
} = require("../controllers/characters.controller");

router.post("/", auth, createCharacter);
router.get("/", auth, listCharacters);
router.get("/:id", auth, getCharacter);
router.put("/:id", auth, updateCharacter);
router.delete("/:id", auth, deleteCharacter);

module.exports = router;