const db = require("../database/db");
const { SELECT_GAME, formatGame } = require("../utils/gameFormat");
const { SPECIAL_NAMES, calculateAttack, calculateSpecial, calculateHeal } = require("../utils/combat");

function executeAction(req, res) {
  try {
    const id = Number(req.params.id);
    const me = req.user.id;
    const { action } = req.body;

    const game = db.prepare("SELECT * FROM games WHERE id = ?").get(id);
    if (!game) {
      return res.status(404).json({ error: "Partida no encontrada" });
    }
    if (game.player1_id !== me && game.player2_id !== me) {
      return res.status(403).json({ error: "No participas en esta partida" });
    }
    if (game.status !== "en_curso") {
      return res.status(409).json({ error: "La partida no está en curso" });
    }
    if (game.current_turn !== me) {
      return res.status(403).json({ error: "No es tu turno" });
    }
    if (!action || !["attack", "defend", "special", "heal"].includes(action)) {
      return res.status(400).json({ error: "Acción no válida. Usa: attack, defend, special o heal" });
    }

    const iAmPlayer1 = game.player1_id === me;
    const rivalId = iAmPlayer1 ? game.player2_id : game.player1_id;
    const myCharacterId = iAmPlayer1 ? game.character1_id : game.character2_id;
    const rivalCharacterId = iAmPlayer1 ? game.character2_id : game.character1_id;
    const myHp = iAmPlayer1 ? game.hp1 : game.hp2;
    const rivalHp = iAmPlayer1 ? game.hp2 : game.hp1;
    const rivalDefending = iAmPlayer1 ? game.defending2 === 1 : game.defending1 === 1;

    const myChar = db.prepare("SELECT * FROM characters WHERE id = ?").get(myCharacterId);
    const rivalChar = db.prepare("SELECT * FROM characters WHERE id = ?").get(rivalCharacterId);

    if (myHp <= 0) {
      return res.status(400).json({ error: "Tu personaje está derrotado" });
    }
    if (action === "heal" && myHp >= myChar.hp) {
      return res.status(400).json({ error: "Tu vida ya está al máximo" });
    }

    let myDefending = 0;
    let value = 0;
    let description = "";
    let newMyHp = myHp;
    let newRivalHp = rivalHp;

    if (action === "attack") {
      value = calculateAttack(myChar, rivalChar, rivalDefending);
      newRivalHp = Math.max(0, rivalHp - value);
      description = myChar.name + " ataca a " + rivalChar.name + " y causa " + value + " de daño";
    } else if (action === "special") {
      value = calculateSpecial(myChar, rivalChar, rivalDefending);
      newRivalHp = Math.max(0, rivalHp - value);
      description = myChar.name + " usa " + SPECIAL_NAMES[myChar.class] + " y causa " + value + " de daño";
    } else if (action === "defend") {
      value = 0;
      myDefending = 1;
      description = myChar.name + " se defiende";
    } else if (action === "heal") {
      value = calculateHeal(myHp, myChar.hp);
      newMyHp = myHp + value;
      description = myChar.name + " se cura " + value + " de vida";
    }

    let hp1 = game.hp1;
    let hp2 = game.hp2;
    let defending1 = game.defending1;
    let defending2 = game.defending2;

    if (iAmPlayer1) {
      hp1 = newMyHp;
      hp2 = newRivalHp;
      defending1 = myDefending;
    } else {
      hp2 = newMyHp;
      hp1 = newRivalHp;
      defending2 = myDefending;
    }

    let status = "en_curso";
    let nextTurn = rivalId;
    let nextTurnNumber = game.turn_number + 1;
    let winnerId = null;

    if (newRivalHp <= 0) {
      status = "finalizada";
      nextTurn = null;
      nextTurnNumber = game.turn_number;
      winnerId = me;
    }

    const saveTurn = db.transaction(() => {
      db.prepare(
        "UPDATE games SET hp1 = ?, hp2 = ?, defending1 = ?, defending2 = ?, status = ?, current_turn = ?, turn_number = ?, winner_id = ? WHERE id = ?"
      ).run(hp1, hp2, defending1, defending2, status, nextTurn, nextTurnNumber, winnerId, id);

      db.prepare(
        "INSERT INTO game_actions (game_id, player_id, action, value, description, turn_number) VALUES (?, ?, ?, ?, ?, ?)"
      ).run(id, me, action, value, description, game.turn_number);

      if (winnerId) {
        db.prepare("UPDATE players SET wins = wins + 1 WHERE id = ?").run(winnerId);
        db.prepare("UPDATE players SET losses = losses + 1 WHERE id = ?").run(rivalId);
      }
    });
    saveTurn();

    const updated = db.prepare(SELECT_GAME + " WHERE g.id = ?").get(id);
    let message = description;
    if (status === "finalizada") {
      message = message + ". " + rivalChar.name + " quedó fuera de combate y la partida terminó";
    }

    return res.json({
      message: message,
      action: action,
      value: value,
      game: formatGame(updated)
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function getHistory(req, res) {
  try {
    const id = Number(req.params.id);
    const game = db.prepare("SELECT id FROM games WHERE id = ?").get(id);
    if (!game) {
      return res.status(404).json({ error: "Partida no encontrada" });
    }

    const actions = db.prepare(
      "SELECT * FROM game_actions WHERE game_id = ? ORDER BY id ASC"
    ).all(id);
    return res.json(actions);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

module.exports = { executeAction, getHistory };
