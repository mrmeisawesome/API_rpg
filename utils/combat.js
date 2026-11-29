const SPECIAL_NAMES = {
  guerrero: "Golpe Brutal",
  mago: "Bola de Fuego",
  arquero: "Lluvia de Flechas"
};

function applyDefense(damage, defending) {
  if (defending) {
    damage = Math.floor(damage / 2);
  }
  return Math.max(1, damage);
}

function calculateAttack(attacker, rival, rivalDefending) {
  const damage = attacker.attack - Math.floor(rival.defense / 2);
  return applyDefense(damage, rivalDefending);
}

function calculateSpecial(attacker, rival, rivalDefending) {
  let damage;
  if (attacker.class === "guerrero") {
    damage = Math.floor(attacker.attack * 1.5) - Math.floor(rival.defense / 2);
  } else if (attacker.class === "mago") {
    damage = attacker.attack * 2;
  } else {
    const arrow = Math.max(1, Math.floor(attacker.attack * 0.8) - Math.floor(rival.defense / 2));
    damage = arrow * 2;
  }
  return applyDefense(damage, rivalDefending);
}

function calculateHeal(currentHp, maxHp) {
  const heal = Math.floor(maxHp * 0.2);
  const newHp = Math.min(maxHp, currentHp + heal);
  return newHp - currentHp;
}

module.exports = { SPECIAL_NAMES, calculateAttack, calculateSpecial, calculateHeal };
