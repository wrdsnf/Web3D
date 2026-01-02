import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Octree } from "three/addons/math/Octree.js";
import { Capsule } from "three/addons/math/Capsule.js";

// =====================
// BASIC SETUP
// =====================
const scene = new THREE.Scene();
const canvas = document.getElementById("experience-canvas");

let gameStarted = false;

const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};

// =====================
// PHYSICS CONSTANTS (PUNYA LO)
// =====================
const GRAVITY = 20;
const CAPSULE_RADIUS = 0.35;
const CAPSULE_HEIGHT = 1.0;
const JUMP_HEIGHT = 5;
const MOVE_SPEED = 7;

// =====================
// CHARACTER STATE
// =====================
let character = {
  instance: null,
  isMoving: false,
  spawnPosition: new THREE.Vector3(),
};

let targetRotation = Math.PI / 2;

// =====================
// COLLISION
// =====================
const colliderOctree = new Octree();
const playerCollider = new Capsule(
  new THREE.Vector3(0, CAPSULE_RADIUS, 0),
  new THREE.Vector3(0, CAPSULE_HEIGHT, 0),
  CAPSULE_RADIUS
);

let playerVelocity = new THREE.Vector3();
let playerOnFloor = false;

// =====================
// RENDERER
// =====================
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
});

renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.75;

// =====================
// CAMERA
// =====================
const aspect = sizes.width / sizes.height;
const zoomAmount = 25;

const camera = new THREE.OrthographicCamera(
  -aspect * zoomAmount,
  aspect * zoomAmount,
  zoomAmount,
  -zoomAmount,
  0.1,
  1000
);

const cameraOffset = new THREE.Vector3(25, 50, 25);
camera.position.copy(cameraOffset);
camera.lookAt(0, 0, 0);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enabled = false;

// =====================
// LIGHTING
// =====================
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(50, 50, 0);
sun.castShadow = true;
sun.shadow.normalBias = 0.7;
scene.add(sun);

scene.add(new THREE.AmbientLight(0x404040, 2));

// =====================
// RAYCASTING
// =====================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const intersectObjects = [];
let hoveredObject = null;

// =====================
// LOADING SCREEN
// =====================
const loadingScreen = document.getElementById("loadingScreen");
const enterButton = document.querySelector(".enter-button");

const manager = new THREE.LoadingManager();

const loadingText = document.getElementById("loadingText");
const loadingReady = document.getElementById("loadingReady");

let forceReadyTimeout = setTimeout(() => {
  console.warn("⚠️ Force READY (fallback)");
  loadingText.classList.add("hidden");
  loadingReady.classList.remove("hidden");
}, 5000); // 5 detik

manager.onLoad = () => {
  gsap.to(loadingText, {
    opacity: 0,
    duration: 0.4,
    onComplete: () => loadingText.classList.add("hidden"),
  });

  console.log("🔥 MANAGER ON LOAD TRIGGERED");

  clearTimeout(forceReadyTimeout);

  loadingText.classList.add("hidden");
  loadingReady.classList.remove("hidden");

  gsap.to(loadingReady, {
    opacity: 1,
    duration: 0.6,
    delay: 0.3,
    pointerEvents: "all",
  });
};

// Error handling biar nggak stuck kalau ada file missing
manager.onError = function (url) {
  console.error("There was an error loading " + url);
};

enterButton.addEventListener("click", () => {
  if (!character.instance) return;

  gameStarted = true;

  gsap.to("#loadingScreen", {
    opacity: 0,
    duration: 0.8,
    ease: "power2.out",
    onComplete: () => loadingScreen.remove(),
  });
});

