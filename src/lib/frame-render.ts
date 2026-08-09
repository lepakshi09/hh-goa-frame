export type CardData = {
  name: string;
  role: string;
  title: string;
};

const PURPLE = "#7b2ff7";
const MAGENTA = "#c026a8";
const ORANGE = "#ff7a18";
const AMBER = "#ffc23d";
const LIME = "#c6f432";
const INK = "#1b0725";

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function sunsetGradient(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, PURPLE);
  g.addColorStop(0.45, MAGENTA);
  g.addColorStop(0.8, ORANGE);
  g.addColorStop(1, AMBER);
  return g;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  family: string,
  startSize: number,
  weight = "400",
) {
  let size = startSize;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 12);
  return size;
}

export function renderProfileFrame(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
) {
  const S = 1080;
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, S, S);

  // gradient backdrop
  ctx.fillStyle = sunsetGradient(ctx, S, S);
  ctx.fillRect(0, 0, S, S);

  // photo inside rounded window
  const pad = 54;
  const bandH = 150;
  const winX = pad;
  const winY = pad;
  const winW = S - pad * 2;
  const winH = S - pad * 2 - bandH;
  ctx.save();
  roundRectPath(ctx, winX, winY, winW, winH, 48);
  ctx.clip();
  drawCover(ctx, img, winX, winY, winW, winH);
  ctx.restore();

  // subtle inner stroke
  ctx.save();
  roundRectPath(ctx, winX, winY, winW, winH, 48);
  ctx.lineWidth = 8;
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.stroke();
  ctx.restore();

  // bottom band
  const bandY = winY + winH + 26;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const size = fitText(
    ctx,
    "HACKER HOUSE GOA 2026",
    winW - 260,
    "'Archivo Black', sans-serif",
    72,
  );
  ctx.font = `${size}px 'Archivo Black', sans-serif`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("HACKER HOUSE GOA 2026", winX + 6, bandY + 44);

  // lime tag pill
  const tag = "#FrameInGoa";
  ctx.font = "700 38px 'Space Grotesk', sans-serif";
  const tw = ctx.measureText(tag).width;
  const pillW = tw + 56;
  const pillH = 68;
  const pillX = winX + 4;
  const pillY = bandY + 76;
  ctx.fillStyle = LIME;
  roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillText(tag, pillX + 28, pillY + pillH / 2 + 2);

  // right side sun mark
  ctx.beginPath();
  ctx.arc(S - pad - 46, bandY + 78, 42, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fill();
  ctx.font = "700 26px 'Space Grotesk', sans-serif";
  ctx.fillStyle = ORANGE;
  ctx.textAlign = "center";
  ctx.fillText("GOA", S - pad - 46, bandY + 80);
}

export function renderIdCard(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  data: CardData,
) {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = sunsetGradient(ctx, W, H);
  ctx.fillRect(0, 0, W, H);

  // decorative sun arcs
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = "#ffffff";
  for (let i = 0; i < 5; i++) {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(W - 80, 120, 140 + i * 70, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // card
  const cx = 70;
  const cy = 90;
  const cw = W - 140;
  const ch = H - 180;
  ctx.save();
  ctx.shadowColor = "rgba(30,0,45,0.35)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = "rgba(20,4,30,0.55)";
  roundRectPath(ctx, cx, cy, cw, ch, 56);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, cx, cy, cw, ch, 56);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.stroke();
  ctx.restore();

  // header
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const hSize = fitText(
    ctx,
    "HACKER HOUSE GOA 2026",
    cw - 120,
    "'Archivo Black', sans-serif",
    54,
  );
  ctx.font = `${hSize}px 'Archivo Black', sans-serif`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("HACKER HOUSE GOA 2026", cx + 56, cy + 82);
  ctx.font = "500 30px 'Space Grotesk', sans-serif";
  ctx.fillStyle = LIME;
  ctx.fillText("BUILDER ID CARD", cx + 56, cy + 132);

  // photo
  const pX = cx + 56;
  const pY = cy + 180;
  const pW = cw - 112;
  const pH = 620;
  ctx.save();
  roundRectPath(ctx, pX, pY, pW, pH, 40);
  ctx.clip();
  drawCover(ctx, img, pX, pY, pW, pH);
  ctx.restore();
  ctx.save();
  roundRectPath(ctx, pX, pY, pW, pH, 40);
  ctx.lineWidth = 6;
  ctx.strokeStyle = LIME;
  ctx.stroke();
  ctx.restore();

  // details
  let ty = pY + pH + 78;
  const nSize = fitText(
    ctx,
    data.name || "Your Name",
    pW,
    "'Archivo Black', sans-serif",
    74,
  );
  ctx.font = `${nSize}px 'Archivo Black', sans-serif`;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText(data.name || "Your Name", pX, ty);

  ty += 66;
  const rSize = fitText(
    ctx,
    data.role || "Builder",
    pW,
    "'Space Grotesk', sans-serif",
    40,
    "600",
  );
  ctx.font = `600 ${rSize}px 'Space Grotesk', sans-serif`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText(data.role || "Builder", pX, ty);

  // title pill
  if (data.title) {
    ty += 76;
    const tSize = fitText(
      ctx,
      data.title,
      pW - 60,
      "'Space Grotesk', sans-serif",
      36,
      "700",
    );
    ctx.font = `700 ${tSize}px 'Space Grotesk', sans-serif`;
    const tw = ctx.measureText(data.title).width;
    const pillH = 70;
    ctx.fillStyle = LIME;
    roundRectPath(ctx, pX, ty - pillH / 2, tw + 56, pillH, pillH / 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(data.title, pX + 28, ty + 2);
  }

  // footer tag
  ctx.font = "700 34px 'Space Grotesk', sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText("#FrameInGoa", W / 2, cy + ch - 52);
}

const ADJ = [
  "Midnight",
  "Caffeinated",
  "Sunset",
  "Feral",
  "Zero-Bug",
  "Terminal",
  "Beachside",
  "Turbo",
  "Prompt-Slinging",
  "Latency-Hating",
];
const NOUN = [
  "Ship Captain",
  "Bug Whisperer",
  "Demo Day Legend",
  "Merge Conflict Tamer",
  "Prototype Alchemist",
  "Vibe Architect",
  "Deploy Goblin",
  "Refactor Monk",
  "Edge Case Hunter",
  "Coconut-Powered Hacker",
];

export function randomBuilderTitle() {
  const a = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n = NOUN[Math.floor(Math.random() * NOUN.length)];
  return `${a} ${n}`;
}
