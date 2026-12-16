document.addEventListener("DOMContentLoaded", () => {
  initMap();
  renderIslandList("all");
  setupFilters();
  setupDiagnosis();
  setupModal();
});

// 1. 地図（Leaflet）の初期化
function initMap() {
  // 鹿児島〜奄美群島が見渡せる中心座標
  const map = L.map("map").setView([29.5, 130.0], 7);

 L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png", {
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>'
  }).addTo(map);

  ISLANDS_DATA.forEach((island) => {
    const marker = L.marker([island.lat, island.lng]).addTo(map);
    const popupContent = `
      <div style="text-align:center; min-width:140px;">
        <strong>${island.emoji} ${island.name}</strong><br>
        <span style="font-size:0.8rem; color:#555;">${island.area}</span><br>
        <button onclick="openModalById('${island.id}')" 
          style="margin-top:6px; padding:4px 10px; background:#0077b6; color:#fff; border:none; border-radius:4px; cursor:pointer;">
          詳細を見る
        </button>
      </div>
    `;
    marker.bindPopup(popupContent);
  });
}

// 2. 離島カードのHTMLを生成する共通関数
function createIslandCard(island, matchScore = null) {
  const card = document.createElement("div");
  card.className = "island-card";
  card.addEventListener("click", () => openModal(island));

  // 写真URLがあれば写真、なければグラデーション＋絵文字
  const thumbStyle = island.imageUrl
    ? `background-image: url('${island.imageUrl}');`
    : `background: ${island.gradient};`;

  const thumbContent = island.imageUrl ? "" : island.emoji;
  const badgeHtml = matchScore !== null
    ? `<span class="match-badge">マッチ度 ${matchScore}%</span>`
    : "";

  const tagsHtml = island.tags.map(tag => `<span class="tag">#${tag}</span>`).join("");

  card.innerHTML = `
    <div class="card-thumb" style="${thumbStyle}">
      ${badgeHtml}
      ${thumbContent}
    </div>
    <div class="card-body">
      <div class="card-area">${island.area}</div>
      <h3 class="card-title">${island.name}</h3>
      <p class="card-desc">${island.catchphrase}</p>
      <div class="card-tags">${tagsHtml}</div>
    </div>
  `;
  return card;
}

// 3. 離島一覧の表示＆エリア絞り込み
function renderIslandList(selectedArea) {
  const grid = document.getElementById("islands-grid");
  grid.innerHTML = "";

  const filtered = selectedArea === "all"
    ? ISLANDS_DATA
    : ISLANDS_DATA.filter(island => island.area === selectedArea);

  filtered.forEach(island => {
    grid.appendChild(createIslandCard(island));
  });
}

function setupFilters() {
  const buttons = document.querySelectorAll(".filter-btn");
  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      buttons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderIslandList(btn.dataset.area);
    });
  });
}

// 4. 離島診断ロジック
function setupDiagnosis() {
  const form = document.getElementById("diagnosis-form");
  const resultArea = document.getElementById("diagnosis-result");
  const resultCards = document.getElementById("result-cards");
  const shareBtn = document.getElementById("share-x-btn");

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    const days = formData.get("days");
    const transport = formData.get("transport");
    const purpose = formData.get("purpose");

    // 各島のマッチ度を計算（最大100点）
    const scored = ISLANDS_DATA.map(island => {
      let score = 40; // ベース点
      if (island.recommendedDays.includes(days)) score += 20;
      if (island.transport.includes(transport)) score += 20;
      if (island.purposes.includes(purpose)) score += 20;
      return { island, score };
    });

    // スコアが高い順にソートして上位3つを取得
    scored.sort((a, b) => b.score - a.score);
    const top3 = scored.slice(0, 3);

    // 結果を描画
    resultCards.innerHTML = "";
    top3.forEach(item => {
      resultCards.appendChild(createIslandCard(item.island, item.score));
    });

    // X（Twitter）シェア用リンクを作成
    /*const topIslandName = top3[0].island.name;
    const shareText = encodeURIComponent(
      `私におすすめの鹿児島離島は「${topIslandName}」（マッチ度${top3[0].score}%）でした！🏝️\n#鹿児島離島 #かごしま離島ナビ`
    );
    shareBtn.href = `https://twitter.com/intent/tweet?text=${shareText}`;*/

    resultArea.classList.remove("hidden");
    resultArea.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

// 5. 詳細モーダル制御
function setupModal() {
  const modal = document.getElementById("island-modal");
  const closeBtn = document.getElementById("modal-close");
  const overlay = document.getElementById("modal-overlay");

  const closeModal = () => {
    modal.classList.add("hidden");
    modal.setAttribute("aria-hidden", "true");
  };

  closeBtn.addEventListener("click", closeModal);
  overlay.addEventListener("click", closeModal);
}

// 地図のポップアップボタンから呼べるようにグローバル登録
window.openModalById = function(id) {
  const island = ISLANDS_DATA.find(item => item.id === id);
  if (island) openModal(island);
};

function openModal(island) {
  const modal = document.getElementById("island-modal");
  const modalBody = document.getElementById("modal-body");

  const headerStyle = island.imageUrl
    ? `background-image: url('${island.imageUrl}');`
    : `background: ${island.gradient};`;

  const headerContent = island.imageUrl ? "" : island.emoji;
  const tagsHtml = island.tags.map(tag => `<span class="tag">#${tag}</span>`).join("");

  modalBody.innerHTML = `
    <div class="modal-header-img" style="${headerStyle}">${headerContent}</div>
    <div class="card-area">${island.area}</div>
    <h2 style="margin-bottom:8px;">${island.name}</h2>
    <div class="card-tags" style="margin-bottom:14px;">${tagsHtml}</div>
    <p>${island.description}</p>

    <div class="modal-info-list">
      <div class="modal-info-item"><strong>アクセス：</strong>${island.access}</div>
    </div>

    <div class="caution-box">
      <strong>💡 行く前の注意点</strong><br>
      ${island.caution}
    </div>
  `;

  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
}