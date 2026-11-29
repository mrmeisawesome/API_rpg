require("dotenv").config();
const express = require("express");
require("./database/db");

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "API del videojuego funcionando" });
});

app.use("/api", require("./routes/auth.routes"));
app.use("/api/players", require("./routes/players.routes"));
app.use("/api/characters", require("./routes/characters.routes"));
app.use("/api/games", require("./routes/games.routes"));

app.use((req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON mal formado" });
  }
  res.status(500).json({ error: "Error del servidor" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Servidor corriendo en el puerto " + PORT);
});