let soundEnabled = true;
let cameraPin = "1234";
let alarmInterval = null;
let audioCtx = null;
let countdown = 10;
let captures = [];

// RELOJ Y TEMPORIZADOR DE 10 SEGUNDOS
setInterval(() => {
  const nowStr = new Date().toTimeString().slice(0, 8);
  const clockEl = document.getElementById("liveClock");
  const camTimeEl = document.getElementById("camTime");
  if (clockEl) clockEl.textContent = nowStr;
  if (camTimeEl) camTimeEl.textContent = `${nowStr} · Resolución 1080p`;

  countdown = countdown > 1 ? countdown - 1 : 10;
  const cdEl = document.getElementById("countdownNum");
  if (cdEl) cdEl.textContent = countdown;
}, 1000);

// MOTOR DE SIRENA UNIVERSAL (FUNCIONA EN ANDROID, IPHONE Y PC SIN ARCHIVOS EXTERNOS)
function initAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function playSirenPulse(highPitch = true) {
  if (!soundEnabled) return;
  initAudio();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sawtooth";

  const now = audioCtx.currentTime;
  osc.frequency.setValueAtTime(highPitch ? 780 : 520, now);
  osc.frequency.linearRampToValueAtTime(highPitch ? 1180 : 760, now + 0.35);

  gain.gain.setValueAtTime(0.35, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.42);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.43);

  if (navigator.vibrate) {
    navigator.vibrate([250, 100, 250]);
  }
}

function startAlarmSound(urgent = true) {
  stopAlarmSound();
  if (!soundEnabled) return;
  let toggle = true;
  playSirenPulse(true);
  alarmInterval = setInterval(() => {
    toggle = !toggle;
    playSirenPulse(urgent ? toggle : false);
  }, urgent ? 500 : 900);
  document.getElementById("deviceSirenState").textContent = "SONANDO AHORA";
  document.getElementById("deviceSirenState").style.color = "#ef4444";
}

function stopAlarmSound() {
  if (alarmInterval) {
    clearInterval(alarmInterval);
    alarmInterval = null;
  }
  const el = document.getElementById("deviceSirenState");
  if (el) {
    el.textContent = soundEnabled ? "Lista (WebAudio)" : "Silenciada";
    el.style.color = "";
  }
}

function silenceAlarm() {
  stopAlarmSound();
  addLog("🔕 Alarma sonora silenciada manualmente por admin.vigia.");
}

// LOGIN Y BLOQUEO
function handleLogin(e) {
  e.preventDefault();
  initAudio(); // Desbloquea el audio del navegador al primer toque
  const user = document.getElementById("loginUser").value.trim();
  const pass = document.getElementById("loginPass").value.trim();
  if (user === "admin.vigia" && pass === "1234") {
    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("mainApp").classList.remove("hidden");
    addLog("Sesión iniciada correctamente como admin.vigia.");
  } else {
    document.getElementById("loginError").classList.remove("hidden");
  }
}

function lockSession() {
  stopAlarmSound();
  lockCameraFeed();
  document.getElementById("mainApp").classList.add("hidden");
  document.getElementById("loginScreen").classList.remove("hidden");
}

// CONTROLES DE BARRA SUPERIOR
function setFontSize(size) {
  document.body.classList.remove("font-sm", "font-md", "font-lg");
  document.body.classList.add("font-" + size);
  document.querySelectorAll(".font-btn").forEach((b, idx) => {
    b.classList.toggle("active", (size === "sm" && idx === 0) || (size === "md" && idx === 1) || (size === "lg" && idx === 2));
  });
}

function toggleTheme() {
  const isLight = document.body.classList.toggle("light-mode");
  document.getElementById("themeBtn").textContent = isLight ? "🌙 Modo oscuro" : "☀️ Modo claro";
}

function toggleSound() {
  initAudio();
  soundEnabled = !soundEnabled;
  const btn = document.getElementById("soundBtn");
  btn.textContent = soundEnabled ? "🔊 Sonido activado" : "🔇 Sonido silenciado";
  btn.classList.toggle("sound-on", soundEnabled);
  if (!soundEnabled) stopAlarmSound();
}

