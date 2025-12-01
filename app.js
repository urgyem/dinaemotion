// ==== UTILIDADES UI / TOASTS ====
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type} animate-slideIn`;
  toast.innerHTML = `<span>${message}</span>`;

  // Iconos simples según tipo
  if(type === 'success') toast.innerHTML = `<span class="text-green-500 text-lg">✓</span> <span>${message}</span>`;
  if(type === 'error') toast.innerHTML = `<span class="text-red-500 text-lg">✕</span> <span>${message}</span>`;

  container.appendChild(toast);

  // Auto eliminar
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ==== CONFIGURACIÓN IMÁGENES ====
const IMAGES = Array.from({ length: 60 }, (_, i) => ({
  id: i + 1,
  src: `img/${i + 1}.jpg`,
}));

// ==== CONFIGURACIÓN WEBRTC (METERED) ====
const peerConfig = {
  config: {
    iceServers: [
      { urls: "stun:stun.relay.metered.ca:80" },
      {
        urls: "turn:global.relay.metered.ca:80",
        username: "c1db663aa0f9601238be5cf6",
        credential: "dCbLuGiXbAxzteaP",
      },
      {
        urls: "turn:global.relay.metered.ca:80?transport=tcp",
        username: "c1db663aa0f9601238be5cf6",
        credential: "dCbLuGiXbAxzteaP",
      },
      {
        urls: "turn:global.relay.metered.ca:443",
        username: "c1db663aa0f9601238be5cf6",
        credential: "dCbLuGiXbAxzteaP",
      },
      {
        urls: "turns:global.relay.metered.ca:443?transport=tcp",
        username: "c1db663aa0f9601238be5cf6",
        credential: "dCbLuGiXbAxzteaP",
      },
    ],
  },
};

// ==== ESTADO GLOBAL ====
// moderador
let modPeer = null;
let modSessionId = null;
let modQuestion = "";
let modConnections = []; 
let selectionsByUser = {}; 

// participante
let partPeer = null;
let partConn = null;
let partSelected = [];
let partSessionId = null;
let partName = "";
let imageModalCurrentId = null;

// ==== UTILIDADES ====
function showView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  const el = document.getElementById(`view-${name}`);
  if (el) el.classList.add("active");

  document.querySelectorAll(".menu-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === name);
  });
}

function readSessionFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const s = params.get("session");
  return s || "";
}

function generateSessionId() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  let part1 = "";
  for (let i = 0; i < 4; i++) {
    part1 += letters[Math.floor(Math.random() * letters.length)];
  }
  let part2 = "";
  for (let i = 0; i < 2; i++) {
    part2 += digits[Math.floor(Math.random() * digits.length)];
  }
  return `${part1}${part2}`.trim().toLowerCase();
}

// contador X de Y conectados
function updateResponsesCount() {
  const respSpan = document.getElementById("responses-count");
  const badgeSpan = document.getElementById("connected-badge");
  const responses = Object.keys(selectionsByUser).length;
  const connected = modConnections.length;
  
  if (respSpan) respSpan.textContent = String(responses);
  if (badgeSpan) badgeSpan.textContent = String(connected);
}

// Helper para inputs con tecla Enter
function onEnter(inputId, callback) {
  const el = document.getElementById(inputId);
  if(!el) return;
  el.addEventListener("keydown", (e) => {
    if(e.key === "Enter") callback();
  });
}

// ==== MENÚ SUPERIOR ====
document.querySelectorAll(".menu-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    showView(btn.dataset.view);
  });
});

// ==== INICIO: BOTONES DE ROL ====
function initHome() {
  document.querySelectorAll(".home-role-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.go;
      if (target) showView(target);
    });
  });
}

// ==== MODERADOR ====

function renderModConnections() {
  const ul = document.getElementById("mod-connections-list");
  if (!ul) return;
  ul.innerHTML = "";
  if(modConnections.length === 0) {
     ul.innerHTML = '<li class="text-slate-400 italic">Esperando participantes...</li>';
     return;
  }
  modConnections.forEach((c) => {
    const li = document.createElement("li");
    li.textContent = `${c.name || "Anon"} (${c.role || "?"})`;
    ul.appendChild(li);
  });
}

function renderSelections(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";

  Object.entries(selectionsByUser).forEach(([name, imageIds]) => {
    const card = document.createElement("div");
    card.className = "selection-card";

    const title = document.createElement("h4");
    title.className = "font-bold text-sm text-uyeBlue";
    title.textContent = name;
    card.appendChild(title);

    const thumbs = document.createElement("div");
    thumbs.className = "thumbs";

    imageIds.forEach((id) => {
      const img = document.createElement("img");
      const imgObj = IMAGES.find((i) => i.id === id);
      if (!imgObj) return;
      img.src = imgObj.src;
      img.alt = `Img ${id}`;
      img.loading = "lazy"; // Optimización
      thumbs.appendChild(img);
    });

    card.appendChild(thumbs);
    container.appendChild(card);

    if (containerId === "mod-selections") {
      card.addEventListener("click", () => {
        openSelectionModal(name, imageIds);
      });
    }
  });
}

function broadcastState() {
  const stateMsg = {
    type: "state",
    question: modQuestion,
    selections: selectionsByUser,
  };

  modConnections.forEach((c) => {
    if (c.conn.open) {
      c.conn.send(stateMsg);
    }
  });

  renderSelections("mod-selections");
  updateResponsesCount();
}

function handleModData(conn, data) {
  if (!data || typeof data !== "object") return;

  if (data.type === "hello") {
    const existing = modConnections.find((c) => c.peerId === conn.peer);
    if (!existing) {
      modConnections.push({
        conn,
        peerId: conn.peer,
        name: data.name || "Anon",
        role: data.role || "user",
      });
      renderModConnections();
      updateResponsesCount();
      showToast(`${data.name} se ha unido`, "info");
      
      conn.send({
        type: "state",
        question: modQuestion,
        selections: selectionsByUser,
      });
    }
  }

  if (data.type === "selection") {
    const { name, images } = data;
    if (Array.isArray(images) && images.length > 0) {
      selectionsByUser[name || "anon"] = images;
      showToast(`${name} ha enviado su respuesta`, "success");
      broadcastState();
    }
  }
}

function initModerator() {
  const sessionInput = document.getElementById("mod-session-id");
  const questionInput = document.getElementById("mod-question");
  const statusSpan = document.getElementById("mod-status");
  const projQuestionEl = document.getElementById("proj-question");
  const sessionChip = document.getElementById("current-session-chip");

  const urlSession = readSessionFromUrl();
  if (urlSession && sessionInput && !sessionInput.value) {
    sessionInput.value = urlSession;
  }
  if (sessionInput && !sessionInput.value) {
    sessionInput.value = generateSessionId();
  }

  if (sessionChip && sessionInput) {
    sessionChip.textContent = sessionInput.value || "—";
  }

  const startAction = () => {
      const sessionId = sessionInput.value.trim();
      const question = questionInput.value.trim();

      if (!sessionId || !question) {
        showToast("Falta código de sesión o pregunta", "error");
        return;
      }

      if (modPeer) {
        showToast("La sesión ya está activa", "info");
        return;
      }

      modSessionId = sessionId;
      modQuestion = question;
      if (projQuestionEl) projQuestionEl.textContent = question;
      if (sessionChip) sessionChip.textContent = sessionId;

      const peerId = `session-${sessionId}-mod`;
      
      if (statusSpan) statusSpan.textContent = "Creando...";
      
      modPeer = new Peer(peerId, peerConfig);

      modPeer.on("open", () => {
        if (statusSpan) {
            statusSpan.textContent = "Activa";
            statusSpan.classList.add("text-green-600", "font-bold");
        }
        showToast("Sesión creada correctamente", "success");

        // Prevenir cierre accidental
        window.addEventListener("beforeunload", (e) => {
            e.preventDefault();
            e.returnValue = '';
        });

        const newUrl =
          window.location.origin +
          window.location.pathname +
          `?session=${encodeURIComponent(sessionId)}`;
        window.history.replaceState(null, "", newUrl);

        const joinUrl = newUrl;
        const linkEl = document.getElementById("mod-join-url");
        const qrEl = document.getElementById("mod-qr");

        if (linkEl) {
          linkEl.textContent = joinUrl;
          linkEl.href = joinUrl;
        }

        if (qrEl) {
          qrEl.innerHTML = "";
          if (window.QRCode) {
            new QRCode(qrEl, {
              text: joinUrl,
              width: 150,
              height: 150,
              colorDark : "#000000",
              colorLight : "#ffffff",
              correctLevel : QRCode.CorrectLevel.H
            });
          }
        }
      });

      modPeer.on("connection", (conn) => {
        conn.on("data", (data) => handleModData(conn, data));
        conn.send({ type: "hello-from-mod", peerId });
        conn.on("close", () => {
             modConnections = modConnections.filter(c => c.peerId !== conn.peer);
             renderModConnections();
             updateResponsesCount();
        });
      });

      modPeer.on("error", (err) => {
        console.error(err);
        showToast("Error: " + err.type, "error");
        if (statusSpan) statusSpan.textContent = "Error";
      });
  };

  const btn = document.getElementById("btn-mod-start");
  if (btn) btn.addEventListener("click", startAction);
  
  // Enter en inputs
  onEnter("mod-session-id", startAction);
  onEnter("mod-question", startAction);

  const copyBtn = document.getElementById("btn-copy-url");
  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const linkEl = document.getElementById("mod-join-url");
      if (!linkEl || !linkEl.href || linkEl.href.includes("#")) {
        showToast("No hay enlace para copiar", "error");
        return;
      }
      const url = linkEl.href;
      
      // Fallback robusto
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url)
          .then(() => {
             copyBtn.textContent = "¡Copiado!";
             copyBtn.classList.replace("bg-slate-800", "bg-green-600");
             setTimeout(() => {
                copyBtn.textContent = "Copiar";
                copyBtn.classList.replace("bg-green-600", "bg-slate-800");
             }, 2000);
          })
          .catch(() => showToast("Error al copiar al portapapeles", "error"));
      } else {
         prompt("Copia el enlace manualmente:", url);
      }
    });
  }
}

// ==== PARTICIPANTE ====

function openImageModal(imageId) {
  const modal = document.getElementById("image-modal");
  const imgEl = document.getElementById("image-modal-img");
  const selectBtn = document.getElementById("image-modal-select");
  
  if (!modal || !imgEl || !selectBtn) return;

  const imgObj = IMAGES.find((i) => i.id === imageId);
  if (!imgObj) return;

  imageModalCurrentId = imageId;
  imgEl.src = imgObj.src;
  
  const alreadySelected = partSelected.includes(imageId);
  
  // Actualizar estilo botón
  if(alreadySelected) {
      selectBtn.textContent = "Quitar selección";
      selectBtn.classList.replace("bg-uyeBlue", "bg-red-600");
      selectBtn.classList.replace("hover:bg-[#063a57]", "hover:bg-red-700");
  } else {
      selectBtn.textContent = "Seleccionar";
      selectBtn.classList.replace("bg-red-600", "bg-uyeBlue");
      selectBtn.classList.replace("hover:bg-red-700", "hover:bg-[#063a57]");
  }

  modal.classList.remove("hidden");
  // Pequeño timeout para permitir que el display:flex renderice antes de la opacidad
  setTimeout(() => modal.classList.add("open"), 10);
}

function updateParticipantCounter() {
    const counterEl = document.getElementById("selection-counter");
    const sendBtn = document.getElementById("btn-part-send");
    
    const count = partSelected.length;
    if(counterEl) {
        counterEl.textContent = `${count}/2 seleccionadas`;
        // Cambio visual si está completo
        if(count === 2) {
            counterEl.classList.add("bg-green-100", "text-green-700");
        } else {
            counterEl.classList.remove("bg-green-100", "text-green-700");
        }
    }
    
    if(sendBtn) {
        sendBtn.disabled = count !== 2;
        sendBtn.style.opacity = count === 2 ? "1" : "0.5";
    }
}

function renderParticipantImages() {
  const container = document.getElementById("part-images");
  if (!container) return;
  container.innerHTML = "";
  partSelected = [];
  updateParticipantCounter();

  IMAGES.forEach((imgObj) => {
    const img = document.createElement("img");
    img.src = imgObj.src;
    img.alt = `Emoción ${imgObj.id}`;
    img.dataset.id = String(imgObj.id);
    img.loading = "lazy"; // Optimización de carga

    img.addEventListener("click", () => {
      openImageModal(imgObj.id);
    });

    container.appendChild(img);
  });
}

function initParticipant() {
  const nameInput = document.getElementById("part-name");
  const sessionInput = document.getElementById("part-session-id");
  const statusSpan = document.getElementById("part-status");
  const questionP = document.getElementById("part-question");
  const sendBtn = document.getElementById("btn-part-send");
  const loginCard = document.getElementById("part-login-card");
  const selectionArea = document.getElementById("part-selection-area");
  const questionContainer = document.getElementById("part-question-container");

  const urlSession = readSessionFromUrl();
  if (urlSession && sessionInput && !sessionInput.value) {
    sessionInput.value = urlSession;
  }

  renderParticipantImages();

  const joinAction = () => {
      const name = nameInput.value.trim();
      const sessionId = sessionInput.value.trim();
      
      if (!name || !sessionId) {
        showToast("Introduce nombre y código", "error");
        return;
      }

      if (partPeer) {
        showToast("Ya estás conectado", "info");
        return;
      }

      partName = name;
      partSessionId = sessionId;

      if (statusSpan) statusSpan.textContent = "Conectando...";
      
      partPeer = new Peer(undefined, peerConfig);

      partPeer.on("open", () => {
        const modId = `session-${sessionId}-mod`;
        partConn = partPeer.connect(modId);

        partConn.on("open", () => {
          if (statusSpan) {
              statusSpan.textContent = "Conectado";
              statusSpan.classList.add("text-green-600", "font-bold");
          }
          showToast("Conexión establecida", "success");
          
          // UI Transitions
          loginCard.style.display = "none";
          selectionArea.classList.remove("pointer-events-none", "opacity-50");
          questionContainer.classList.remove("pointer-events-none", "opacity-50");
          
          partConn.send({
            type: "hello",
            name: partName,
            role: "participant",
          });
        });

        partConn.on("data", (data) => {
          if (data.type === "state") {
            if (questionP) questionP.textContent = data.question || "—";
          }
        });

        partConn.on("error", (err) => {
          console.error(err);
          showToast("Error de conexión con moderador", "error");
        });
        
        partConn.on("close", () => {
            showToast("El moderador ha cerrado la sesión", "error");
            setTimeout(() => location.reload(), 3000);
        });
      });

      partPeer.on("error", (err) => {
        console.error(err);
        showToast("Error al conectar (PeerJS)", "error");
        if (statusSpan) statusSpan.textContent = "Error";
      });
  };

  const joinBtn = document.getElementById("btn-part-join");
  if (joinBtn) joinBtn.addEventListener("click", joinAction);
  onEnter("part-name", joinAction);
  onEnter("part-session-id", joinAction);

  if (sendBtn) {
    sendBtn.addEventListener("click", () => {
      if (!partConn || !partConn.open) {
        showToast("No hay conexión con el moderador", "error");
        return;
      }
      if (partSelected.length !== 2) {
        showToast("Debes elegir 2 imágenes exactas", "error");
        return;
      }

      partConn.send({
        type: "selection",
        name: partName,
        images: partSelected.slice(),
      });

      // Feedback y bloqueo de UI
      const waitingMsg = document.getElementById("part-waiting-msg");
      const grid = document.getElementById("part-images");
      
      if(waitingMsg) waitingMsg.classList.remove("hidden");
      if(grid) grid.classList.add("hidden");
      
      sendBtn.textContent = "Enviado";
      sendBtn.disabled = true;
      selectionArea.classList.add("pointer-events-none"); // Bloqueo total
      
      showToast("Selección enviada correctamente", "success");
    });
  }
}

// ==== MODAL PANTALLA COMÚN ====
function openSelectionModal(name, imageIds) {
  const modal = document.getElementById("selection-modal");
  const userEl = document.getElementById("modal-username");
  const imagesEl = document.getElementById("modal-images");
  if (!modal || !userEl || !imagesEl) return;

  userEl.textContent = name;
  imagesEl.innerHTML = "";

  (imageIds || []).forEach((id) => {
    const imgObj = IMAGES.find((i) => i.id === id);
    if (!imgObj) return;
    const img = document.createElement("img");
    img.src = imgObj.src;
    img.alt = `Img ${id}`;
    img.className = "w-full sm:w-1/2 max-h-[70vh] rounded-xl object-contain bg-slate-800 shadow-lg";
    imagesEl.appendChild(img);
  });

  modal.classList.remove("hidden");
  setTimeout(() => modal.classList.add("open"), 10);
}

function initSelectionModal() {
  const modal = document.getElementById("selection-modal");
  if (!modal) return;
  const closeBtn = document.getElementById("modal-close");
  const fsBtn = document.getElementById("modal-fullscreen");
  const backdrop = modal.querySelector(".modal-backdrop");
  const content = modal.querySelector(".modal-content");

  function close() {
    modal.classList.remove("open");
    setTimeout(() => {
        modal.classList.add("hidden");
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
    }, 300); // Esperar transición
  }

  if (closeBtn) closeBtn.addEventListener("click", close);
  if (backdrop) backdrop.addEventListener("click", close);

  if (fsBtn && content) {
    fsBtn.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        if (content.requestFullscreen) {
          content.requestFullscreen().catch(() => {});
        }
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });
  }
}

// ==== MODAL IMAGEN PARTICIPANTE ====
function initImageModal() {
  const modal = document.getElementById("image-modal");
  if (!modal) return;

  const closeBtn = document.getElementById("image-modal-close");
  const selectBtn = document.getElementById("image-modal-select");
  const backdrop = modal.querySelector(".modal-backdrop");

  function close() {
    modal.classList.remove("open");
    setTimeout(() => {
        modal.classList.add("hidden");
        imageModalCurrentId = null;
    }, 300);
  }

  if (closeBtn) closeBtn.addEventListener("click", close);
  if (backdrop) backdrop.addEventListener("click", close);

  if (selectBtn) {
    selectBtn.addEventListener("click", () => {
      if (!imageModalCurrentId) return;
      
      const id = imageModalCurrentId;
      const idx = partSelected.indexOf(id);
      const thumb = document.querySelector(`#part-images img[data-id="${id}"]`);

      if (idx >= 0) {
        // Deseleccionar
        partSelected.splice(idx, 1);
        if (thumb) thumb.classList.remove("selected");
        showToast("Imagen deseleccionada", "info");
      } else {
        // Seleccionar
        if (partSelected.length >= 2) {
          showToast("Ya has elegido 2 imágenes. Desmarca una primero.", "error");
          return;
        }
        partSelected.push(id);
        if (thumb) thumb.classList.add("selected");
      }

      updateParticipantCounter();
      close();
    });
  }
}

// ==== INICIALIZACIÓN ====
document.addEventListener("DOMContentLoaded", () => {
  const urlSession = readSessionFromUrl();

  initHome();
  initModerator();
  initParticipant();
  initSelectionModal();
  initImageModal();
  updateResponsesCount();

  if (urlSession) {
    const partSessionInput = document.getElementById("part-session-id");
    if (partSessionInput && !partSessionInput.value) {
      partSessionInput.value = urlSession;
    }
    showView("participant");
  } else {
    showView("home");
  }
});