// =====================
// MODAL
// =====================
const modalContent = {
  Text001_1: {
    type: "projects",
    title: "My Projects",
    projects: [
      {
        name: "GrowMate - Aplikasi Pengingat Perawatan Tanaman",
        description:
          "Aplikasi mobile berbasis Kotlin dan Firebase yang membantu pengguna mengatur jadwal perawatan tanaman seperti penyiraman dan pemupukan. Dikembangkan dalam tim beranggotakan dua orang dengan fokus pada desain UI dan implementasi fitur utama.",
        link: "https://github.com/Hayunitya/GrowMate",
        image:
          "https://github.com/Hayunitya/GrowMate/blob/growmate/app/src/main/res/drawable/logo_growmate.jpg?raw=true",
      },
      {
        name: "Capstone Connector - Portal Informasi Capstone Berkelanjutan",
        description:
          "Platform berbasis web untuk mendukung kesinambungan proyek capstone di lingkungan perguruan tinggi. Aplikasi ini memungkinkan Project Owner mengunggah proyek dan dokumen pendukung, serta Requester mencari, memberi komentar, rating, dan mengajukan permintaan untuk melanjutkan proyek. Dibangun menggunakan Node.js, Express, MongoDB, dengan dukungan JWT & Google OAuth, integrasi Cloudinary, Google Drive API, serta Redis untuk caching dan manajemen sesi.",
        link: "https://github.com/DevanWestley/capstone",
        image: "./images/capstone.png",
      },
      {
        name: "SeaNote – Integrated Ship Management System",
        description:
          "Aplikasi desktop logbook digital berbasis .NET (Windows Forms) dan PostgreSQL untuk memodernisasi pencatatan operasional kapal. SeaNote mendukung manajemen perjalanan kapal, pemeliharaan mesin, dan pengelolaan kru dengan sistem Role-Based Access Control (Admin, Engineer, Owner), dashboard monitoring real-time, serta pencatatan data terpusat yang aman dan terstruktur.",
        link: "https://github.com/wrdsnf/SeaNote",
        image: "https://github.com/wrdsnf/SeaNote/raw/main/images/Splash.png",
      },
      {
        name: "Sistem Pencatatan Keuangan Otomatis (Workflow n8n)",
        description:
          "Sistem pencatatan keuangan berbasis AI menggunakan n8n, Docker, dan otomasi Excel. Mendukung unggah foto struk, deteksi pengeluaran berbasis OCR, konfirmasi pengguna, serta pencatatan data keuangan secara otomatis.",
      },
      {
        name: "Roblox Game Data Preprocessing & Clustering",
        description:
          "Pipeline analitik data lengkap untuk dataset game Roblox (1.774 baris data), mencakup pembersihan data, integrasi, rekayasa fitur, penanganan outlier, dan transformasi data. Menggunakan PCA dan K-Means untuk menemukan pola permainan, game terpopuler, tren mingguan, serta menghasilkan visualisasi dan peringkat top-10.",
        link: "https://github.com/wrdsnf/Project-Data-Preprocessing",
        image:
          "https://github.com/wrdsnf/Project-Data-Preprocessing/raw/main/data/rekdat_out/plots/weekly_visits_wk.png",
      },
      {
        name: "Simulasi Antrian Stokastik Lalu Lintas Gerbang FT UGM",
        description:
          "Model simulasi antrian stokastik multi-gate menggunakan Python untuk menganalisis kemacetan lalu lintas pagi hari di gerbang FT UGM. Menggunakan data kedatangan riil, skema FCFS, kontrol gerbang dinamis, distribusi waktu layanan tapping vs bypass, dan batch arrival. Hasil simulasi menunjukkan penurunan waktu tunggu rata-rata hingga 40–50%.",
        link: "https://www.notion.so/Simulasi-Stokastik-Antrean-di-Gate-FT-UGM-Optimasi-Waktu-Pembukaan-Gate-Tanpa-Tapping-20133e6b18568037870de6a65df7b297",
        image:
          "https://file.notion.so/f/f/b8233e6b-1856-81be-a290-0003ca891162/4dcba821-568d-432f-ae21-d26e600cadd2/perbandingan_distribusi_layanan.png?table=block&id=20533e6b-1856-80aa-a5ed-ceb67f3ae0b9&spaceId=b8233e6b-1856-81be-a290-0003ca891162&expirationTimestamp=1767348000000&signature=wFlp-ZqEn4wBw958mDMRilc7DTPEuAVCa8vWzftxmw4&downloadName=perbandingan_distribusi_layanan.png",
      },
    ],
  },
  Text_1: {
    type: "profile",
    title: "About Me",
    profile: {
      name: "Warda Saniia Fawahaana",
      description:
        "Mahasiswa Teknologi Informasi dari Universitas Gadjah Mada dengan minat untuk explore di bidang teknologi seperti Web App, UI/UX, Mobile Development, Game Development, Cybersecurity, dan Networking.",
      avatar: "https://avatars.githubusercontent.com/u/145773589?v=4",
      role: "Full-Stack Developer & UI/UX Designer",
      socials: [
        { name: "GitHub", url: "https://github.com/wrdsnf" },
        {
          name: "LinkedIn",
          url: "https://linkedin.com/in/wardasaniiafawahaana",
        },
        { name: "Instagram", url: "https://instagram.com/wrd_snf" },
      ],
    },
  },
  ramp_18001: {
    type: "certificates",
    title: "My Certificates and Courses",
    certificates: [
      {
        title: "Python Essentials",
        issuer: "Cisco Networking Academy",
        year: "2025",
        image:
          "https://images.credly.com/size/220x220/images/68c0b94d-f6ac-40b1-a0e0-921439eb092e/image.png",
        link: "https://www.credly.com/badges/72d58b1e-7090-4c0b-9cfc-8018eb924996/public_url",
      },
      {
        title: "CCNA: Introduction to Networks",
        issuer: "Cisco Networking Academy",
        year: "2025",
        image:
          "https://images.credly.com/size/220x220/images/70d71df5-f3dc-4380-9b9d-f22513a70417/CCNAITN__1_.png",
        link: "https://www.credly.com/badges/6ea960f4-850d-4375-82de-3efd08bd4a97/public_url",
      },
      {
        title: "Cloud Web Application Builder",
        issuer: "Amazon Web Services Training and Certification",
        year: "2025",
        image:
          "https://images.credly.com/size/220x220/images/7b3f119b-ada8-4ff6-817a-f2a8bbb7fe97/blob",
        link: "https://www.credly.com/badges/f720cd17-78c0-40e5-8e5e-f0c1b6183d98/public_url",
      },
      {
        title: "Cloud Foundations",
        issuer: "Amazon Web Services Training and Certification",
        year: "2025",
        image:
          "https://images.credly.com/size/680x680/images/e3541a0c-dd4a-4820-8052-5001006efc85/blob",
        link: "https://www.credly.com/badges/14c2d9ed-a48a-4a28-b99f-af09bba6e4e8/public_url",
      },
      {
        title: "Introduction to Statistics in Python",
        issuer: "DataCamp",
        year: "2025",
      },
      {
        title: "Cleaning Data in Python",
        issuer: "DataCamp",
        year: "2025",
      },
      {
        title: "Dimensionality Reduction in Python",
        issuer: "DataCamp",
        year: "2025",
      },
      {
        title: "Exploratory Data Analysis in Python",
        issuer: "DataCamp",
        year: "2025",
      },
      {
        title: "Deep Learning in Python",
        issuer: "DataCamp",
        year: "2025",
      },
      {
        title: "Transformer Models with PyTorch",
        issuer: "DataCamp",
        year: "2025",
      },
      {
        title: "Introduction to Databricks",
        issuer: "DataCamp",
        year: "2025",
      },
      {
        title: "Belajar Dasar AI",
        issuer: "Dicoding",
        year: "2025",
      },
      {
        title: "Memulai Pemrograman dengan Python",
        issuer: "Dicoding",
        year: "2025",
      },
      {
        title: "Belajar Machine Learning untuk Pemula",
        issuer: "Dicoding",
        year: "2025",
      },
    ],
  },
};

