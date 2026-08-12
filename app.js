const TITLES = [
  "Chaos Engineer of the Beach", "Vibe Coder", "Merge Conflict Survivor",
  "Bug Hunter on Holiday", "Pixel Pusher of Paradise", "Ship It, Then Swim",
  "Chief Coconut Architect", "Runtime Nomad", "Commit & Chill Specialist",
  "Sunset Systems Engineer", "Frontend Free Diver", "Backend Beachcomber",
  "API Alchemist", "CSS Sorcerer", "Cloud Walker", "Debugging in Flip-Flops",
  "The Human Hotfix", "Production Survivor", "Terminal on Tour",
  "Code, Coffee & Coastlines", "Open Source Sunseeker",
  "Full-Stack Sandcastle Builder", "Deploy First, Ask Later",
  "Refactoring the Tropics", "Senior Googler of Goa"
];

const MAX_MB = 15, W = 1080, H = 1350;
let cropper = null;
let imageUrl = "";
let outputUrl = "";
let titleOffset = 0;

const $ = id => document.getElementById(id);
const fileInput = $("fileInput");
const dropzone = $("dropzone");
const cropImage = $("cropImage");
const cropSection = $("cropSection");
const zoom = $("zoom");
const nameInput = $("name");
const stackInput = $("stack");
const titleEl = $("builderTitle");
const generateBtn = $("generate");
const badgePreview = $("badgePreview");
const emptyPreview = $("emptyPreview");
const downloadBtn = $("download");
const shareXBtn = $("shareX");
const message = $("message");

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function getTitle() {
  const h = hashString(`${nameInput.value.trim().toLowerCase()}|${stackInput.value.trim().toLowerCase()}`);
  return TITLES[(h + titleOffset) % TITLES.length];
}
function updateTitle() { titleEl.textContent = getTitle(); }
nameInput.addEventListener("input", updateTitle);
stackInput.addEventListener("input", updateTitle);
$("reroll").addEventListener("click", () => { titleOffset = (titleOffset + 1) % TITLES.length; updateTitle(); });

function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = `message ${type}`;
}
function clearMessage() { message.className = "message hidden"; }

async function normalizeFile(file) {
  const type = (file.type || "").toLowerCase(), n = file.name.toLowerCase();
  const ok = ["image/jpeg","image/png","image/webp","image/heic","image/heif"].includes(type) || n.endsWith(".heic") || n.endsWith(".heif");
  if (!ok) throw new Error("Please choose a JPG, PNG, WEBP, or HEIC photo.");
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`That file is larger than ${MAX_MB} MB.`);
  if (type === "image/heic" || type === "image/heif" || n.endsWith(".heic") || n.endsWith(".heif")) {
    if (!window.heic2any) throw new Error("HEIC support could not load. Try a JPG/PNG, or check your connection.");
    const converted = await heic2any({ blob: file, toType: "image/jpeg", quality: .92 });
    return Array.isArray(converted) ? converted[0] : converted;
  }
  return file;
}

async function loadPhoto(file) {
  clearMessage();
  try {
    const normalized = await normalizeFile(file);
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = URL.createObjectURL(normalized);

    cropImage.onload = () => {
      cropSection.classList.remove("hidden");
      if (cropper) cropper.destroy();
      cropper = new Cropper(cropImage, {
        aspectRatio: W / 560,
        viewMode: 1,
        dragMode: "move",
        autoCropArea: 1,
        responsive: true,
        background: false,
        guides: false,
        center: true,
        zoomOnWheel: true,
        zoomOnTouch: true,
        cropBoxMovable: false,
        cropBoxResizable: false,
        toggleDragModeOnDblclick: false
      });
      generateBtn.disabled = false;
      $("uploadLabel").textContent = "Replace photo";
    };
    cropImage.onerror = () => showMessage("I couldn't read that image. Try exporting it as JPG or PNG.");
    cropImage.src = imageUrl;
  } catch (e) { showMessage(e.message || "Could not read that photo."); }
}

fileInput.addEventListener("change", e => e.target.files[0] && loadPhoto(e.target.files[0]));
dropzone.addEventListener("click", () => fileInput.click());
["dragenter","dragover"].forEach(evt => dropzone.addEventListener(evt, e => {
  e.preventDefault(); dropzone.classList.add("dragging");
}));
["dragleave","drop"].forEach(evt => dropzone.addEventListener(evt, e => {
  e.preventDefault(); dropzone.classList.remove("dragging");
}));
dropzone.addEventListener("drop", e => e.dataTransfer.files[0] && loadPhoto(e.dataTransfer.files[0]));
zoom.addEventListener("input", () => cropper && cropper.zoomTo(Number(zoom.value)));

function roundedRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w/2, h/2); ctx.beginPath(); ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function wrapText(ctx, text, maxWidth) {
  const lines = [], words = text.split(/\s+/).filter(Boolean); let line = "";
  words.forEach(word => {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width <= maxWidth) line = test;
    else { if (line) lines.push(line); line = word; }
  });
  if (line) lines.push(line); return lines.length ? lines : [""];
}
function wave(ctx, y, amp, period, color, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath();
  for (let x=0;x<=W;x+=10) { const yy=y+Math.sin(x/period*Math.PI*2)*amp; x===0?ctx.moveTo(x,yy):ctx.lineTo(x,yy); }
  ctx.stroke(); ctx.restore();
}
function palm(ctx, x, y, scale=1) {
  ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale); ctx.strokeStyle="#f9efd8"; ctx.lineWidth=5; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(0,150); ctx.quadraticCurveTo(-10,75,12,0); ctx.stroke();
  [[-65,-25,-8,4],[-45,-45,-3,0],[-22,-60,5,0],[5,-68,12,0],[32,-55,18,3],[55,-35,22,8]].forEach(a=>{
    ctx.beginPath();ctx.moveTo(12,2);ctx.quadraticCurveTo(a[0],a[1],a[2],a[3]);ctx.stroke();
  }); ctx.restore();
}

