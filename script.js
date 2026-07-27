// ==============================
// お客さん向けの内容はここを書き換える
// メッセージ内の改行もそのまま表示されます
// ==============================
const defaultCardData = {
  recipientName: "Emily",
  message: "Wishing you a wonderful birthday filled with happiness, laughter, and beautiful memories.",
  senderName: "Sarah"
};

const cardDataLimits = {
  recipientName: 30,
  message: 200,
  senderName: 40
};

function isValidCardData(data) {
  return (
    data &&
    typeof data.recipientName === "string" &&
    data.recipientName.trim().length > 0 &&
    data.recipientName.length <= cardDataLimits.recipientName &&
    typeof data.message === "string" &&
    data.message.trim().length > 0 &&
    data.message.length <= cardDataLimits.message &&
    typeof data.senderName === "string" &&
    data.senderName.trim().length > 0 &&
    data.senderName.length <= cardDataLimits.senderName
  );
}

function normalizeCardData(data) {
  return {
    recipientName: data.recipientName.trim(),
    message: data.message.trim(),
    senderName: data.senderName.trim()
  };
}

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(paddedBase64);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));

  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function loadCardData() {
  const hashParams = new URLSearchParams(window.location.hash.slice(1));

  if (hashParams.has("d")) {
    try {
      const encodedData = hashParams.get("d");

      if (!encodedData || encodedData.length > 2000 || !/^[A-Za-z0-9_-]+$/.test(encodedData)) {
        return { ...defaultCardData };
      }

      const giftData = JSON.parse(decodeBase64Url(encodedData));

      if (giftData.v === 1 && isValidCardData(giftData)) {
        return normalizeCardData(giftData);
      }
    } catch (error) {
      console.warn("Gift link data could not be loaded.", error);
    }

    return { ...defaultCardData };
  }

  const isPreview = new URLSearchParams(window.location.search).get("preview") === "1";

  if (!isPreview) {
    return { ...defaultCardData };
  }

  try {
    const previewData = {
      recipientName: sessionStorage.getItem("recipientName"),
      message: sessionStorage.getItem("message"),
      senderName: sessionStorage.getItem("senderName")
    };

    if (isValidCardData(previewData)) {
      return normalizeCardData(previewData);
    }
  } catch (error) {
    console.warn("Card preview data could not be loaded.", error);
  }

  return { ...defaultCardData };
}

const cardData = loadCardData();

const scenes = Array.from(document.querySelectorAll(".scene"));
const scene1 = document.querySelector(".scene-1");
const scene2 = document.querySelector(".scene-2");
const scene3 = document.querySelector(".scene-3");
const scene4 = document.querySelector(".scene-4");
const scene5 = document.querySelector(".scene-5");
const noteCovers = Array.from(document.querySelectorAll(".note-cover"));
const music = document.getElementById("birthdayMusic");
const musicToggle = document.getElementById("musicToggle");
const finalName = document.getElementById("finalName");
const confettiLayer = document.getElementById("confettiLayer");
const readMessageButton = document.getElementById("readMessageButton");
const replayButton = document.getElementById("replayButton");
const messageGreeting = document.getElementById("messageGreeting");
const messageBody = document.getElementById("messageBody");
const messageSender = document.getElementById("messageSender");
const messageArea = document.querySelector(".message-area");
const messageContent = document.querySelector(".message-content");

let currentScene = 1;
let hasStarted = false;
let scene2Timer = null;
let finalTimer = null;
let musicEnabled = false;
const finalSceneDelay = 2000;
const openedNotes = new Set();

function renderFinalName() {
  const recipientName = cardData.recipientName.trim();

  finalName.textContent = recipientName;
  fitText(finalName, {
    maxFontSize: Math.min(70, finalName.parentElement.clientWidth * 0.155),
    minFontSize: 25
  });
}

function renderMessage() {
  messageGreeting.textContent = `Dear ${cardData.recipientName},`;
  messageBody.textContent = cardData.message;
  messageSender.textContent = cardData.senderName;
  messageArea.classList.toggle("is-long", cardData.message.length >= 160);
  fitMessageCard();
}

function fitText(element, { maxFontSize, minFontSize }) {
  element.style.fontSize = `${maxFontSize}px`;

  while (
    element.style.fontSize !== `${minFontSize}px` &&
    (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1)
  ) {
    const nextSize = Math.max(minFontSize, parseFloat(element.style.fontSize) - 1);
    element.style.fontSize = `${nextSize}px`;
  }
}