const objectToModalMap = {
  Text001: "Text001_1",
  Text001_1: "Text001_1",
  Text_1: "Text_1",
  Text: "Text_1",
  ramp_18001: "ramp_18001",
};

const modal = document.querySelector(".modal");
const modalTitle = document.querySelector(".modal-title");
const projectList = document.getElementById("projectList");
const modalExitButton = document.querySelector(".modal-exit-button");

let modalOpen = false;
let pauseRender = false;

function showModal(objectName) {
  const modalId = objectToModalMap[objectName];
  if (!modalId) return;

  const data = modalContent[modalId];
  if (!data) return;

  modalOpen = true;

  resetInputState();

  modalTitle.textContent = data.title;
  projectList.innerHTML = "";

  // PROJECTS
  if (data.type === "projects") {
    data.projects.forEach((project) => {
      const imageHTML = project.image
        ? `<img src="${project.image}" class="project-image" loading="lazy" onerror="this.remove()" />`
        : "";

      const item = document.createElement("div");
      item.className = "project-item";
      item.innerHTML = `
        ${imageHTML}
        <div class="project-info">
          <h3>${project.name}</h3>
          <p>${project.description}</p>
          <a href="${project.link}" target="_blank">View Project →</a>
        </div>
      `;
      projectList.appendChild(item);
    });
  }

  // PROFILE
  if (data.type === "profile") {
    const p = data.profile;

    projectList.innerHTML = `
      <div class="profile-card">
        <img src="${p.avatar}" class="profile-avatar" />
        <h2>${p.name}</h2>
        <h4>${p.role}</h4>
        <p>${p.description}</p>

        <div class="profile-socials">
          ${p.socials
            .map((s) => `<a href="${s.url}" target="_blank">${s.name}</a>`)
            .join("")}
        </div>
      </div>
    `;
  }

  // CERTIFICATES
  if (data.type === "certificates") {
    data.certificates.forEach((cert) => {
      const imageHTML = cert.image
        ? `<img src="${cert.image}" class="certificate-image" loading="lazy" onerror="this.remove()" />`
        : "";

      const item = document.createElement("div");
      item.className = "certificate-item";

      item.innerHTML = `
      ${imageHTML}
      <div class="certificate-info">
        <h3>${cert.title}</h3>
        <p>${cert.issuer} • ${cert.year ?? ""}</p>
        ${
          cert.link
            ? `<a href="${cert.link}" target="_blank">View Certificate →</a>`
            : ""
        }
      </div>
    `;

      projectList.appendChild(item);
    });
  }

  modal.classList.remove("hidden");

  pauseRender = true;
  canvas.style.pointerEvents = "none";
  document.body.style.cursor = "default";
  document.querySelector(".mobile-controls")?.classList.add("hidden");
}

