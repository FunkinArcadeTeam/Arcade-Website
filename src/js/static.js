const canvas = document.querySelector("#nav-pattern");
const ctx = canvas.getContext("2d");

const text = "ARCADE";
const font = '100 30px "5by7", sans-serif';

const gap = 30;
const speed = 20; // pixels por segundo

let textWidth = 0;
let offset = 0;
let lastTime = 0;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.font = font;
  textWidth = ctx.measureText(text).width + gap;
}

function animate(time) {
  if (!lastTime) lastTime = time;

  const delta = (time - lastTime) / 1000;
  lastTime = time;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  offset = (offset + speed * delta) % textWidth;

  ctx.clearRect(0, 0, width, height);

  ctx.font = font;
  ctx.fillStyle = "#322f3c";
  ctx.textBaseline = "middle";

  const count = Math.ceil(width / textWidth) + 2;

  for (let i = 0; i < count; i++) {
    const x = i * textWidth - offset;

    ctx.fillText(text, x, height / 2);
  }

  requestAnimationFrame(animate);
}

document.fonts.ready.then(() => {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  requestAnimationFrame(animate);
});