async function buildCard() {
  if (!cropper) { showMessage("Upload a photo first."); return; }
  clearMessage(); generateBtn.disabled = true;
  try {
    const cropped = cropper.getCroppedCanvas({ width: 900, height: 580, imageSmoothingEnabled:true, imageSmoothingQuality:"high" });
    const c = document.createElement("canvas"); c.width=W; c.height=H; const ctx=c.getContext("2d");

    const bg=ctx.createLinearGradient(0,0,0,H); bg.addColorStop(0,"#073f43"); bg.addColorStop(.54,"#0d6867"); bg.addColorStop(1,"#ef8d57");
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(800,1000,30,800,1000,650);glow.addColorStop(0,"rgba(255,205,132,.70)");glow.addColorStop(1,"rgba(255,205,132,0)");
    ctx.fillStyle=glow;ctx.fillRect(0,600,W,750);
    ctx.fillStyle="rgba(255,255,255,.055)";
    for(let i=0;i<160;i++){ctx.beginPath();ctx.arc((i*83)%W,(i*47)%H,1.8,0,Math.PI*2);ctx.fill();}

    ctx.fillStyle="#f9efd8";ctx.font="800 34px Arial";ctx.fillText("HACKER HOUSE",70,86);
    ctx.font="900 92px Arial";ctx.fillText("GOA",67,177);
    ctx.font="800 34px Arial";ctx.fillStyle="#f7c98e";ctx.fillText("2026",72,223);

    ctx.save();ctx.translate(880,130);ctx.rotate(-.11);ctx.strokeStyle="#f7c98e";ctx.lineWidth=4;ctx.setLineDash([10,7]);
    ctx.beginPath();ctx.arc(0,0,78,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    ctx.font="700 22px Arial";ctx.textAlign="center";ctx.fillStyle="#f7c98e";ctx.fillText("BUILDER",0,-8);ctx.fillText("IN GOA",0,22);ctx.restore();

    const px=105,py=290,pw=870,ph=560;ctx.save();roundedRect(ctx,px,py,pw,ph,52);ctx.clip();
    ctx.drawImage(cropped,px,py,pw,ph);
    const veil=ctx.createLinearGradient(0,py,0,py+ph);veil.addColorStop(0,"rgba(7,63,67,.02)");veil.addColorStop(1,"rgba(7,63,67,.30)");
    ctx.fillStyle=veil;ctx.fillRect(px,py,pw,ph);ctx.restore();
    ctx.strokeStyle="#f9efd8";ctx.lineWidth=10;roundedRect(ctx,px,py,pw,ph,52);ctx.stroke();

    ctx.fillStyle="rgba(4,43,45,.74)";roundedRect(ctx,70,900,940,330,44);ctx.fill();
    ctx.fillStyle="#f7c98e";ctx.font="700 25px Arial";ctx.fillText("BUILDER TITLE",110,955);
    ctx.fillStyle="#fff6df";ctx.font="900 48px Arial";wrapText(ctx,getTitle(),850).slice(0,2).forEach((l,i)=>ctx.fillText(l,110,1012+i*57));
    ctx.fillStyle="#f9efd8";ctx.font="900 58px Arial";wrapText(ctx,nameInput.value.trim()||"Your Name",850).slice(0,2).forEach((l,i)=>ctx.fillText(l,110,1140+i*60));
    ctx.fillStyle="#f7c98e";ctx.font="600 30px Arial";wrapText(ctx,stackInput.value.trim()||"Builder",850).slice(0,2).forEach((l,i)=>ctx.fillText(l,110,1260+i*36));
    wave(ctx,1280,10,210,"#f9efd8",.45);wave(ctx,1304,7,165,"#f9efd8",.28);palm(ctx,910,1170,.62);
    ctx.strokeStyle="rgba(249,239,216,.78)";ctx.lineWidth=5;roundedRect(ctx,24,24,W-48,H-48,36);ctx.stroke();

    outputUrl=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(URL.createObjectURL(b)):reject(new Error("PNG export failed.")),"image/png"));
    badgePreview.src=outputUrl;badgePreview.classList.remove("hidden");emptyPreview.classList.add("hidden");
    downloadBtn.disabled=false;shareXBtn.disabled=false;showMessage("Your badge is ready.","success");
  } catch(e) { showMessage(e.message || "I couldn't generate the card."); }
  finally { generateBtn.disabled=false; }
}

generateBtn.addEventListener("click", buildCard);
downloadBtn.addEventListener("click", () => {
  if (!outputUrl) return;
  const a=document.createElement("a");a.href=outputUrl;a.download=`hh-goa-2026-${(nameInput.value.trim()||"builder").replace(/[^a-z0-9]+/gi,"-").toLowerCase()}.png`;
  document.body.appendChild(a);a.click();a.remove();
});
shareXBtn.addEventListener("click", () => {
  const caption=`I'm a ${getTitle()} at HH Goa 2026 🌴☀️ #FrameInGoa`;
  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}`,"_blank","noopener,noreferrer");
  showMessage("X opened with your caption. Attach the downloaded PNG to your post.","success");
});