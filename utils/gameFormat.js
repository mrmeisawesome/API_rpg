const SELECT_GAME = `
  SELECT g.*,
         p1.username AS username1, p2.username AS username2,
         c1.name AS cname1, c1.hp AS maxhp1,
         c2.name AS cname2, c2.hp AS maxhp2
  FROM games g
  JOIN players p1 ON p1.id = g.player1_id
  LEFT JOIN players p2 ON p2.id = g.player2_id
  JOIN characters c1 ON c1.id = g.character1_id
  LEFT JOIN characters c2 ON c2.id = g.character2_id
`;

function formatGame(g) {
  let player2 = null;
  if (g.player2_id) {
    player2 = {
      id: g.player2_id,
      username: g.username2,
      character_id: g.character2_id,
      character_name: g.cname2,
      hp: g.hp2,
      max_hp: g.maxhp2,
      defending: g.defending2 === 1
    };
  }
  return {
    id: g.id,
    status: g.status,
    current_turn: g.current_turn,
    turn_number: g.turn_number,
    winner_id: g.winner_id,
    player1: {
      id: g.player1_id,
      username: g.username1,
      character_id: g.character1_id,
      character_name: g.cname1,
      hp: g.hp1,
      max_hp: g.maxhp1,
      defending: g.defending1 === 1
    },
    player2: player2,
    created_at: g.created_at
  };
}

module.exports = { SELECT_GAME, formatGame };
