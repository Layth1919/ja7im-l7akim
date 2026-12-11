import { addNews, getWaitMinutes, COOLDOWN_MINUTES } from "./news-data.js";

const form = document.getElementById("form");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const imageInput = document.getElementById("image");
const preview = document.getElementById("preview");
const messageEl = document.getElementById("message");
const submitBtn = document.getElementById("submit");

// sizes of the 2 pictures saved in Firestore
// (maxSide = longest side in pixels, maxChars = max length of the saved text)
const BIG = { maxSide: 900, maxChars: 600000 };
const SMALL = { maxSide: 320, maxChars: 50000 };

const MAX_FILE_MB = 15;

// ---------- message under the form ----------
function setMessage(text, kind) {
  messageEl.textContent = text;
  messageEl.className = "message" + (kind ? " " + kind : "");
}

// ---------- preview of the chosen picture ----------
imageInput.addEventListener("change", function () {
  const file = imageInput.files[0];

  if (!file) {
    preview.hidden = true;
    return;
  }

  if (!file.type.startsWith("image/") || file.size > MAX_FILE_MB * 1024 * 1024) {
    imageInput.value = "";
    preview.hidden = true;
    setMessage("Please choose a picture smaller than " + MAX_FILE_MB + " MB.", "error");
    return;
  }

  setMessage("");
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
});

// ---------- picture -> small JPEG text ----------
function loadImage(file) {
  return new Promise(function (resolve, reject) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error("bad picture"));
    };
    img.src = url;
  });
}

// shrinks the picture (in the browser) and returns "data:image/jpeg;base64,..."
// or null if it is still too big even with the lowest quality
function shrink(img, options) {
  const scale = Math.min(1, options.maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // transparent pictures (png) get a white background
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  // lower the quality until the text is small enough
  for (let quality = 0.85; quality >= 0.4; quality -= 0.1) {
    const text = canvas.toDataURL("image/jpeg", quality);
    if (text.length <= options.maxChars) return text;
  }
  return null;
}

// ---------- submit ----------
form.addEventListener("submit", async function (event) {
  event.preventDefault();

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const file = imageInput.files[0];

  if (!title || !description || !file) {
    setMessage("Please fill the title, the description and choose a picture.", "error");
    return;
  }

  submitBtn.disabled = true;
  setMessage("Sending...");

  try {
    // one news every 10 minutes
    const wait = await getWaitMinutes();
    if (wait > 0) {
      setMessage("Please wait " + wait + " minute(s) before adding another news.", "error");
      return;
    }

    const img = await loadImage(file);
    const image = shrink(img, BIG);
    const thumb = shrink(img, SMALL);

    if (!image || !thumb) {
      setMessage("This picture is too heavy, please choose another one.", "error");
      return;
    }

    await addNews({ title: title, description: description, thumb: thumb, image: image });

    form.reset();
    preview.hidden = true;

    setMessage("News published ✓ ", "ok");
    const link = document.createElement("a");
    link.href = "news.html";
    link.textContent = "See the news";
    messageEl.appendChild(link);
  } catch (error) {
    if (error && error.code === "permission-denied") {
      setMessage(
        "Refused: wait " + COOLDOWN_MINUTES + " minutes between two news, or the text or picture is too big.",
        "error"
      );
    } else {
      setMessage("Could not publish, please try again.", "error");
    }
  } finally {
    submitBtn.disabled = false;
  }
});
