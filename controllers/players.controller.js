const db = require("../database/db");
const bcrypt = require("bcryptjs");

function listPlayers(req, res) {
  try {
    const players = db
      .prepare(
        "SELECT id, username, wins, losses FROM players ORDER BY id ASC"
      )
      .all();
    return res.json(players);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function getPlayer(req, res) {
  try {
    const id = Number(req.params.id);
    const player = db.prepare("SELECT * FROM players WHERE id = ?").get(id);
    if (!player) {
      return res.status(404).json({ error: "Jugador no encontrado" });
    }

    const isOwn = id === req.user.id;
    const result = {
      id: player.id,
      username: player.username,
      wins: player.wins,
      losses: player.losses,
      created_at: player.created_at,
    };
    if (isOwn) {
      result.email = player.email;
    }
    return res.json(result);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function updatePlayer(req, res) {
  try {
    const id = Number(req.params.id);
    if (id !== req.user.id) {
      return res.status(403).json({ error: "Solo puedes editar tu propio perfil" });
    }

    const { username, email, password } = req.body;
    if (!username && !email && !password) {
      return res.status(400).json({ error: "Envía al menos un campo para actualizar" });
    }

    const player = db.prepare("SELECT * FROM players WHERE id = ?").get(id);
    if (!player) {
      return res.status(404).json({ error: "Jugador no encontrado" });
    }

    const newUsername = username !== undefined ? username : player.username;
    const newEmail = email !== undefined ? email : player.email;
    const newPassword = password !== undefined ? bcrypt.hashSync(password, 10) : player.password;

    if (newUsername !== player.username || newEmail !== player.email) {
      const existing = db
        .prepare(
          "SELECT id FROM players WHERE (username = ? OR email = ?) AND id != ?"
        )
        .get(newUsername, newEmail, id);
      if (existing) {
        return res.status(409).json({ error: "El username o el email ya están registrados" });
      }
    }

    db.prepare(
      "UPDATE players SET username = ?, email = ?, password = ? WHERE id = ?"
    ).run(newUsername, newEmail, newPassword, id);

    const updated = db.prepare("SELECT id, username, email FROM players WHERE id = ?").get(id);
    return res.json({
      message: "Perfil actualizado correctamente",
      player: updated,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function getStatistics(req, res) {
  try {
    const id = Number(req.params.id);
    const player = db.prepare("SELECT id, username, wins, losses FROM players WHERE id = ?").get(id);
    if (!player) {
      return res.status(404).json({ error: "Jugador no encontrado" });
    }

    const games_played = player.wins + player.losses;
    const win_rate = games_played === 0 ? 0 : Math.round((player.wins / games_played) * 100);

    return res.json({
      player_id: player.id,
      username: player.username,
      wins: player.wins,
      losses: player.losses,
      games_played: games_played,
      win_rate: win_rate,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

module.exports = { listPlayers, getPlayer, updatePlayer, getStatistics };