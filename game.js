"use strict";

const board = document.querySelector("#board");
const stageList = document.querySelector("#stages");
const dialog = document.querySelector("#dialog");
const actions = document.querySelector("#actions");
const total = stages.reduce((sum, stage) => sum + stage.tasks.length, 0);
const symbols = ["♡", "✧", "✦", "♥"];
const consent = document.querySelector("#consent");
const consentPrompt = document.querySelector("#consent-prompt");
const reviewNotices = document.querySelector("#review-notices");
let agreed = false;

document.querySelector("#game-size").textContent = `${total} 颗任务雷，${stages.length} 个阶段`;
for (const text of notices) {
  const item = document.createElement("li");
  item.textContent = text;
  document.querySelector("#notices").append(item);
}

function showNotices() {
  consent.returnValue = "";
  consent.showModal();
}

reviewNotices.addEventListener("click", showNotices);
consent.addEventListener("close", () => {
  agreed = consent.returnValue === "agree";
  render();
  if (agreed) board.querySelector("button:not(:disabled)")?.focus();
  else reviewNotices.focus();
});
let deck;
let tiles;
let drawn;
let activeTile;

function shuffle(tasks) {
  const shuffled = [...tasks];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

function start() {
  agreed = false;
  deck = stages.flatMap(stage =>
    shuffle(stage.tasks).map(task => ({ ...task, stage: stage.name })));
  tiles = Array.from({ length: total }, () => ({ task: null, result: "" }));
  drawn = 0;
  render();
  showNotices();
}

function render() {
  const nextStage = deck[drawn]?.stage;

  consentPrompt.hidden = agreed;
  stageList.replaceChildren();
  board.replaceChildren();

  stages.forEach(({ name, tasks }, stageIndex) => {
    const countDrawn = deck.slice(0, drawn).filter(task => task.stage === name).length;
    const stage = document.createElement("li");
    const complete = countDrawn === tasks.length;
    const active = nextStage === name;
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
    count.textContent = `${countDrawn} / ${tasks.length}`;
    details.append(label, count);
    stage.append(icon, details);
    stageList.append(stage);
  });

  tiles.forEach((tile, index) => {
    const button = document.createElement("button");
    const state = !agreed ? "等待双方确认" : tile.result || (tile.task ? "已翻开，可重看" : "可翻开");
    button.type = "button";
    button.className = tile.task ? "tile revealed" : "tile";
    button.disabled = !agreed || Boolean(tile.result);
    button.textContent = tile.result === "已完成" ? "✓" :
      tile.result === "已跳过" ? "↷" : tile.task ? "○" : "✧";
    button.setAttribute("aria-label", `第 ${index + 1} 格，${state}`);
    button.addEventListener("click", () => reveal(tile, index));
    board.append(button);
  });

  document.querySelector("#stage-title").textContent =
    !agreed ? "等待双方确认" : nextStage ? `下一题 · ${nextStage}` : "全部揭晓 ♡";
  document.querySelector("#stage-hint").textContent =
    !agreed ? "阅读并同意注意事项后开始。" :
    nextStage ? "点击任意未翻开的格子，抽取下一题。" : "所有题目都已抽出，仍可重看未处理的任务。";
  document.querySelector("#counter").textContent = `${drawn} / ${total} 已翻开`;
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

function reveal(tile, index) {
  if (!agreed || dialog.open || tile.result) return;
  if (!tile.task) {
    tile.task = deck[drawn++];
    render();
    board.children[index].focus();
  }
  activeTile = tile;
  const { stage, role, text } = tile.task;
  openDialog(stage, role, text,
    action("跳过任务", "skip"), action("完成任务", "done", true));
}

document.querySelector("#rules").addEventListener("click", () => {
  let end = 0;
  const order = stages.map(({name, tasks}) => {
    const first = end + 1;
    end += tasks.length;
    return first === end ? `第 ${end} 题是${name}` : `第 ${first}–${end} 题是${name}`;
  }).join("，");
  openDialog("双人游戏", "游戏规则",
    `任意格子都可以先点。按首次翻开的顺序，${order}。关闭弹窗后，可以点同一格重看，也可以点新格继续抽题。双方都愿意时再进行任务，任何任务都可以跳过。`,
    action("知道了", "close", true));
});

document.querySelector("#reset").addEventListener("click", () => {
  openDialog("新一局", "重新开始？", "当前进度会清空，各阶段会分别重新洗牌。",
    action("取消", "close"), action("重新洗牌", "reset", true));
});

dialog.addEventListener("close", () => {
  const choice = dialog.returnValue;
  let nextFocus;
  if (choice === "reset") {
    start();
  }
  if (activeTile && (choice === "done" || choice === "skip")) {
    activeTile.result = choice === "done" ? "已完成" : "已跳过";
    render();
    nextFocus = board.querySelector("button:not(:disabled)") || document.querySelector("#reset");
  }
  activeTile = null;
  nextFocus?.focus();
});

start();
