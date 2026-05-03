const ui = {
  heroName: document.getElementById("heroName"),
  heroLevel: document.getElementById("heroLevel"),
  heroHp: document.getElementById("heroHp"),
  heroMp: document.getElementById("heroMp"),
  heroAttack: document.getElementById("heroAttack"),
  heroDefense: document.getElementById("heroDefense"),
  heroGold: document.getElementById("heroGold"),
  heroExp: document.getElementById("heroExp"),
  locationName: document.getElementById("locationName"),
  locationDescription: document.getElementById("locationDescription"),
  commandButtons: document.getElementById("commandButtons"),
  messageLog: document.getElementById("messageLog"),
  enemyArea: document.getElementById("enemyArea"),
  attackButton: document.getElementById("attackButton"),
  spellButton: document.getElementById("spellButton"),
  guardButton: document.getElementById("guardButton"),
  runButton: document.getElementById("runButton"),
  restartButton: document.getElementById("restartButton"),
  sceneArt: document.getElementById("sceneArt"),
  battlePanel: document.getElementById("battlePanel"),
};

const locations = {
  town: {
    name: "ラダトムの町",
    description: "城下町には宿屋とどうぐ屋があり、冒険の準備ができます。",
    artClass: "town",
    commands: [
      { label: "王様に会う", action: "visitKing" },
      { label: "宿屋に泊まる (8G)", action: "restAtInn" },
      { label: "どうぐ屋", action: "visitShop" },
      { label: "草原へ向かう", action: "goField" },
    ],
  },
  field: {
    name: "アレフガルドの草原",
    description: "やわらかな風が吹く草原。スライムたちがひそんでいます。",
    artClass: "field",
    commands: [
      { label: "まものを探す", action: "startBattleField" },
      { label: "薬草をさがす", action: "searchHerb" },
      { label: "洞窟へ進む", action: "goCave" },
      { label: "町へ戻る", action: "goTown" },
    ],
  },
  cave: {
    name: "まよいの洞窟",
    description: "ひんやりとした洞窟。強いまものと宝箱が待ち受けています。",
    artClass: "cave",
    commands: [
      { label: "奥へ進む", action: "startBattleCave" },
      { label: "宝箱を探す", action: "openTreasure" },
      { label: "草原へ戻る", action: "goField" },
      { label: "町へ逃げ帰る", action: "goTown" },
    ],
  },
  castle: {
    name: "ラダトム城",
    description: "王様が勇者の戦いを見守っています。",
    artClass: "castle",
    commands: [
      { label: "王様の話を聞く", action: "visitKing" },
      { label: "町へ戻る", action: "goTown" },
    ],
  },
};

const enemyPools = {
  field: [
    { name: "スライム", maxHp: 12, attack: 4, defense: 1, gold: 5, exp: 4, color: "#6ed0ff" },
    { name: "ドラキー", maxHp: 15, attack: 5, defense: 2, gold: 7, exp: 6, color: "#7d7cf4" },
    { name: "おおがらす", maxHp: 18, attack: 6, defense: 2, gold: 9, exp: 8, color: "#2d313b" },
  ],
  cave: [
    { name: "メイジドラキー", maxHp: 22, attack: 8, defense: 3, gold: 12, exp: 12, color: "#8a5bff" },
    { name: "ゴースト", maxHp: 24, attack: 9, defense: 4, gold: 15, exp: 15, color: "#d8e4ff" },
    { name: "キメラ", maxHp: 30, attack: 11, defense: 5, gold: 20, exp: 20, color: "#ffb347" },
  ],
};

function createInitialState() {
  return {
    hero: {
      name: "ゆうしゃ",
      level: 1,
      maxHp: 20,
      hp: 20,
      maxMp: 8,
      mp: 8,
      attack: 6,
      defense: 3,
      gold: 30,
      exp: 0,
      potions: 0,
    },
    location: "town",
    enemy: null,
    guarding: false,
    shopStockBought: false,
    kingVisited: false,
    gameCleared: false,
  };
}

let state = createInitialState();

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function addMessage(text, tone = "system") {
  const entry = document.createElement("div");
  entry.className = `message-entry ${tone}`;
  entry.textContent = text;
  ui.messageLog.prepend(entry);
}

function updateStatus() {
  const { hero } = state;
  ui.heroName.textContent = hero.name;
  ui.heroLevel.textContent = hero.level;
  ui.heroHp.textContent = `${hero.hp} / ${hero.maxHp}`;
  ui.heroMp.textContent = `${hero.mp} / ${hero.maxMp}`;
  ui.heroAttack.textContent = hero.attack;
  ui.heroDefense.textContent = hero.defense;
  ui.heroGold.textContent = hero.gold;
  ui.heroExp.textContent = hero.exp;
}

