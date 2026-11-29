const db = require("../database/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

function register(req, res) {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: "Todos los campos son obligatorios" });
    }
    if (username.length < 3) {
      return res.status(400).json({ error: "El username debe tener mínimo 3 caracteres" });
    }
    if (!email.includes("@") || !email.includes(".")) {
      return res.status(400).json({ error: "El email no es válido" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "La contraseña debe tener mínimo 6 caracteres" });
    }

    const existing = db.prepare(
      "SELECT id FROM players WHERE username = ? OR email = ?"
    ).get(username, email);
    if (existing) {
      return res.status(409).json({ error: "El username o el email ya están registrados" });
    }

    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare(
      "INSERT INTO players (username, email, password) VALUES (?, ?, ?)"
    ).run(username, email, hash);

    const player = db.prepare("SELECT id, username, email FROM players WHERE id = ?").get(
      result.lastInsertRowid
    );

    return res.status(201).json({
      message: "Usuario registrado correctamente",
      player: player,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email y contraseña son obligatorios" });
    }

    const player = db.prepare("SELECT * FROM players WHERE email = ?").get(email);
    if (!player || !bcrypt.compareSync(password, player.password)) {
      return res.status(401).json({ error: "Email o contraseña incorrectos" });
    }

    const token = jwt.sign(
      { id: player.id, username: player.username },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    return res.json({
      message: "Inicio de sesión exitoso",
      token: token,
      player: {
        id: player.id,
        username: player.username,
        email: player.email,
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Error del servidor" });
  }
}

module.exports = { register, login };