// PESTAÑAS
function openTab(name, btn) {
  document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("tab-" + name).classList.add("active");
  btn.classList.add("active");
}

// ESTADOS DE ALERTA, INCIDENTE Y ACCIÓN, SIMULACRO Y PERÍMETRO
function setAlertState(type) {
  initAudio();
  const banner = document.getElementById("statusCard");
  const badge = document.getElementById("stateBadge");
  const title = document.getElementById("statusTitle");
  const desc = document.getElementById("statusDesc");
  const actionBox = document.getElementById("incidentActionBox");
  const incidentMeta = document.getElementById("incidentMeta");
  const yoloBox = document.getElementById("yoloBoundingBox");
  const yoloLabel = document.getElementById("yoloLabel");

  banner.classList.remove("state-normal", "state-warn", "state-danger");

  if (type === "normal") {
    stopAlarmSound();
    banner.classList.add("state-normal");
    badge.textContent = "Vigilando";
    title.textContent = "Todo tranquilo";
    desc.textContent = "La cámara está vigilando. No se ha detectado nada raro.";
    actionBox.classList.add("hidden");
    yoloBox.classList.remove("danger");
    yoloLabel.textContent = "Sujeto [0.97] · Normal";
    document.getElementById("camHwState").textContent = "Operativa";
    addLog("✅ Estado restablecido a Vigilando (Normal).");
  } else if (type === "gesture") {
    banner.classList.add("state-warn");
    badge.textContent = "Gesto de ayuda";
    title.textContent = "¡Gesto de Auxilio Detectado!";
    desc.textContent = "CAM 01 · Señal manual de socorro reconocida por IA.";
    incidentMeta.textContent = "Acción sugerida: Verificar cámara y contactar emergencia.";
    actionBox.classList.remove("hidden");
    yoloBox.classList.add("danger");
    yoloLabel.textContent = "Gesto Auxilio [0.94]";
    startAlarmSound(false);
    addLog("✋ Incidente: Gesto de ayuda detectado en CAM 01.");
  } else if (type === "violence") {
    banner.classList.add("state-danger");
    badge.textContent = "Posible violencia";
    title.textContent = "ALERTA: POSIBLE VIOLENCIA";
    desc.textContent = "CAM 01 · Agresión física detectada. Sirena activada.";
    incidentMeta.textContent = "Protocolo crítico: Alarma activa + Llamada ECU 911.";
    actionBox.classList.remove("hidden");
    yoloBox.classList.add("danger");
    yoloLabel.textContent = "Agresión [0.96] · ALERTA";
    startAlarmSound(true);
    addLog("🚨 Incidente crítico: Posible violencia detectada en CAM 01.");
  } else if (type === "drill") {
    banner.classList.add("state-danger");
    badge.textContent = "Simulacro";
    title.textContent = "SIMULACRO DE EMERGENCIA EN CURSO";
    desc.textContent = "Prueba sonora y visual de protocolo Vigía Alerta v4.";
    incidentMeta.textContent = "Modo Simulacro: Verificando audio en dispositivo y respuesta.";
    actionBox.classList.remove("hidden");
    startAlarmSound(true);
    addLog("⚡ Simulacro de emergencia activado por el administrador.");
  } else if (type === "perimeter") {
    banner.classList.add("state-danger");
    badge.textContent = "Perímetro";
    title.textContent = "INTRUSIÓN EN SEGURIDAD PERIMETRAL";
    desc.textContent = "Sensor perimetral activado fuera de horario autorizado.";
    incidentMeta.textContent = "Acción: Revisar Zona Perimetral y activar disuasión.";
    actionBox.classList.remove("hidden");
    startAlarmSound(true);
    addLog("🛡️ Alerta Perimetral: Cruce detectado en zona protegida.");
  } else if (type === "nosignal") {
    banner.classList.add("state-warn");
    badge.textContent = "SIN SEÑAL";
    title.textContent = "Cámara sin señal";
    desc.textContent = "Revisa la conexión de la cámara CAM 01 · Entrada.";
    incidentMeta.textContent = "Fallo técnico: Verificar cableado o alimentación.";
    actionBox.classList.remove("hidden");
    document.getElementById("camHwState").textContent = "Sin señal";
    startAlarmSound(false);
    addLog("📡 Aviso técnico: CAM 01 reporta SIN SEÑAL.");
  }
}

