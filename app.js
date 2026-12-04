const DEMO_PIN = "1234";
let pendingCamera = "";
let snapshots = [];

function getTimeNow() {
  const now = new Date();
  return now.toTimeString().slice(0, 5);
}

function logEvent(message) {
  const list = document.getElementById("eventLog");
  const li = document.createElement("li");
  li.innerHTML = `<span class="time">${getTimeNow()}</span> ${message}`;
  list.prepend(li);
}

function switchTab(tabName, btn) {
  document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));
  document.getElementById("tab-" + tabName).classList.add("active");
  btn.classList.add("active");
}

function triggerViolenceAlert(title, desc) {
  document.getElementById("alertTitle").textContent = title;
  document.getElementById("alertDesc").textContent = desc;
  document.getElementById("alertBanner").classList.remove("hidden");
  document.getElementById("systemDot").classList.add("alert");
  const pill = document.getElementById("globalStatus");
  pill.textContent = "ALERTA ACTIVA";
  pill.classList.add("alert");
  document.getElementById("sirenStatus").textContent = "SONANDO (Arduino Pin D8)";
  document.getElementById("sirenStatus").style.color = "#ef4444";
  logEvent(`🚨 ${title} - ${desc}`);
}

function deactivateAlert() {
  document.getElementById("alertBanner").classList.add("hidden");
  document.getElementById("systemDot").classList.remove("alert");
  const pill = document.getElementById("globalStatus");
  pill.textContent = "ARMADO";
  pill.classList.remove("alert");
  document.getElementById("sirenStatus").textContent = "En espera";
  document.getElementById("sirenStatus").style.color = "";
  logEvent("✅ Alerta y sirena desactivadas manualmente por el operador.");
}

function runDrill() {
  triggerViolenceAlert(
    "MODO SIMULACRO ACTIVADO",
    "Prueba de protocolo de emergencia • Notificación y sirena en test"
  );
}

function triggerManualCall() {
  document.getElementById("callModal").classList.remove("hidden");
}

function closeCallModal() {
  document.getElementById("callModal").classList.add("hidden");
}

function requestCameraAccess(camName) {
  pendingCamera = camName;
  document.getElementById("modalCamTarget").textContent = camName;
  document.getElementById("pinInput").value = "";
  document.getElementById("pinError").classList.add("hidden");
  document.getElementById("pinModal").classList.remove("hidden");
}

function closePinModal() {
  document.getElementById("pinModal").classList.add("hidden");
}

function verifyPin() {
  const entered = document.getElementById("pinInput").value.trim();
  if (entered === DEMO_PIN) {
    closePinModal();
    document.getElementById("activeCamName").textContent = pendingCamera;
    document.getElementById("cameraViewer").classList.remove("hidden");
    logEvent(`🔓 Acceso autorizado con PIN a ${pendingCamera}.`);
  } else {
    document.getElementById("pinError").classList.remove("hidden");
  }
}

function closeCamera() {
  document.getElementById("cameraViewer").classList.add("hidden");
  logEvent("🔒 Visor de cámara bloqueado.");
}

function takeSnapshot() {
  const cam = document.getElementById("activeCamName").textContent || "Cámara 01";
  const snap = {
    id: snapshots.length + 1,
    cam: cam,
    time: getTimeNow()
  };
  snapshots.unshift(snap);
  renderSnapshots();
  logEvent(`📸 Captura #${snap.id} guardada desde ${cam}.`);
}

function renderSnapshots() {
  document.getElementById("snapCount").textContent = snapshots.length;
  const container = document.getElementById("snapList");
  if (snapshots.length === 0) {
    container.innerHTML = `<p class="empty-text">Aún no se han tomado capturas en esta sesión.</p>`;
    return;
  }
  container.innerHTML = snapshots
    .map(s => `<div class="snap-item"><span>📸 Evidencia #${s.id} (${s.cam})</span><span>${s.time}</span></div>`)
    .join("");
}

function toggleZone(zoneName, active) {
  logEvent(`🛡️ Zona Perimetral "${zoneName}": ${active ? "ARMADA" : "DESARMADA"}.`);
}

function purgeLocalData() {
  snapshots = [];
  renderSnapshots();
  document.getElementById("eventLog").innerHTML = "";
  logEvent("🗑️ Privacidad: Registros y capturas locales eliminados.");
}