function hideModal() {
  modalOpen = false;

  resetInputState();

  modal.classList.add("hidden");
  pauseRender = false;
  canvas.style.pointerEvents = "auto";
  document.querySelector(".mobile-controls")?.classList.remove("hidden");
}

// =====================
// LOAD MODEL
// =====================
const loader = new GLTFLoader(manager);

loader.load("./portfolio.glb", (glb) => {
  glb.scene.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      intersectObjects.push(child);
    }

    if (child.name === "character") {
      character.instance = child;
      character.spawnPosition.copy(child.position);

      playerCollider.start
        .copy(child.position)
        .add(new THREE.Vector3(0, CAPSULE_RADIUS, 0));
      playerCollider.end
        .copy(child.position)
        .add(new THREE.Vector3(0, CAPSULE_HEIGHT, 0));
    }

    if (child.name === "colider") {
      colliderOctree.fromGraphNode(child);
      child.visible = false;
    }
  });

  scene.add(glb.scene);

  // 🔥 LOADING SELESAI → TAMPILKAN START
  if (loadingText) {
    loadingText.textContent = "READY";
  }
});

// =====================
// INPUT
// =====================
const pressedButtons = {
  up: false,
  down: false,
  left: false,
  right: false,
};

function resetInputState() {
  pressedButtons.up = false;
  pressedButtons.down = false;
  pressedButtons.left = false;
  pressedButtons.right = false;

  playerVelocity.set(0, 0, 0);
  character.isMoving = false;
}

function onKeyDown(e) {
  if (!gameStarted || modalOpen) return;

  if (e.code === "KeyR") {
    respawnCharacter();
    return;
  }

  switch (e.code) {
    case "KeyW":
    case "ArrowUp":
      pressedButtons.up = true;
      break;
    case "KeyS":
    case "ArrowDown":
      pressedButtons.down = true;
      break;
    case "KeyA":
    case "ArrowLeft":
      pressedButtons.left = true;
      break;
    case "KeyD":
    case "ArrowRight":
      pressedButtons.right = true;
      break;
  }
}

function onKeyUp(e) {
  if (!gameStarted || modalOpen) return;
  switch (e.code) {
    case "KeyW":
    case "ArrowUp":
      pressedButtons.up = false;
      break;
    case "KeyS":
    case "ArrowDown":
      pressedButtons.down = false;
      break;
    case "KeyA":
    case "ArrowLeft":
      pressedButtons.left = false;
      break;
    case "KeyD":
    case "ArrowRight":
      pressedButtons.right = false;
      break;
  }
}

// Mobile Controls
const mobileButtons = document.querySelectorAll(".mobile-controls button");

mobileButtons.forEach((btn) => {
  const dir = btn.dataset.dir;

  btn.addEventListener("touchstart", (e) => {
    e.preventDefault();
    if (!gameStarted || modalOpen) return;
    pressedButtons[dir] = true;
  });

  btn.addEventListener("touchend", (e) => {
    e.preventDefault();
    pressedButtons[dir] = false;
  });

  btn.addEventListener("touchcancel", () => {
    pressedButtons[dir] = false;
  });
});