// CLAVE DE CÁMARA Y CONFIGURACIÓN
function openCamPinModal() {
  document.getElementById("pinHint").textContent = cameraPin;
  document.getElementById("camPinInput").value = "";
  document.getElementById("camPinError").classList.add("hidden");
  document.getElementById("camPinModal").classList.remove("hidden");
}

function closeCamPinModal() {
  document.getElementById("camPinModal").classList.add("hidden");
}

function verifyCamPin() {
  const val = document.getElementById("camPinInput").value.trim();
  if (val === cameraPin) {
    closeCamPinModal();
    document.getElementById("camLockedOverlay").classList.add("hidden");
    document.getElementById("camLiveFeed").classList.remove("hidden");
    document.getElementById("camLockBtn").textContent = "🔓 Desbloqueada";
    addLog("🔓 Acceso autorizado con PIN a CAM 01 · Entrada.");
  } else {
    document.getElementById("camPinError").classList.remove("hidden");
  }
}

function lockCameraFeed() {
  document.getElementById("camLiveFeed").classList.add("hidden");
  document.getElementById("camLockedOverlay").classList.remove("hidden");
  document.getElementById("camLockBtn").textContent = "🔒 Bloqueada";
}

function toggleCamConfig() {
  document.getElementById("camConfigPanel").classList.toggle("hidden");
}

function changeCamPin() {
  const nuevo = prompt("Ingresa el nuevo PIN de 4 dígitos para la cámara:", cameraPin);
  if (nuevo && /^\d{4}$/.test(nuevo)) {
    cameraPin = nuevo;
    addLog("🔐 Configuración: PIN de acceso a cámara actualizado.");
  }
}

// CAPTURAS, LLAMADAS Y PERÍMETRO
function captureEvidence(source) {
  const time = new Date().toTimeString().slice(0, 5);
  captures.unshift({ id: captures.length + 1, source, time });
  document.getElementById("captureCount").textContent = captures.length;
  const list = document.getElementById("capturesList");
  list.innerHTML = captures
    .map(c => `<div class="cap-item"><span>📸 Evidencia #${c.id} · ${c.source}</span><strong>${c.time}</strong></div>`)
    .join("");
  addLog(`📸 Captura #${captures.length} guardada (${source}).`);
}

function openCallModal() {
  document.getElementById("callModal").classList.remove("hidden");
}

function closeCallModal() {
  document.getElementById("callModal").classList.add("hidden");
}

function callCustomNumber() {
  const num = document.getElementById("customPhone").value.trim();
  if (!num) return;
  addLog(`📞 Llamada manual iniciada al ${num}.`);
  window.location.href = `tel:${num}`;
}

function copy911() {
  navigator.clipboard?.writeText("911");
  addLog("📋 Número 911 (ECU 911) copiado al portapapeles.");
}

function togglePerimeter(zone, enabled) {
  addLog(`🛡️ Seguridad Perimetral (${zone}): ${enabled ? "Activada" : "Desactivada"}.`);
}

function clearPrivateData() {
  captures = [];
  document.getElementById("captureCount").textContent = "0";
  document.getElementById("capturesList").innerHTML = `<p class="muted-text">No hay capturas registradas todavía.</p>`;
  document.getElementById("alertsHistory").innerHTML = "";
  addLog("🗑️ Privacidad: Capturas e historial borrados del dispositivo.");
}

function addLog(text) {
  const time = new Date().toTimeString().slice(0, 5);
  const ul = document.getElementById("alertsHistory");
  const li = document.createElement("li");
  li.innerHTML = `<span>${time}</span> ${text}`;
  ul.prepend(li);
}
