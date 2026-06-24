let config = null;

let player = null;
let playerReady = false;

let volume = 50;
let lastVideoId = null;

let isShuffle = true;
let isLoop = true;

let volumeOverlayTimer = null;

console.log("player.js loaded");

function openMenu() {
  showActionOverlay("Menu button pressed");
}

function toggleMode() {
  showActionOverlay("Mode toggle pressed");
}

function showVolumeOverlay() {
    document.getElementById("volumeNumber").textContent = volume;

    document.getElementById("volumeBarFill").style.width = `${volume}%`;

    const overlay = document.getElementById("volumeOverlay");
    overlay.classList.remove("hidden");

    if (volumeOverlayTimer) {
        clearTimeout(volumeOverlayTimer);
    }

    volumeOverlayTimer = setTimeout(() => {
        overlay.classList.add("hidden");
    }, 1500);
}

window.onYouTubeIframeAPIReady = async function () {
  console.log("YouTube API ready");

  try {
    await loadConfig();
    console.log("config loaded", config);

    player = new YT.Player("player", {
      height: "1",
      width: "1",
      playerVars: {
        listType: "playlist",
        list: config.playlistId,
        autoplay: 0,
        controls: 0,
        origin: window.location.origin
      },
      events: {
        onReady: () => {
          console.log("Player ready event fired");

          playerReady = true;

          volume = config.defaultVolume ?? 50;
          isShuffle = config.shuffle ?? true;
          isLoop = config.loop ?? true;

          player.setVolume(volume);

          setTimeout(() => {
            applyPlaybackMode();
            updateUI();
          }, 500);

          setStatus("Player ready");
        },
        onStateChange: (event) => {
          if (
            event.data === YT.PlayerState.CUED ||
            event.data === YT.PlayerState.PLAYING
          ) {
            applyPlaybackMode();
          }

          updateUI();
        },
        onError: (event) => {
          console.error("YouTube error:", event.data);
          setStatus("YouTube error: " + event.data);
        }
      }
    });
  } catch (error) {
    console.error(error);
    setStatus("Init error: " + error.message);
  }
};

async function loadConfig() {
  const response = await fetch("config.json");

  if (!response.ok) {
    throw new Error("config.json을 불러오지 못했습니다.");
  }

  config = await response.json();
}

function applyPlaybackMode() {
  if (!player || !playerReady) return;

  player.setLoop(isLoop);
  player.setShuffle(isShuffle);
}

function playPause() {
  if (!isPlayerAvailable()) return;

  const state = player.getPlayerState();

  if (state === YT.PlayerState.PLAYING) {
    player.pauseVideo();
  } else {
    player.playVideo();
  }

  updateUI();
}

function isPlayerAvailable() {
  if (!player || !playerReady) {
    setStatus("Player loading...");
    return false;
  }

  return true;
}

function nextTrack() {
  if (!isPlayerAvailable()) return;

  player.nextVideo();
  setTimeout(updateUI, 500);
}

function prevTrack() {
  if (!isPlayerAvailable()) return;

  player.previousVideo();
  setTimeout(updateUI, 500);
}

function volumeUp() {
  if (!isPlayerAvailable()) return;

  volume = Math.min(100, volume + 5);
  player.setVolume(volume);
  showVolumeOverlay();
  updateUI();
}

function volumeDown() {
  if (!isPlayerAvailable()) return;

  volume = Math.max(0, volume - 5);
  player.setVolume(volume);
  showVolumeOverlay();
  updateUI();
}

function formatTime(sec) {
    sec = Math.floor(sec || 0);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
}

function getThumbnailUrl(videoId) {
    return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
}

function updateUI() {
    if (!player || !playerReady || !player.getVideoData) return;

    const data = player.getVideoData();

    const title = data.title || "제목 없음";
    const artist = data.author || "알 수 없음";
    const videoId = data.video_id;

    const currentTime = player.getCurrentTime ? player.getCurrentTime() : 0;
    const duration = player.getDuration ? player.getDuration() : 0;
    const ratio = duration > 0 ? currentTime / duration : 0;

    const state = player.getPlayerState();
    const stateText = getStateText(state);

    document.getElementById("modeText").textContent =
        state === YT.PlayerState.PLAYING ? "YT ▶" : "YT ▌▌";

    setScrollingText("titleText", title);
    setScrollingText("artistText", artist);

    document.getElementById("time").textContent =
        `${formatTime(currentTime)}/${formatTime(duration)}`;

    document.getElementById("progressFill").style.width =
        `${Math.min(100, Math.max(0, ratio * 100))}%`;

    if (videoId && videoId !== lastVideoId) {
        lastVideoId = videoId;
        document.getElementById("thumbnail").src = getThumbnailUrl(videoId);
    }

    setStatus(`${stateText} / Shuffle / Loop / Vol ${volume}`);
}

function setScrollingText(elementId, text) {
    const el = document.getElementById(elementId);
    const parent = el.parentElement;

    if (el.textContent === text) return;

    el.classList.remove("scrolling");
    el.style.animationDuration = "";
    el.style.setProperty("--scroll-distance", "0px");
    el.style.transform = "translateX(0)";
    el.textContent = text;

    requestAnimationFrame(() => {
        const textWidth = el.scrollWidth;
        const boxWidth = parent.clientWidth;

        if (textWidth <= boxWidth) {
            return;
        }

        const distance = textWidth - boxWidth + 12;

        el.style.setProperty("--scroll-distance", `-${distance}px`);

        const duration = Math.max(4, distance / 10);
        el.style.animationDuration = `${duration}s`;

        el.classList.add("scrolling");
    });
}

function getStateText(state) {
    switch (state) {
        case YT.PlayerState.PLAYING:
            return "Playing";
        case YT.PlayerState.PAUSED:
            return "Paused";
        case YT.PlayerState.BUFFERING:
            return "Buffering";
        case YT.PlayerState.ENDED:
            return "Ended";
        case YT.PlayerState.CUED:
            return "Cued";
        default:
            return "Ready";
    }
}

function setStatus(text) {
    document.getElementById("statusLine").textContent = text;
}

function openMenu() {
    setStatus("Menu button pressed");
}

function toggleMode() {
    setStatus("Mode toggle pressed");
}

setInterval(updateUI, 1000);

document.addEventListener("keydown", (event) => {
  const tagName = event.target.tagName.toLowerCase();

  if (tagName === "input" || tagName === "textarea") {
    return;
  }

  switch (event.key) {
    case "ArrowLeft":
      event.preventDefault();
      prevTrack();
      showActionOverlay("LEFT / Prev");
      break;

    case "Enter":
      event.preventDefault();
      playPause();
      showActionOverlay("CENTER / Play Pause");
      break;

    case "ArrowRight":
      event.preventDefault();
      nextTrack();
      showActionOverlay("RIGHT / Next");
      break;

    case "ArrowUp":
      event.preventDefault();
      volumeUp();
      break;

    case "ArrowDown":
      event.preventDefault();
      volumeDown();
      break;

    case " ":
      event.preventDefault();
      openMenu();
      showActionOverlay("ENC CLICK / Menu");
      break;

    case "m":
    case "M":
      event.preventDefault();
      toggleMode();
      break;
  }
});