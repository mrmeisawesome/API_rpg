const db = require("../database/db");
const { SELECT_GAME, formatGame } = require("../utils/gameFormat");

function createGame(req, res) {
  try {
    const { character_id, opponent_id } = req.body;
    const playerId = req.user.id;

    if (!character_id) {
      return res.status(400).json({ error: "character_id es obligatorio" });
    }

    const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(character_id);
    if (!character) {
      return res.status(404).json({ error: "Personaje no encontrado" });
    }
    if (character.player_id !== playerId) {
      return res.status(403).json({ error: "Este personaje no es tuyo" });
    }

    if (opponent_id !== undefined && opponent_id !== null && opponent_id !== "") {
      if (Number(opponent_id) === playerId) {
        return res.status(400).json({ error: "No puedes invitarte a ti mismo" });
      }
      const opponent = db.prepare("SELECT id FROM players WHERE id = ?").get(Number(opponent_id));
      if (!opponent) {
        return res.status(404).json({ error: "El oponente no existe" });
      }
    }

    const player2Id = opponent_id ? Number(opponent_id) : null;
    const result = db.prepare(
      "INSERT INTO games (player1_id, player2_id, character1_id, hp1, status, turn_number, current_turn) VALUES (?, ?, ?, ?, 'pendiente', 0, NULL)"
    ).run(playerId, player2Id, character_id, character.hp);

    const game = db.prepare(SELECT_GAME + " WHERE g.id = ?").get(result.lastInsertRowid);
    return res.status(201).json({
      message: "Partida creada correctamente",
      game: formatGame(game)
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function listGames(req, res) {
  try {
    const playerId = req.user.id;
    const { status } = req.query;

    const validStatuses = ["pendiente", "en_curso", "finalizada", "cancelada"];
    if (status !== undefined && !validStatuses.includes(status)) {
      return res.status(400).json({ error: "Estado no válido. Usa: pendiente, en_curso, finalizada o cancelada" });
    }

    let sql = `
      SELECT g.*,
             p1.username AS username1, p2.username AS username2,
             c1.name AS cname1, c1.hp AS maxhp1,
             c2.name AS cname2, c2.hp AS maxhp2
      FROM games g
      JOIN players p1 ON p1.id = g.player1_id
      LEFT JOIN players p2 ON p2.id = g.player2_id
      JOIN characters c1 ON c1.id = g.character1_id
      LEFT JOIN characters c2 ON c2.id = g.character2_id
      WHERE (
        (g.status = 'pendiente' AND g.player2_id IS NULL)
        OR g.player1_id = ?
        OR g.player2_id = ?
      )
    `;
    const params = [playerId, playerId];

    if (status !== undefined) {
      sql += " AND g.status = ?";
      params.push(status);
    }

    sql += " ORDER BY g.id DESC";

    const rows = db.prepare(sql).all(...params);
    const games = rows.map(formatGame);
    return res.json(games);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function getGame(req, res) {
  try {
    const id = Number(req.params.id);
    const game = db.prepare(SELECT_GAME + " WHERE g.id = ?").get(id);
    if (!game) {
      return res.status(404).json({ error: "Partida no encontrada" });
    }
    return res.json(formatGame(game));
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function joinGame(req, res) {
  try {
    const id = Number(req.params.id);
    const { character_id } = req.body;
    const playerId = req.user.id;

    const game = db.prepare("SELECT * FROM games WHERE id = ?").get(id);
    if (!game) {
      return res.status(404).json({ error: "Partida no encontrada" });
    }
    if (game.player1_id === playerId) {
      return res.status(400).json({ error: "No puedes unirte a tu propia partida" });
    }
    if (game.status !== "pendiente") {
      return res.status(409).json({ error: "La partida ya no está disponible" });
    }
    if (game.player2_id !== null && game.player2_id !== playerId) {
      return res.status(403).json({ error: "Esta partida es una invitación para otro jugador" });
    }
    if (!character_id) {
      return res.status(400).json({ error: "character_id es obligatorio" });
    }

    const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(character_id);
    if (!character) {
      return res.status(404).json({ error: "Personaje no encontrado" });
    }
    if (character.player_id !== playerId) {
      return res.status(403).json({ error: "Este personaje no es tuyo" });
    }

    const p1Char = db.prepare("SELECT * FROM characters WHERE id = ?").get(game.character1_id);
    const p2Speed = character.speed;
    const p1Speed = p1Char.speed;
    const starterId = p2Speed > p1Speed ? playerId : game.player1_id;

    db.prepare(
      "UPDATE games SET player2_id = ?, character2_id = ?, hp2 = ?, hp1 = ?, defending1 = 0, defending2 = 0, status = 'en_curso', turn_number = 1, current_turn = ? WHERE id = ?"
    ).run(playerId, character_id, character.hp, p1Char.hp, starterId, id);

    const updated = db.prepare(SELECT_GAME + " WHERE g.id = ?").get(id);
    const message = "Te uniste a la partida. Empieza " + (starterId === playerId ? req.user.username : game.username1);
    return res.json({ message: message, game: formatGame(updated) });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function finishGame(req, res) {
  try {
    const id = Number(req.params.id);
    const playerId = req.user.id;

    const game = db.prepare("SELECT * FROM games WHERE id = ?").get(id);
    if (!game) {
      return res.status(404).json({ error: "Partida no encontrada" });
    }
    if (game.player1_id !== playerId && game.player2_id !== playerId) {
      return res.status(403).json({ error: "No participas en esta partida" });
    }
    if (game.status === "finalizada" || game.status === "cancelada") {
      return res.status(409).json({ error: "La partida ya terminó" });
    }

    if (game.status === "pendiente") {
      if (game.player1_id !== playerId) {
        return res.status(403).json({ error: "Solo el creador puede cancelar una partida pendiente" });
      }

      const save = db.transaction(() => {
        db.prepare("UPDATE games SET status = 'cancelada', current_turn = NULL WHERE id = ?").run(id);
      });
      save();

      const updated = db.prepare(SELECT_GAME + " WHERE g.id = ?").get(id);
      return res.json({ message: "Partida cancelada", game: formatGame(updated) });
    }

    const rivalId = game.player1_id === playerId ? game.player2_id : game.player1_id;
    const myChar = db.prepare("SELECT * FROM characters WHERE id = ?").get(
      game.player1_id === playerId ? game.character1_id : game.character2_id
    );

    const save = db.transaction(() => {
      db.prepare(
        "UPDATE games SET status = 'finalizada', winner_id = ?, current_turn = NULL WHERE id = ?"
      ).run(rivalId, id);

      db.prepare(
        "INSERT INTO game_actions (game_id, player_id, action, value, description, turn_number) VALUES (?, ?, 'surrender', 0, ?, ?)"
      ).run(id, playerId, myChar.name + " se rindió", game.turn_number);

      db.prepare("UPDATE players SET wins = wins + 1 WHERE id = ?").run(rivalId);
      db.prepare("UPDATE players SET losses = losses + 1 WHERE id = ?").run(playerId);
    });
    save();

    const updated = db.prepare(SELECT_GAME + " WHERE g.id = ?").get(id);
    return res.json({ message: "Te rendiste. La partida terminó", game: formatGame(updated) });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

module.exports = { createGame, listGames, getGame, joinGame, finishGame };

