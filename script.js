const camera = document.querySelector("#camera");
const result = document.querySelector("#result");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const stopButton = document.querySelector("#stop");

let GestureRecognizer;
let FilesetResolver;
let recognizer;
let stream;
let running = false;
let frameId;
let lastTime = -1;
let player = "";
let wins = 0;
let losses = 0;
let draws = 0;
const hands = ["グー", "チョキ", "パー"];
const testButtons = document.querySelectorAll("#testMode button");

const gestureLabels = {
    Closed_Fist: "グー ✊",
    Open_Palm: "パー 🖐️",
    Victory: "チョキ ✌️",
    Thumb_Up: "グッド 👍",
    Thumb_Down: "バッド 👎",
    Pointing_Up: "This 👆",
    ILoveYou: "Love 💛"
};

const defaultBackgroundColor = "#fff";

const gestureBackgroundColors = {
    Closed_Fist: "#ff0019",
    Open_Palm: "#008cff",
    Victory: "#00ff08",
    Thumb_Up: "#ffe600",
    Thumb_Down: "#ff9900",
    Pointing_Up: "#5900ff",
    ILoveYou: "#ff0059"
};

function getComputerHand() {

    const index =
        Math.floor(Math.random() * hands.length);

    return hands[index];

}

function judge(player, computer) {

    if (player === computer) {

        return "あいこ";

    } else if (
        (player === "グー" && computer === "チョキ") ||
        (player === "チョキ" && computer === "パー") ||
        (player === "パー" && computer === "グー")
    ) {

        return "勝ち";

    } else {

        return "負け";

    }

}

function showScore() {

    document.querySelector("#winCount").textContent = wins;
    document.querySelector("#loseCount").textContent = losses;
    document.querySelector("#drawCount").textContent = draws;

}

function updateScore(outcome) {

    if (outcome === "勝ち") {

        wins++;

    } else if (outcome === "負け") {

        losses++;

    } else if (outcome === "あいこ") {

        draws++;

    }

    showScore();

}

function playGame() {

    if (player === "") {

        alert("グー・チョキ・パーを出してください");

        return;

    }

    const computer = getComputerHand();
    const outcome = judge(player, computer);

    document.querySelector("#computerHand").textContent = computer;
    document.querySelector("#battleResult").textContent = outcome;

    updateScore(outcome);

}


function updatePlayer(gesture) {

    if (gesture === "Closed_Fist") {

        player = "グー";

    } else if (gesture === "Victory") {

        player = "チョキ";

    } else if (gesture === "Open_Palm") {

        player = "パー";

    } else {

        player = "";

    }
    document.querySelector("#playerHand").textContent =
        player || "未認識";

}

function setTestButtonsDisabled(disabled) {

    testButtons.forEach(button => {
        button.disabled = disabled;
    });

}

// AIモデルの準備
async function setupAI() {

    if (!GestureRecognizer || !FilesetResolver) {

        const visionTasks = await import(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs"
        );

        ({ GestureRecognizer, FilesetResolver } = visionTasks);

    }

    const vision =
        await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
        );

    recognizer =
        await GestureRecognizer.createFromOptions(vision, {

            baseOptions: {
                modelAssetPath:
                    "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task"
            },

            runningMode: "VIDEO",
            numHands: 1

        });

}

// カメラの起動
async function startCamera() {

    if (running) return;

    startButton.disabled = true;
    stopButton.disabled = true;

    try {

        status.textContent = "AIモデルを準備しています…";

        if (!recognizer) {
            await setupAI();
        }

        stream =
            await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "user"
                },
                audio: false
            });

        camera.srcObject = stream;
        await camera.play();

        lastTime = -1;
        running = true;
        setTestButtonsDisabled(true);

        status.textContent = "カメラ起動中";
        stopButton.disabled = false;

        detectGesture();

    } catch (error) {

        stopCamera();
        status.textContent = error.message;
        console.error(error);

    }

}

// AIによるジェスチャー認識
function detectGesture() {

    if (!running) return;

    if (
        camera.readyState >= 2 &&
        camera.currentTime !== lastTime
    ) {

        lastTime = camera.currentTime;

        const prediction =
            recognizer.recognizeForVideo(
                camera,
                performance.now()
            );

        const hand = prediction.gestures[0]?.[0];

        if (hand) {

            const gesture = hand.categoryName;

            updatePlayer(gesture);


            // 認識結果を表示
            result.textContent =
                gestureLabels[gesture] ?? "未認識";

            document.body.style.backgroundColor =
                gestureBackgroundColors[gesture] ?? defaultBackgroundColor;

            score.textContent =
                Math.round(hand.score * 100) + "%";

        } else {

            result.textContent = "未認識";
            score.textContent = "";
            document.body.style.backgroundColor = defaultBackgroundColor;
            updatePlayer("");

        }

    }

    frameId = requestAnimationFrame(detectGesture);

}

// カメラ停止
function stopCamera() {

    running = false;

    cancelAnimationFrame(frameId);

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    camera.srcObject = null;

    result.textContent = "未認識";
    score.textContent = "";
    status.textContent = "カメラ停止中";
    document.body.style.backgroundColor = defaultBackgroundColor;
    updatePlayer("");
    setTestButtonsDisabled(false);

    startButton.disabled = false;
    stopButton.disabled = true;

}

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);

document.querySelector("#battleButton")
    .addEventListener("click", playGame);

document.querySelector("#resetScore")
    .addEventListener("click", function () {

        wins = 0;
        losses = 0;
        draws = 0;

        showScore();

        document.querySelector("#computerHand").textContent = "未選択";
        document.querySelector("#battleResult").textContent = "対戦待ち";

    });

document.querySelector("#testRock")
    .addEventListener("click", function () {

        if (running) return;

        updatePlayer("Closed_Fist");

    });

document.querySelector("#testScissors")
    .addEventListener("click", function () {

        if (running) return;

        updatePlayer("Victory");

    });

document.querySelector("#testPaper")
    .addEventListener("click", function () {

        if (running) return;

        updatePlayer("Open_Palm");

    });

stopButton.disabled = true;
setTestButtonsDisabled(false);