// =====================
// PLAYER LOGIC
// =====================
function respawnCharacter() {
  character.instance.position.copy(character.spawnPosition);

  playerCollider.start
    .copy(character.spawnPosition)
    .add(new THREE.Vector3(0, CAPSULE_RADIUS, 0));
  playerCollider.end
    .copy(character.spawnPosition)
    .add(new THREE.Vector3(0, CAPSULE_HEIGHT, 0));

  playerVelocity.set(0, 0, 0);
  character.isMoving = false;
}

function playerCollisions() {
  const result = colliderOctree.capsuleIntersect(playerCollider);
  playerOnFloor = false;

  if (result) {
    playerOnFloor = result.normal.y > 0;
    playerCollider.translate(result.normal.multiplyScalar(result.depth));

    if (playerOnFloor) {
      character.isMoving = false;
      playerVelocity.x = 0;
      playerVelocity.z = 0;
    }
  }
}

function updatePlayer() {
  if (!character.instance) return;

  if (character.instance.position.y < -20) {
    respawnCharacter();
    return;
  }

  if (!playerOnFloor) {
    playerVelocity.y -= GRAVITY * 0.01;
  }

  playerCollider.translate(playerVelocity.clone().multiplyScalar(0.01));
  playerCollisions();

  character.instance.position.copy(playerCollider.start);
  character.instance.position.y -= CAPSULE_RADIUS;

  const rotationDiff =
    ((((targetRotation - character.instance.rotation.y) % (2 * Math.PI)) +
      3 * Math.PI) %
      (2 * Math.PI)) -
    Math.PI;

  character.instance.rotation.y = THREE.MathUtils.lerp(
    character.instance.rotation.y,
    character.instance.rotation.y + rotationDiff,
    0.2
  );
}

function handleContinuousMovement() {
  if (!character.instance || modalOpen) return;

  if (Object.values(pressedButtons).some(Boolean) && !character.isMoving) {
    if (pressedButtons.up) {
      playerVelocity.z -= MOVE_SPEED;
      targetRotation = 0;
    }
    if (pressedButtons.down) {
      playerVelocity.z += MOVE_SPEED;
      targetRotation = Math.PI;
    }
    if (pressedButtons.left) {
      playerVelocity.x -= MOVE_SPEED;
      targetRotation = Math.PI / 2;
    }
    if (pressedButtons.right) {
      playerVelocity.x += MOVE_SPEED;
      targetRotation = -Math.PI / 2;
    }

    playerVelocity.y = JUMP_HEIGHT;
    character.isMoving = true;
  }
}

// =====================
// EVENTS
// =====================
window.addEventListener("resize", () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  const aspect = sizes.width / sizes.height;
  camera.left = -aspect * zoomAmount;
  camera.right = aspect * zoomAmount;
  camera.updateProjectionMatrix();

  renderer.setSize(sizes.width, sizes.height);
});

window.addEventListener("mousemove", (e) => {
  pointer.x = (e.clientX / sizes.width) * 2 - 1;
  pointer.y = -(e.clientY / sizes.height) * 2 + 1;
});

window.addEventListener("click", () => {
  if (!modal.classList.contains("hidden")) return;
  if (!hoveredObject) return;

  console.log("Clicked object:", hoveredObject.name);
  showModal(hoveredObject.name);
});

window.addEventListener("keydown", onKeyDown);
window.addEventListener("keyup", onKeyUp);
modalExitButton.addEventListener("click", (e) => {
  e.stopPropagation();
  hideModal();
});

// =====================
// ANIMATE
// =====================
function animate() {
  if (pauseRender) return;

  if (!gameStarted) {
    renderer.render(scene, camera);
    return;
  }

  if (!modalOpen) {
    updatePlayer();
    handleContinuousMovement();

    raycaster.setFromCamera(pointer, camera);
    const intersects = raycaster.intersectObjects(intersectObjects);

    if (intersects.length > 0) {
      document.body.style.cursor = "pointer";
      hoveredObject = intersects[0].object;
    } else {
      hoveredObject = null;
      document.body.style.cursor = "default";
    }
  }

  if (character.instance) {
    camera.position.copy(character.instance.position).add(cameraOffset);
    camera.lookAt(character.instance.position);
  }

  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);
