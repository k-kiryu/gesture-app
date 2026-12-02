import {
    GestureRecognizer,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs";

const camera = document.querySelector("#camera");
const result = document.querySelector("#result");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const stopButton = document.querySelector("#stop");

let recognizer;
let stream;
let running = false;
let frameId;
let lastTime = -1;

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

// AIモデルの準備
async function setupAI() {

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

    startButton.disabled = false;
    stopButton.disabled = true;

}

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);

stopButton.disabled = true;