function fitMessageCard() {
  const maximumSize = messageArea.classList.contains("is-long")
    ? Math.min(16, scene5.clientWidth * 0.04)
    : Math.min(17.5, scene5.clientWidth * 0.044);
  const minimumSize = 11.5;

  messageContent.style.fontSize = `${maximumSize}px`;

  while (
    parseFloat(messageContent.style.fontSize) > minimumSize &&
    messageContent.scrollHeight > messageArea.clientHeight + 1
  ) {
    const nextSize = Math.max(
      minimumSize,
      parseFloat(messageContent.style.fontSize) - 0.5
    );
    messageContent.style.fontSize = `${nextSize}px`;
  }
}

function showScene(sceneNumber) {
  currentScene = sceneNumber;
  scenes.forEach((scene) => {
    scene.classList.toggle("is-active", scene.dataset.scene === String(sceneNumber));
  });

  if (sceneNumber === 2) {
    scheduleScene3();
  }

  if (sceneNumber === 4) {
    launchConfetti();
  }
}

function playMusic() {
  musicEnabled = true;
  music.muted = false;
  const playAttempt = music.play();

  if (playAttempt) {
    playAttempt.catch((error) => {
      console.error("Music playback failed:", error);
    });
  }

  updateMusicButton();
}

function pauseMusic() {
  musicEnabled = false;
  music.pause();
  updateMusicButton();
}

function updateMusicButton() {
  musicToggle.textContent = musicEnabled ? "Music ON" : "Music OFF";
  musicToggle.setAttribute("aria-pressed", String(musicEnabled));
}

function scheduleScene3() {
  if (scene2Timer) return;

  scene2Timer = window.setTimeout(() => {
    showScene(3);
  }, 2000);
}

function scheduleFinale() {
  if (finalTimer || openedNotes.size < noteCovers.length) return;

  finalTimer = window.setTimeout(() => {
    showScene(4);
  }, finalSceneDelay);
}

function openNote(noteCover) {
  const noteIndex = noteCover.dataset.note;

  if (openedNotes.has(noteIndex) || currentScene !== 3) return;

  openedNotes.add(noteIndex);
  noteCover.classList.add("is-open");
  noteCover.setAttribute("aria-label", "Opened birthday note");
  scheduleFinale();
}

function launchConfetti() {
  if (!confettiLayer || confettiLayer.childElementCount > 0) return;

  const colors = ["#ff8fbb", "#ffd45f", "#72d7ff", "#b894ff", "#ffffff"];
  const amount = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 8 : 26;

  for (let i = 0; i < amount; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.65}s`;
    piece.style.setProperty("--fall-duration", `${2.7 + Math.random() * 1.8}s`);
    piece.style.setProperty("--drift", `${Math.random() * 80 - 40}px`);
    confettiLayer.appendChild(piece);
  }
}

function resetCard() {
  window.clearTimeout(scene2Timer);
  window.clearTimeout(finalTimer);
  scene2Timer = null;
  finalTimer = null;
  currentScene = 1;
  hasStarted = false;
  openedNotes.clear();

  noteCovers.forEach((noteCover) => {
    noteCover.classList.remove("is-open");
    noteCover.setAttribute("aria-label", noteCover.dataset.originalLabel);
  });

  if (confettiLayer) {
    confettiLayer.replaceChildren();
  }

  music.currentTime = 0;

  showScene(1);
}

scene1.addEventListener("click", () => {
  if (hasStarted) return;

  hasStarted = true;
  playMusic();

  window.setTimeout(() => {
    showScene(2);
  }, 380);
});

musicToggle.addEventListener("click", (event) => {
  event.stopPropagation();

  if (musicEnabled) {
    pauseMusic();
  } else {
    playMusic();
  }
});

noteCovers.forEach((noteCover) => {
  noteCover.dataset.originalLabel = noteCover.getAttribute("aria-label");
  noteCover.addEventListener("click", () => openNote(noteCover));
});

readMessageButton.addEventListener("click", (event) => {
  event.stopPropagation();
  showScene(5);
});

replayButton.addEventListener("click", (event) => {
  event.stopPropagation();
  resetCard();
});

renderFinalName();
renderMessage();
updateMusicButton();

window.addEventListener("resize", () => {
  renderFinalName();
  fitMessageCard();
});
