const db = require("../database/db");

const VALID_CLASSES = ["guerrero", "mago", "arquero"];

function validateCharacter(data) {
  if (!data.name || data.name.trim() === "") {
    return "El nombre es obligatorio";
  }
  if (data.name.trim().length > 30) {
    return "El nombre no puede pasar de 30 caracteres";
  }
  if (!VALID_CLASSES.includes(data.class)) {
    return "Clase no válida. Usa: guerrero, mago o arquero";
  }
  if (!Number.isInteger(data.hp) || data.hp < 50 || data.hp > 200) {
    return "La vida debe ser un número entero entre 50 y 200";
  }
  if (!Number.isInteger(data.attack) || data.attack < 5 || data.attack > 50) {
    return "El ataque debe ser un número entero entre 5 y 50";
  }
  if (!Number.isInteger(data.defense) || data.defense < 1 || data.defense > 30) {
    return "La defensa debe ser un número entero entre 1 y 30";
  }
  if (!Number.isInteger(data.speed) || data.speed < 1 || data.speed > 30) {
    return "La velocidad debe ser un número entero entre 1 y 30";
  }
  if (data.level !== undefined && (!Number.isInteger(data.level) || data.level < 1 || data.level > 100)) {
    return "El nivel debe ser un número entero entre 1 y 100";
  }
  return null;
}

function createCharacter(req, res) {
  try {
    const error = validateCharacter(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const { name, class: characterClass, hp, attack, defense, speed, level } = req.body;
    const playerId = req.user.id;
    const finalLevel = level !== undefined ? level : 1;

    const result = db.prepare(
      "INSERT INTO characters (player_id, name, class, level, hp, attack, defense, speed) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(playerId, name, characterClass, finalLevel, hp, attack, defense, speed);

    const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(result.lastInsertRowid);
    return res.status(201).json({
      message: "Personaje creado correctamente",
      character: character
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function listCharacters(req, res) {
  try {
    const characters = db.prepare(
      "SELECT * FROM characters WHERE player_id = ? ORDER BY id ASC"
    ).all(req.user.id);
    return res.json(characters);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function getCharacter(req, res) {
  try {
    const id = Number(req.params.id);
    const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(id);
    if (!character) {
      return res.status(404).json({ error: "Personaje no encontrado" });
    }
    if (character.player_id !== req.user.id) {
      return res.status(403).json({ error: "Este personaje no es tuyo" });
    }
    return res.json(character);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function updateCharacter(req, res) {
  try {
    const id = Number(req.params.id);
    const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(id);
    if (!character) {
      return res.status(404).json({ error: "Personaje no encontrado" });
    }
    if (character.player_id !== req.user.id) {
      return res.status(403).json({ error: "Este personaje no es tuyo" });
    }

    const error = validateCharacter(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const enPartida = db.prepare(
      "SELECT id FROM games WHERE (character1_id = ? OR character2_id = ?) AND status IN ('pendiente', 'en_curso')"
    ).get(id, id);
    if (enPartida) {
      return res.status(409).json({ error: "No puedes editar un personaje que está en una partida pendiente o en curso" });
    }

    const { name, class: characterClass, hp, attack, defense, speed, level } = req.body;
    const finalLevel = level !== undefined ? level : character.level;

    db.prepare(
      "UPDATE characters SET name = ?, class = ?, hp = ?, attack = ?, defense = ?, speed = ?, level = ? WHERE id = ?"
    ).run(name, characterClass, hp, attack, defense, speed, finalLevel, id);

    const updated = db.prepare("SELECT * FROM characters WHERE id = ?").get(id);
    return res.json({
      message: "Personaje actualizado correctamente",
      character: updated
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function deleteCharacter(req, res) {
  try {
    const id = Number(req.params.id);
    const character = db.prepare("SELECT * FROM characters WHERE id = ?").get(id);
    if (!character) {
      return res.status(404).json({ error: "Personaje no encontrado" });
    }
    if (character.player_id !== req.user.id) {
      return res.status(403).json({ error: "Este personaje no es tuyo" });
    }

    const enCualquierPartida = db.prepare(
      "SELECT id FROM games WHERE character1_id = ? OR character2_id = ?"
    ).get(id, id);
    if (enCualquierPartida) {
      return res.status(409).json({ error: "No puedes eliminar un personaje que ya participó en partidas" });
    }

    db.prepare("DELETE FROM characters WHERE id = ?").run(id);
    return res.json({ message: "Personaje eliminado correctamente" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

module.exports = { validateCharacter, createCharacter, listCharacters, getCharacter, updateCharacter, deleteCharacter };
