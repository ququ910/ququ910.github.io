"use strict";

const board = document.querySelector("#board");
const stageList = document.querySelector("#stages");
const dialog = document.querySelector("#dialog");
const actions = document.querySelector("#actions");
const total = stages.reduce((sum, stage) => sum + stage.tasks.length, 0);
const symbols = ["♡", "✧", "✦"];
let rounds;
let activeTile;
let nextFocus;

function shuffle(tasks) {
  const shuffled = [...tasks];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled.map(task => ({ ...task, result: "" }));
}

function start() {
  rounds = stages.map(stage => shuffle(stage.tasks));
  render();
}

function render() {
  const counts = rounds.map(round => round.filter(tile => tile.result).length);
  const current = rounds.findIndex((round, index) => counts[index] < round.length);
  const handled = counts.reduce((sum, count) => sum + count, 0);

  stageList.replaceChildren();
  board.replaceChildren();
  let position = 0;

  rounds.forEach((round, stageIndex) => {
    const stage = document.createElement("li");
    const complete = counts[stageIndex] === round.length;
    const active = current === stageIndex;
    const name = stages[stageIndex].name;
    stage.className = active ? "stage active" : complete ? "stage complete" : "stage";
    if (active) stage.setAttribute("aria-current", "step");

    const icon = document.createElement("span");
    icon.className = "stage-symbol";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = complete ? "✓" : symbols[stageIndex];
    const details = document.createElement("div");
    const label = document.createElement("span");
    label.className = "stage-name";
    label.textContent = name;
    const count = document.createElement("span");
    count.className = "stage-count";
    count.textContent = active ? `${counts[stageIndex]} / ${round.length}` :
      complete ? "已通关" : `未解锁 · ${round.length} 颗`;
    details.append(label, count);
    stage.append(icon, details);
    stageList.append(stage);

    round.forEach(tile => {
      position++;
      const button = document.createElement("button");
      const state = tile.result || (active ? "可翻开" : "未解锁");
      button.type = "button";
      button.className = tile.result ? "tile handled" : active ? "tile" : "tile locked";
      button.disabled = Boolean(tile.result) || !active;
      button.textContent = tile.result === "已完成" ? "✓" :
        tile.result === "已跳过" ? "↷" : active ? "✧" : "·";
      button.setAttribute("aria-label", `第 ${position} 颗雷，${name}，${state}`);
      button.addEventListener("click", () => reveal(tile, name));
      board.append(button);
    });
  });

  document.querySelector("#stage-title").textContent =
    current === -1 ? "全部通关 ♡" : `当前阶段 · ${stages[current].name}`;
  document.querySelector("#stage-hint").textContent =
    current === -1 ? "你们已经翻完了全部任务雷。" : "任选一颗亮起的雷，揭晓任务。";
  document.querySelector("#counter").textContent = `${handled} / ${total} 已处理`;
}

function action(label, value, primary = false) {
  const button = document.createElement("button");
  button.type = "submit";
  button.value = value;
  button.className = primary ? "primary" : "quiet";
  button.textContent = label;
  return button;
}

function openDialog(label, title, text, ...buttons) {
  document.querySelector("#dialog-label").textContent = label;
  document.querySelector("#dialog-title").textContent = title;
  document.querySelector("#dialog-text").textContent = text;
  actions.replaceChildren(...buttons);
  dialog.returnValue = "";
  dialog.showModal();
}

function reveal(tile, stage) {
  activeTile = tile;
  openDialog(stage, tile.role, tile.text,
    action("跳过任务", "skip"), action("完成任务", "done", true));
}

document.querySelector("#rules").addEventListener("click", () => {
  openDialog("双人游戏", "游戏规则",
    "轮流点开当前阶段任意一颗亮起的雷。双方都愿意时再进行任务，也可以跳过或关闭弹窗稍后再玩。当前阶段的任务全部完成或跳过后，会自动解锁下一阶段。重新开始会重新打乱各阶段内的任务。",
    action("知道了", "close", true));
});

document.querySelector("#reset").addEventListener("click", () => {
  openDialog("新一局", "重新开始？", "当前进度会清空，三个阶段会分别重新洗牌。",
    action("取消", "close"), action("重新洗牌", "reset", true));
});

dialog.addEventListener("close", () => {
  const choice = dialog.returnValue;
  if (choice === "reset") {
    start();
    nextFocus = board.querySelector("button:not(:disabled)");
  }
  if (activeTile && (choice === "done" || choice === "skip")) {
    activeTile.result = choice === "done" ? "已完成" : "已跳过";
    render();
    nextFocus = board.querySelector("button:not(:disabled)") || document.querySelector("#reset");
  }
  activeTile = null;
  nextFocus?.focus();
  nextFocus = null;
});

start();