function updateLocation() {
  const location = locations[state.location];
  ui.locationName.textContent = location.name;
  ui.locationDescription.textContent = location.description;
  ui.sceneArt.className = `scene-art ${location.artClass}`;
}

function renderCommands() {
  const location = locations[state.location];
  ui.commandButtons.innerHTML = "";

  location.commands.forEach((command) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = command.label;
    button.disabled = Boolean(state.enemy);
    button.addEventListener("click", () => handleAction(command.action));
    ui.commandButtons.appendChild(button);
  });
}

function renderEnemy() {
  if (!state.enemy) {
    ui.enemyArea.innerHTML = '<p class="enemy-empty">まだ まものは あらわれていない。</p>';
    return;
  }

  ui.enemyArea.innerHTML = `
    <div class="enemy-card">
      <div class="enemy-sprite" style="--enemy-color: ${state.enemy.color}"></div>
      <div class="enemy-smile" aria-hidden="true"></div>
      <strong>${state.enemy.name}</strong>
      <p>HP ${state.enemy.hp} / ${state.enemy.maxHp}</p>
    </div>
  `;
}

function updateBattleButtons() {
  const inBattle = Boolean(state.enemy);
  const { hero } = state;
  ui.attackButton.disabled = !inBattle;
  ui.spellButton.disabled = !inBattle || hero.mp < 3 || hero.hp === hero.maxHp;
  ui.guardButton.disabled = !inBattle;
  ui.runButton.disabled = !inBattle;
}

function render() {
  updateStatus();
  updateLocation();
  renderCommands();
  renderEnemy();
  updateBattleButtons();
}

function moveTo(locationKey) {
  state.location = locationKey;
  state.enemy = null;
  state.guarding = false;
  render();
}

function createEnemy(area) {
  const pool = enemyPools[area];
  const base = pool[randomInt(0, pool.length - 1)];
  return {
    ...base,
    hp: base.maxHp,
  };
}

function startBattle(area) {
  if (state.enemy) {
    addMessage("いまは たたかいの さいちゅうです。", "bad");
    return;
  }

  state.enemy = createEnemy(area);
  state.guarding = false;
  render();
  addMessage(`${state.enemy.name} が あらわれた!`, "bad");
}

function heroStrike() {
  const { hero, enemy } = state;
  const damage = Math.max(1, hero.attack + randomInt(0, 4) - enemy.defense);
  enemy.hp = Math.max(0, enemy.hp - damage);
  addMessage(`${hero.name} の こうげき! ${enemy.name} に ${damage} の ダメージ!`, "good");

  if (enemy.hp <= 0) {
    winBattle();
    return true;
  }

  renderEnemy();
  return false;
}

function enemyStrike() {
  const { hero, enemy } = state;
  let damage = Math.max(1, enemy.attack + randomInt(0, 3) - hero.defense);

  if (state.guarding) {
    damage = Math.max(0, Math.floor(damage / 2));
  }

  hero.hp = Math.max(0, hero.hp - damage);
  addMessage(`${enemy.name} の こうげき! ${hero.name} は ${damage} の ダメージを うけた!`, damage > 0 ? "bad" : "good");
  state.guarding = false;

  if (hero.hp <= 0) {
    heroDefeated();
    return;
  }

  updateStatus();
  updateBattleButtons();
}

function gainExperience(amount) {
  state.hero.exp += amount;
  const needed = state.hero.level * 18;

  if (state.hero.exp >= needed) {
    state.hero.exp -= needed;
    state.hero.level += 1;
    state.hero.maxHp += 6;
    state.hero.maxMp += 3;
    state.hero.attack += 2;
    state.hero.defense += 2;
    state.hero.hp = state.hero.maxHp;
    state.hero.mp = state.hero.maxMp;
    addMessage(`${state.hero.name} は レベル ${state.hero.level} に あがった!`, "good");
  }
}

function winBattle() {
  const { hero, enemy } = state;
  addMessage(`${enemy.name} を たおした!`, "good");
  addMessage(`${enemy.gold} ゴールドと ${enemy.exp} EXP を てにいれた。`, "good");
  hero.gold += enemy.gold;
  gainExperience(enemy.exp);

  if (!state.gameCleared && enemy.name === "キメラ") {
    state.gameCleared = true;
    addMessage("洞窟の主を倒した! 世界に平和が戻りつつある。王様に報告しよう。", "good");
  }

  state.enemy = null;
  render();
}

function heroDefeated() {
  addMessage("ゆうしゃは ちからつきた... しかし王様に救い出された。", "bad");
  state.hero.hp = state.hero.maxHp;
  state.hero.mp = state.hero.maxMp;
  state.hero.gold = Math.max(0, state.hero.gold - 10);
  state.enemy = null;
  state.location = "castle";
  render();
}

