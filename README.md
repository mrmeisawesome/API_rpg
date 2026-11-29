## Sebastian Martinez Orejarena

API REST de videojuego RPG por turnos con Node.js, Express y SQLite.

## Requisitos
- Node.js 18 o superior

## Instalación
```bash
npm install
```

Copia `.env.example` a `.env` y ajusta los valores:
```
PORT=3000
JWT_SECRET=secreto_del_taller_rpg
```

## Cómo correr
```bash
npm run dev
```

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | /api/register | Registrar usuario |
| POST | /api/login | Iniciar sesión |
| GET | /api/players | Listar jugadores |
| GET | /api/players/:id | Ver perfil de un jugador |
| PUT | /api/players/:id | Actualizar perfil |
| GET | /api/players/:id/statistics | Estadísticas del jugador |
| POST | /api/characters | Crear personaje |
| GET | /api/characters | Listar mis personajes |
| GET | /api/characters/:id | Ver un personaje |
| PUT | /api/characters/:id | Editar un personaje |
| DELETE | /api/characters/:id | Eliminar un personaje |
| POST | /api/games | Crear partida |
| GET | /api/games | Listar partidas disponibles |
| GET | /api/games/:id | Ver estado de una partida |
| POST | /api/games/:id/join | Unirse a una partida |
| POST | /api/games/:id/finish | Cancelar o rendirse en una partida |
| POST | /api/games/:id/actions | Jugar una acción (attack, defend, special, heal) |
| GET | /api/games/:id/history | Historial de acciones de una partida |

## Ejemplo de flujo de una partida
1. Registrar y loguear a dos jugadores.
2. Cada uno crea su personaje.
3. El jugador 1 crea una partida con su personaje.
4. El jugador 2 se une a la partida con su personaje.
5. Se alternan turnos enviando acciones hasta que uno queda con 0 de vida o alguien se rinde.
6. Consultar el historial con GET /api/games/:id/history.