function useHealSpell() {
  const { hero } = state;
  if (!state.enemy || hero.mp < 3) {
    return;
  }

  hero.mp -= 3;
  const recovered = randomInt(8, 14);
  hero.hp = Math.min(hero.maxHp, hero.hp + recovered);
  addMessage(`${hero.name} は ホイミを となえた! HPが ${recovered} かいふくした。`, "good");
  updateStatus();
  updateBattleButtons();
  enemyStrike();
}

function guard() {
  if (!state.enemy) {
    return;
  }

  state.guarding = true;
  addMessage(`${state.hero.name} は みをまもっている。`, "system");
  enemyStrike();
}

function runAway() {
  if (!state.enemy) {
    return;
  }

  const success = Math.random() < 0.65;
  if (success) {
    addMessage(`${state.hero.name} は うまく にげだした!`, "system");
    state.enemy = null;
    state.guarding = false;
    render();
    return;
  }

  addMessage("しかし まわりこまれてしまった!", "bad");
  enemyStrike();
}

function restAtInn() {
  if (state.hero.gold < 8) {
    addMessage("ゴールドが たりない。", "bad");
    return;
  }

  state.hero.gold -= 8;
  state.hero.hp = state.hero.maxHp;
  state.hero.mp = state.hero.maxMp;
  addMessage("宿屋で ゆっくりやすんだ。 HPとMPが ぜんかいした。", "good");
  render();
}

function visitShop() {
  if (state.shopStockBought) {
    addMessage("どうぐ屋: 今日は もう うりきれだよ。", "system");
    return;
  }

  if (state.hero.gold < 18) {
    addMessage("どうぐ屋: 18G たりないみたいだね。", "bad");
    return;
  }

  state.hero.gold -= 18;
  state.hero.attack += 2;
  state.hero.defense += 1;
  state.shopStockBought = true;
  addMessage("どうぐ屋で どうのつるぎ と かわのたてを てにいれた!", "good");
  render();
}

function visitKing() {
  if (state.gameCleared) {
    addMessage("王様: よくぞ洞窟の魔物をしずめた! そなたこそ真の勇者だ。", "good");
    state.hero.gold += 50;
    state.gameCleared = false;
    render();
    return;
  }

  if (!state.kingVisited) {
    addMessage("王様: 草原で力をつけ、洞窟の主を倒してまいれ。", "system");
    state.kingVisited = true;
  } else {
    addMessage("王様: よい報せを待っておるぞ。", "system");
  }
}

function searchHerb() {
  const roll = Math.random();
  if (roll < 0.45) {
    const heal = randomInt(5, 10);
    state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + heal);
    addMessage(`やくそうを みつけた! HPが ${heal} かいふくした。`, "good");
  } else if (roll < 0.7) {
    const gold = randomInt(4, 10);
    state.hero.gold += gold;
    addMessage(`${gold} ゴールドを ひろった。`, "good");
  } else {
    addMessage("なにも みつからなかった。", "system");
  }
  render();
}

function openTreasure() {
  const roll = Math.random();
  if (roll < 0.35) {
    const gold = randomInt(12, 25);
    state.hero.gold += gold;
    addMessage(`たからばこを あけた! ${gold} ゴールドを てにいれた。`, "good");
  } else if (roll < 0.65) {
    state.hero.attack += 1;
    state.hero.defense += 1;
    addMessage("ちいさなメダルの加護を受けた! こうげきとぼうぎょが あがった。", "good");
  } else {
    addMessage("ミミックでは なかったが、はこは からっぽだった。", "system");
  }
  render();
}

function handleAction(action) {
  const actions = {
    goTown: () => moveTo("town"),
    goField: () => moveTo("field"),
    goCave: () => moveTo("cave"),
    visitKing,
    restAtInn,
    visitShop,
    searchHerb,
    openTreasure,
    startBattleField: () => startBattle("field"),
    startBattleCave: () => startBattle("cave"),
  };

  const callback = actions[action];
  if (callback) {
    callback();
  }
}

ui.attackButton.addEventListener("click", () => {
  if (!state.enemy) {
    return;
  }

  const finished = heroStrike();
  updateStatus();
  updateBattleButtons();
  if (!finished && state.enemy) {
    enemyStrike();
  }
  renderEnemy();
});

ui.spellButton.addEventListener("click", useHealSpell);
ui.guardButton.addEventListener("click", guard);
ui.runButton.addEventListener("click", runAway);
ui.restartButton.addEventListener("click", () => {
  state = createInitialState();
  ui.messageLog.innerHTML = "";
  addMessage("ぼうけんのしょが あたらしく きざまれた。", "system");
  render();
});

addMessage("ぼうけんのしょが つくられた。まずは王様に会おう。", "system");
render();
