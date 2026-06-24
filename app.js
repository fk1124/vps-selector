(function () {
  const dataset = window.VPS_DATA || { meta: {}, products: [] };
  const products = dataset.products || [];
  const scoreKeys = ["brand", "reputation", "route", "stability", "ip", "upstream"];
  const scoreLabels = dataset.meta.scoreLabels || {
    brand: "品牌",
    reputation: "口碑",
    route: "线路级别",
    stability: "线路稳定性",
    ip: "IP质量",
    upstream: "上游",
  };
  const priorityOptions = [
    ["none", "不设置"],
    ["score", "综合评分"],
    ["brand", "品牌"],
    ["reputation", "口碑"],
    ["route", "线路"],
    ["stability", "稳定"],
    ["ip", "IP"],
    ["upstream", "上游"],
    ["tier", "T 级别"],
    ["price", "价格下限"],
  ];

  const state = {
    currentView: "list",
    query: "",
    filters: new Set(),
    sort: "smart",
    priorities: ["route", "stability", "ip"],
    radarBrands: new Set(),
    radarScope: "matched",
    radarTier: "all",
    radarRegion: "all",
    radarPlace: "all",
    radarTag: "all",
    radarPrice: "all",
    radarStrength: "all",
    radarScoreFloor: "0",
    radarWeakness: "none",
    radarSearch: "",
    candidates: new Set(),
    excluded: new Set(),
    selectedId: null,
  };

  const els = {
    viewButtons: document.querySelectorAll("[data-view]"),
    viewPanels: document.querySelectorAll("[data-view-panel]"),
    searchInput: document.getElementById("searchInput"),
    filterGroups: document.getElementById("filterGroups"),
    activeTags: document.getElementById("activeTags"),
    matchCount: document.getElementById("matchCount"),
    productGrid: document.getElementById("productGrid"),
    sortSelect: document.getElementById("sortSelect"),
    candidateCount: document.getElementById("candidateCount"),
    excludedCount: document.getElementById("excludedCount"),
    decisionHint: document.getElementById("decisionHint"),
    priorityOne: document.getElementById("priorityOne"),
    priorityTwo: document.getElementById("priorityTwo"),
    priorityThree: document.getElementById("priorityThree"),
    radarScope: document.getElementById("radarScope"),
    radarTier: document.getElementById("radarTier"),
    radarRegion: document.getElementById("radarRegion"),
    radarPlace: document.getElementById("radarPlace"),
    radarTag: document.getElementById("radarTag"),
    radarPrice: document.getElementById("radarPrice"),
    radarStrength: document.getElementById("radarStrength"),
    radarScoreFloor: document.getElementById("radarScoreFloor"),
    radarWeakness: document.getElementById("radarWeakness"),
    radarSearch: document.getElementById("radarSearch"),
    radarCount: document.getElementById("radarCount"),
    radarGrid: document.getElementById("radarGrid"),
    brandPickedCount: document.getElementById("brandPickedCount"),
    brandChecks: document.getElementById("brandChecks"),
    detailTier: document.getElementById("detailTier"),
    detailName: document.getElementById("detailName"),
    detailMeta: document.getElementById("detailMeta"),
    detailVerdict: document.getElementById("detailVerdict"),
    detailCandidate: document.getElementById("detailCandidate"),
    detailExclude: document.getElementById("detailExclude"),
    radarChart: document.getElementById("radarChart"),
    scoreBars: document.getElementById("scoreBars"),
    detailSpecs: document.getElementById("detailSpecs"),
    detailLine: document.getElementById("detailLine"),
    detailUpstream: document.getElementById("detailUpstream"),
    detailReview: document.getElementById("detailReview"),
    detailTags: document.getElementById("detailTags"),
    detailSources: document.getElementById("detailSources"),
  };

  const regionGroupLabels = topValues("regionGroup");
  const regionGroupLabelSet = new Set(regionGroupLabels);
  const merchantLabels = topValues("merchant");
  const radarTags = [
    "主力机",
    "备用 / 补位",
    "项目 / 建站",
    "落地 / 解锁",
    "玩具 / 测评",
    "二手 / 存量",
    "CN2 GIA",
    "CMI / CMIN2",
    "9929 / CUG",
    "移动友好",
    "原生 / 解锁",
    "高防 / 业务",
  ];

  const filterGroups = [
    {
      id: "intent",
      title: "选机意图",
      items: [
        tagItem("主力机"),
        tagItem("备用 / 补位"),
        tagItem("项目 / 建站"),
        tagItem("落地 / 解锁"),
        tagItem("玩具 / 测评"),
        tagItem("二手 / 存量"),
      ],
    },
    {
      id: "route",
      title: "线路与网络",
      items: [
        tagItem("CN2 GIA"),
        tagItem("CMI / CMIN2"),
        tagItem("9929 / CUG"),
        tagItem("BGP 多线"),
        tagItem("移动友好"),
        tagItem("电信友好"),
        tagItem("联通友好"),
        tagItem("低延迟"),
        tagItem("国际大流量"),
        tagItem("高带宽"),
        tagItem("原生 / 解锁"),
        tagItem("高防 / 业务"),
      ],
    },
    {
      id: "regionGroup",
      title: "地区大类",
      items: regionGroupLabels.map((label) => ({ label, type: "regionGroup" })),
    },
    {
      id: "region",
      title: "具体地区",
      items: topValues("region")
        .filter((label) => !regionGroupLabelSet.has(label))
        .map((label) => ({ label, type: "region" })),
      collapsed: true,
    },
    {
      id: "quality",
      title: "档位与评分",
      items: [
        tierItem("T0"),
        tierItem("T0.5"),
        tierItem("T1"),
        tierItem("T1.5"),
        tierItem("T2"),
        tierItem("T3"),
        tierItem("T4"),
        tagItem("旗舰优先"),
        tagItem("稳妥推荐"),
        tagItem("谨慎短付"),
        scoreItem("综合 4.5+"),
        scoreItem("线路 5 分"),
        scoreItem("IP 5 分"),
        scoreItem("稳定 5 分"),
      ],
    },
    {
      id: "price",
      title: "价格",
      items: [
        priceItem("$5 以下", 0, 5),
        priceItem("$10 以下", 0, 10),
        priceItem("$20 以下", 0, 20),
        priceItem("$50 以下", 0, 50),
        priceItem("有明确美元价", 0, Number.POSITIVE_INFINITY),
      ],
    },
    {
      id: "merchant",
      title: "商家全量",
      items: merchantLabels.map((label) => ({ label, type: "merchant" })),
      collapsed: true,
    },
  ];

  init();

  function init() {
    state.radarBrands = new Set(merchantLabels);
    renderFilters();
    renderPriorityControls();
    renderRadarFilterControls();
    renderBrandChecks();
    bindEvents();
    const best = sortProducts(products, "smart")[0];
    if (best) {
      state.selectedId = best.id;
      renderDetail(best);
    }
    render();
  }

  function tagItem(label) {
    return { label, type: "tag" };
  }

  function tierItem(label) {
    return { label, type: "tier" };
  }

  function scoreItem(label) {
    return { label, type: "score" };
  }

  function priceItem(label, min, max) {
    return { label, type: "price", min, max };
  }

  function renderPriorityControls() {
    const optionsHtml = priorityOptions
      .map(([value, label]) => `<option value="${escapeAttr(value)}">${escapeHtml(label)}</option>`)
      .join("");
    [els.priorityOne, els.priorityTwo, els.priorityThree].forEach((select, index) => {
      select.innerHTML = optionsHtml;
      select.value = state.priorities[index];
    });
  }

  function renderRadarFilterControls() {
    els.radarRegion.innerHTML = `<option value="all">全部</option>${regionGroupLabels
      .map((label) => `<option value="${escapeAttr(label)}">${escapeHtml(label)}</option>`)
      .join("")}`;
    els.radarPlace.innerHTML = `<option value="all">全部</option>${topValues("region")
      .map((label) => `<option value="${escapeAttr(label)}">${escapeHtml(label)}</option>`)
      .join("")}`;
    els.radarTag.innerHTML = `<option value="all">全部</option>${radarTags
      .map((label) => `<option value="${escapeAttr(label)}">${escapeHtml(label)}</option>`)
      .join("")}`;
  }

  function renderBrandChecks() {
    els.brandPickedCount.textContent = `${state.radarBrands.size}/${merchantLabels.length}`;
    els.brandChecks.innerHTML = merchantLabels
      .map((label) => {
        const count = products.filter((item) => item.merchant === label).length;
        return `
          <label class="brand-check">
            <input type="checkbox" value="${escapeAttr(label)}" ${state.radarBrands.has(label) ? "checked" : ""} />
            <span>${escapeHtml(label)}</span>
            <small>${count}</small>
          </label>
        `;
      })
      .join("");
  }

  function renderFilters() {
    els.filterGroups.innerHTML = filterGroups
      .map((group) => {
        return `
          <details class="filter-group" ${group.collapsed ? "" : "open"}>
            <summary>
              <span>${escapeHtml(group.title)}</span>
              <strong>${group.items.length}</strong>
            </summary>
            <div class="chip-row">
              ${group.items.map((item) => filterChip(item)).join("")}
            </div>
          </details>
        `;
      })
      .join("");
  }

  function filterChip(item) {
    const count = countForFilter(item);
    return `
      <button class="chip" type="button" data-filter="${escapeAttr(item.label)}">
        <span>${escapeHtml(item.label)}</span>
        <small>${count}</small>
      </button>
    `;
  }

  function bindEvents() {
    els.viewButtons.forEach((button) => {
      button.addEventListener("click", () => setView(button.dataset.view));
    });

    document.getElementById("backToList").addEventListener("click", () => setView("list"));

    els.searchInput.addEventListener("input", (event) => {
      state.query = event.target.value.trim();
      render();
    });

    els.filterGroups.addEventListener("click", (event) => {
      const chip = event.target.closest("[data-filter]");
      if (!chip) return;
      toggleFilter(chip.dataset.filter);
    });

    els.activeTags.addEventListener("click", (event) => {
      const chip = event.target.closest("[data-filter]");
      if (!chip) return;
      toggleFilter(chip.dataset.filter);
    });

    document.getElementById("resetFilters").addEventListener("click", clearFilters);

    els.sortSelect.addEventListener("change", (event) => {
      state.sort = event.target.value;
      render();
    });

    [els.priorityOne, els.priorityTwo, els.priorityThree].forEach((select, index) => {
      select.addEventListener("change", (event) => {
        state.priorities[index] = event.target.value;
        renderRadarGrid();
      });
    });

    [
      [els.radarScope, "radarScope"],
      [els.radarTier, "radarTier"],
      [els.radarRegion, "radarRegion"],
      [els.radarPlace, "radarPlace"],
      [els.radarTag, "radarTag"],
      [els.radarPrice, "radarPrice"],
      [els.radarStrength, "radarStrength"],
      [els.radarScoreFloor, "radarScoreFloor"],
      [els.radarWeakness, "radarWeakness"],
    ].forEach(([select, key]) => {
      select.addEventListener("change", (event) => {
        state[key] = event.target.value;
        renderRadarGrid();
      });
    });

    els.radarSearch.addEventListener("input", (event) => {
      state.radarSearch = event.target.value.trim();
      renderRadarGrid();
    });

    els.brandChecks.addEventListener("change", (event) => {
      const input = event.target.closest('input[type="checkbox"]');
      if (!input) return;
      if (input.checked) {
        state.radarBrands.add(input.value);
      } else {
        state.radarBrands.delete(input.value);
      }
      renderBrandChecks();
      renderRadarGrid();
    });

    document.getElementById("selectAllBrands").addEventListener("click", () => {
      state.radarBrands = new Set(merchantLabels);
      renderBrandChecks();
      renderRadarGrid();
    });

    document.getElementById("clearAllBrands").addEventListener("click", () => {
      state.radarBrands.clear();
      renderBrandChecks();
      renderRadarGrid();
    });

    document.addEventListener("click", (event) => {
      const decisionButton = event.target.closest("[data-decision]");
      if (decisionButton) {
        event.stopPropagation();
        updateDecision(decisionButton.dataset.decision, decisionButton.dataset.productId || state.selectedId);
        return;
      }

      const target = event.target.closest("[data-product-id]");
      if (!target) return;
      const item = products.find((product) => product.id === target.dataset.productId);
      if (!item) return;
      state.selectedId = item.id;
      renderDetail(item);
      syncSelectedCards();
      if (target.classList.contains("radar-card")) {
        document.getElementById("detail").scrollIntoView({ block: "start", behavior: "smooth" });
      } else if (window.matchMedia("(max-width: 1380px)").matches) {
        document.getElementById("detail").scrollIntoView({ block: "start", behavior: "smooth" });
      }
    });

    document.getElementById("closeDetail").addEventListener("click", () => {
      const target = state.currentView === "radar" ? "radarView" : "products";
      document.getElementById(target).scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }

  function setView(view) {
    state.currentView = view;
    els.viewButtons.forEach((button) => button.classList.toggle("active", button.dataset.view === view));
    els.viewPanels.forEach((panel) => panel.classList.toggle("active", panel.dataset.viewPanel === view));
    if (view === "radar") renderRadarGrid();
  }

  function toggleFilter(label) {
    if (state.filters.has(label)) {
      state.filters.delete(label);
    } else {
      state.filters.add(label);
    }
    render();
  }

  function clearFilters() {
    state.filters.clear();
    state.query = "";
    els.searchInput.value = "";
    render();
  }

  function updateDecision(action, productId) {
    if (!productId) return;
    if (action === "candidate") {
      if (state.candidates.has(productId)) {
        state.candidates.delete(productId);
      } else {
        state.candidates.add(productId);
        state.excluded.delete(productId);
      }
    }
    if (action === "exclude") {
      if (state.excluded.has(productId)) {
        state.excluded.delete(productId);
      } else {
        state.excluded.add(productId);
        state.candidates.delete(productId);
      }
    }
    renderDecisionState();
    renderProducts(sortProducts(getMatchedProducts(), state.sort));
    if (state.currentView === "radar") renderRadarGrid();
    const selected = products.find((item) => item.id === state.selectedId);
    if (selected) renderDetail(selected);
  }

  function render() {
    const matched = getMatchedProducts();
    const sorted = sortProducts(matched, state.sort);
    els.matchCount.textContent = matched.length;
    renderActiveTags();
    syncChipState();
    renderProducts(sorted);
    renderDecisionState();
    if (state.currentView === "radar") {
      renderRadarGrid();
    } else {
      els.radarCount.textContent = getRadarProducts().length;
    }
  }

  function renderDecisionState() {
    els.candidateCount.textContent = state.candidates.size;
    els.excludedCount.textContent = state.excluded.size;
    els.decisionHint.textContent =
      state.candidates.size > 0
        ? `已有 ${state.candidates.size} 个候选，可在六维图里切换“只看候选”。`
        : "点击产品卡片里的按钮，把值得继续看的机器加入候选。";
    syncSelectedCards();
  }

  function getMatchedProducts() {
    const query = state.query.toLowerCase();
    const groupedFilters = groupActiveFilters();
    return products.filter((item) => {
      if (query && !searchText(item).includes(query)) return false;
      for (const filters of groupedFilters.values()) {
        if (!filters.some((filter) => matchesFilter(item, filter.label))) return false;
      }
      return true;
    });
  }

  function groupActiveFilters() {
    const groups = new Map();
    for (const label of state.filters) {
      const filter = findFilter(label) || { label, type: "tag", groupId: "tag" };
      const key = filter.groupId || filter.type;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(filter);
    }
    return groups;
  }

  function matchesFilter(item, filter) {
    const filterMeta = findFilter(filter);
    if (filterMeta?.type === "price") {
      return item.priceMinUsd != null && item.priceMinUsd >= filterMeta.min && item.priceMinUsd <= filterMeta.max;
    }
    if (filterMeta?.type === "score") {
      if (filter === "综合 4.5+") return item.scoreTotal >= 4.5;
      if (filter === "线路 5 分") return item.scores.route === 5;
      if (filter === "IP 5 分") return item.scores.ip === 5;
      if (filter === "稳定 5 分") return item.scores.stability === 5;
    }
    return (
      item.tags.includes(filter) ||
      item.merchant === filter ||
      item.region === filter ||
      item.regionGroup === filter ||
      item.tier === filter
    );
  }

  function findFilter(label) {
    for (const group of filterGroups) {
      const found = group.items.find((item) => item.label === label);
      if (found) return { ...found, groupId: group.id || group.title };
    }
    return null;
  }

  function countForFilter(filter) {
    return products.filter((item) => matchesFilter(item, filter.label)).length;
  }

  function searchText(item) {
    return [
      item.merchant,
      item.product,
      item.region,
      item.regionGroup,
      item.tier,
      item.lineNote,
      item.upstreamNote,
      item.richEval,
      item.review,
      item.cpu,
      item.memory,
      item.disk,
      item.traffic,
      item.bandwidth,
      item.price,
      item.tags.join(" "),
    ]
      .join(" ")
      .toLowerCase();
  }

  function getRadarProducts() {
    let base = state.radarScope === "all" ? products : getMatchedProducts();
    if (state.radarScope === "candidates") base = products.filter((item) => state.candidates.has(item.id));
    if (state.radarScope === "notExcluded") base = base.filter((item) => !state.excluded.has(item.id));
    return sortRadarProducts(base.filter(matchesRadarFilters));
  }

  function matchesRadarFilters(item) {
    if (!state.radarBrands.has(item.merchant)) return false;
    if (state.radarTier === "premium" && !["T0", "T0.5"].includes(item.tier)) return false;
    if (state.radarTier === "t1plus" && item.tierValue > 1.5) return false;
    if (state.radarTier === "playable" && item.tierValue < 2) return false;
    if (state.radarRegion !== "all" && item.regionGroup !== state.radarRegion) return false;
    if (state.radarPlace !== "all" && item.region !== state.radarPlace) return false;
    if (state.radarTag !== "all" && !item.tags.includes(state.radarTag)) return false;
    if (!matchesRadarPrice(item)) return false;
    if (state.radarStrength !== "all" && item.scores[state.radarStrength] !== 5) return false;
    if (state.radarScoreFloor === "all4" && scoreKeys.some((key) => item.scores[key] < 4)) return false;
    if (state.radarScoreFloor !== "all4" && item.scoreTotal < Number(state.radarScoreFloor)) return false;
    if (state.radarWeakness !== "none" && item.scores[state.radarWeakness] >= 4) return false;
    if (state.radarSearch && !searchText(item).includes(state.radarSearch.toLowerCase())) return false;
    return true;
  }

  function matchesRadarPrice(item) {
    const price = item.priceMinUsd;
    if (state.radarPrice === "all") return true;
    if (state.radarPrice === "unknown") return price == null;
    if (state.radarPrice === "priced") return price != null;
    if (price == null) return false;
    if (state.radarPrice === "under5") return price <= 5;
    if (state.radarPrice === "under10") return price <= 10;
    if (state.radarPrice === "under20") return price <= 20;
    if (state.radarPrice === "under50") return price <= 50;
    return true;
  }

  function sortProducts(list, mode) {
    const copy = [...list];
    copy.sort((a, b) => compareByMode(a, b, mode) || fallbackCompare(a, b));
    return copy;
  }

  function sortRadarProducts(list) {
    const copy = [...list];
    copy.sort((a, b) => {
      for (const priority of state.priorities) {
        if (priority === "none") continue;
        const diff = compareByMode(a, b, priority);
        if (diff) return diff;
      }
      return fallbackCompare(a, b);
    });
    return copy;
  }

  function compareByMode(a, b, mode) {
    if (mode === "merchant") return a.merchant.localeCompare(b.merchant, "zh-Hans-CN");
    if (mode === "price") {
      const ap = a.priceMinUsd == null ? Number.POSITIVE_INFINITY : a.priceMinUsd;
      const bp = b.priceMinUsd == null ? Number.POSITIVE_INFINITY : b.priceMinUsd;
      if (ap !== bp) return ap - bp;
      return 0;
    }
    if (mode === "tier") {
      if (a.tierValue !== b.tierValue) return a.tierValue - b.tierValue;
      return 0;
    }
    if (mode === "score") {
      if (b.scoreTotal !== a.scoreTotal) return b.scoreTotal - a.scoreTotal;
      return 0;
    }
    if (mode === "smart") {
      const smartA = smartScore(a);
      const smartB = smartScore(b);
      if (smartB !== smartA) return smartB - smartA;
      return 0;
    }
    if (scoreKeys.includes(mode)) {
      if (b.scores[mode] !== a.scores[mode]) return b.scores[mode] - a.scores[mode];
      return 0;
    }
    return 0;
  }

  function fallbackCompare(a, b) {
    if (b.scoreTotal !== a.scoreTotal) return b.scoreTotal - a.scoreTotal;
    if (a.tierValue !== b.tierValue) return a.tierValue - b.tierValue;
    return `${a.merchant} ${a.product}`.localeCompare(`${b.merchant} ${b.product}`, "zh-Hans-CN");
  }

  function smartScore(item) {
    const tierBoost = Math.max(0, 6 - item.tierValue) * 0.18;
    const tagBoost =
      (item.tags.includes("主力机") ? 0.18 : 0) +
      (item.tags.includes("旗舰优先") ? 0.16 : 0) +
      (item.tags.includes("谨慎短付") ? -0.2 : 0);
    return item.scoreTotal + tierBoost + tagBoost;
  }

  function renderActiveTags() {
    if (!state.filters.size) {
      els.activeTags.innerHTML = `<span class="empty">未选择筛选条件，当前显示全量产品池。</span>`;
      return;
    }
    els.activeTags.innerHTML = [...state.filters]
      .map(
        (label) => `
          <button class="chip active" type="button" data-filter="${escapeAttr(label)}">
            <span>${escapeHtml(label)} ×</span>
          </button>
        `,
      )
      .join("");
  }

  function syncChipState() {
    document.querySelectorAll("[data-filter]").forEach((chip) => {
      chip.classList.toggle("active", state.filters.has(chip.dataset.filter));
    });
  }

  function syncSelectedCards() {
    document.querySelectorAll("[data-product-id]").forEach((card) => {
      card.classList.toggle("selected", card.dataset.productId === state.selectedId);
      card.classList.toggle("is-candidate", state.candidates.has(card.dataset.productId));
      card.classList.toggle("is-excluded", state.excluded.has(card.dataset.productId));
    });
  }

  function renderProducts(items) {
    if (!items.length) {
      els.productGrid.innerHTML = `<div class="empty-state">没有匹配的产品。可以减少条件，或改用商家/地区关键词搜索。</div>`;
      return;
    }
    els.productGrid.innerHTML = items.map(productCardHtml).join("");
  }

  function productCardHtml(item) {
    const verdict = getVerdict(item);
    return `
      <article class="product-card ${item.id === state.selectedId ? "selected" : ""} ${state.candidates.has(item.id) ? "is-candidate" : ""} ${state.excluded.has(item.id) ? "is-excluded" : ""}" role="button" tabindex="0" data-product-id="${escapeAttr(item.id)}">
        <div class="card-top">
          <span class="tier-pill ${isHotTier(item) ? "hot" : ""}">${escapeHtml(item.tier)} · ${item.scoreTotal.toFixed(2)}</span>
          <span class="verdict-pill ${escapeAttr(verdict.kind)}">${escapeHtml(verdict.label)}</span>
        </div>
        <h3>${escapeHtml(item.merchant)} · ${escapeHtml(item.product)}</h3>
        <p>${escapeHtml(shortText(item.review || item.richEval, 76))}</p>
        <div class="card-decision">
          <button type="button" data-decision="candidate" data-product-id="${escapeAttr(item.id)}">${state.candidates.has(item.id) ? "移出候选" : "加入候选"}</button>
          <button type="button" data-decision="exclude" data-product-id="${escapeAttr(item.id)}">${state.excluded.has(item.id) ? "取消排除" : "排除"}</button>
        </div>
        <div class="meta-line">
          ${item.tags
            .slice(0, 6)
            .map((tag) => `<span class="tag-pill">${escapeHtml(tag)}</span>`)
            .join("")}
        </div>
        <div class="spec-grid">
          <span>CPU ${escapeHtml(item.cpu || "-")}</span>
          <span>内存 ${escapeHtml(item.memory || "-")}</span>
          <span>流量 ${escapeHtml(item.traffic || "-")}</span>
          <span>带宽 ${escapeHtml(item.bandwidth || "-")}</span>
          <span>价格 ${escapeHtml(item.price || "-")}</span>
          <span>地区 ${escapeHtml(item.region || "-")}</span>
        </div>
        <div class="score-line"><span style="width:${scorePercent(item.scoreTotal)}%"></span></div>
      </article>
    `;
  }

  function renderRadarGrid() {
    const items = getRadarProducts();
    els.brandPickedCount.textContent = `${state.radarBrands.size}/${merchantLabels.length}`;
    els.radarCount.textContent = items.length;
    if (!items.length) {
      els.radarGrid.innerHTML = `<div class="empty-state">当前筛选、品牌勾选和雷达筛选下没有可展示的六维图。</div>`;
      return;
    }
    els.radarGrid.innerHTML = items
      .map(
        (item) => `
          <article class="radar-card ${item.id === state.selectedId ? "selected" : ""} ${state.candidates.has(item.id) ? "is-candidate" : ""} ${state.excluded.has(item.id) ? "is-excluded" : ""}" role="button" tabindex="0" data-product-id="${escapeAttr(item.id)}">
            <div class="radar-card-head">
              <span class="tier-pill ${isHotTier(item) ? "hot" : ""}">${escapeHtml(item.tier)}</span>
              <strong>${item.scoreTotal.toFixed(2)}</strong>
            </div>
            <div class="mini-radar">${buildRadarSvg(item, { compact: true })}</div>
            <h3>${escapeHtml(item.merchant)}</h3>
            <p>${escapeHtml(item.product)}</p>
            <small>${escapeHtml(item.region)}</small>
          </article>
        `,
      )
      .join("");
  }

  function renderDetail(item) {
    const verdict = getVerdict(item);
    els.detailTier.textContent = `${item.tier} · ${item.scoreTotal.toFixed(2)}`;
    els.detailTier.classList.toggle("hot", isHotTier(item));
    els.detailName.textContent = `${item.merchant} · ${item.product}`;
    els.detailMeta.textContent = `${item.region} / ${item.price || "价格待复核"}`;
    els.detailVerdict.className = `detail-verdict ${verdict.kind}`;
    els.detailVerdict.innerHTML = `<strong>${escapeHtml(verdict.label)}</strong><span>${escapeHtml(verdict.reason)}</span>`;
    els.detailCandidate.textContent = state.candidates.has(item.id) ? "移出候选" : "加入候选";
    els.detailCandidate.dataset.decision = "candidate";
    els.detailCandidate.dataset.productId = item.id;
    els.detailExclude.textContent = state.excluded.has(item.id) ? "取消排除" : "排除";
    els.detailExclude.dataset.decision = "exclude";
    els.detailExclude.dataset.productId = item.id;
    els.radarChart.innerHTML = buildRadarSvg(item);
    els.scoreBars.innerHTML = scoreKeys
      .map(
        (key) => `
          <div class="bar-row">
            <span>${escapeHtml(scoreLabels[key])}</span>
            <div class="bar-track"><span style="width:${item.scores[key] * 20}%"></span></div>
            <strong>${item.scores[key]}</strong>
          </div>
        `,
      )
      .join("");
    els.detailSpecs.innerHTML = [
      ["CPU", item.cpu],
      ["内存", item.memory],
      ["硬盘", item.disk],
      ["流量", item.traffic],
      ["带宽", item.bandwidth],
      ["价格", item.price],
    ]
      .map(
        ([label, value]) => `
          <article>
            <span>${escapeHtml(label)}</span>
            <strong>${escapeHtml(value || "-")}</strong>
          </article>
        `,
      )
      .join("");
    els.detailLine.textContent = item.lineNote || "-";
    els.detailUpstream.textContent = item.upstreamNote || "-";
    els.detailReview.textContent = item.review || item.richEval || "-";
    els.detailTags.innerHTML = item.tags.map((tag) => `<span class="tag-pill">${escapeHtml(tag)}</span>`).join("");
    els.detailSources.innerHTML = item.sources.length
      ? `
        <span>来源</span>
        ${item.sources
          .slice(0, 4)
          .map(
            (url) => `
              <a href="${escapeAttr(url)}" target="_blank" rel="noreferrer">
                ${escapeHtml(url)}
              </a>
            `,
          )
          .join("")}
      `
      : "";
  }

  function getVerdict(item) {
    const minScore = Math.min(...scoreKeys.map((key) => item.scores[key]));
    if (state.excluded.has(item.id)) return { kind: "excluded", label: "已排除", reason: "你已把它移出当前决策范围。" };
    if (state.candidates.has(item.id)) return { kind: "candidate", label: "候选中", reason: "适合继续和其他候选横向比较。" };
    if (item.scoreTotal >= 4.65 && item.tierValue <= 0.5) return { kind: "primary", label: "主力优先", reason: "综合分和档位都高，适合作为主力候选。" };
    if (item.scoreTotal >= 4.1 && minScore >= 3) return { kind: "steady", label: "稳妥可看", reason: "整体短板不明显，适合进入二轮筛选。" };
    if (item.tags.includes("玩具 / 测评") || item.tags.includes("谨慎短付") || item.tierValue >= 3) return { kind: "test", label: "短付测试", reason: "更适合验证线路、IP 或特殊用途，不建议直接长期。" };
    return { kind: "neutral", label: "按需比较", reason: "需要结合地区、线路和价格继续比较。" };
  }

  function buildRadarSvg(item, options = {}) {
    const compact = options.compact === true;
    const size = compact ? 220 : 340;
    const cx = size / 2;
    const cy = compact ? 104 : 158;
    const radius = compact ? 68 : 108;
    const axis = scoreKeys.map((key, index) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / scoreKeys.length;
      return { key, label: scoreLabels[key], angle };
    });
    const grid = [1, 2, 3, 4, 5]
      .map((level) => {
        const r = (radius * level) / 5;
        return `<polygon points="${axis.map((a) => point(cx, cy, r, a.angle)).join(" ")}" fill="none" stroke="rgba(82,105,129,0.16)" stroke-width="1" />`;
      })
      .join("");
    const spokes = axis
      .map((a) => `<line x1="${cx}" y1="${cy}" x2="${pointX(cx, radius, a.angle)}" y2="${pointY(cy, radius, a.angle)}" stroke="rgba(82,105,129,0.18)" />`)
      .join("");
    const shape = axis.map((a) => point(cx, cy, (radius * (item.scores[a.key] || 0)) / 5, a.angle)).join(" ");
    const dots = axis
      .map((a) => {
        const value = item.scores[a.key] || 0;
        return `<circle cx="${pointX(cx, (radius * value) / 5, a.angle)}" cy="${pointY(cy, (radius * value) / 5, a.angle)}" r="${compact ? 3 : 4.2}" fill="#5aa9f4" />`;
      })
      .join("");
    const labels = axis
      .map((a) => {
        const x = pointX(cx, radius + (compact ? 18 : 28), a.angle);
        const y = pointY(cy, radius + (compact ? 18 : 28), a.angle);
        return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" fill="#526981" font-size="${compact ? 9 : 12}" font-weight="800">${escapeHtml(a.label)}</text>`;
      })
      .join("");
    const footer = compact
      ? ""
      : `<text x="${cx}" y="316" text-anchor="middle" fill="#172743" font-size="14" font-weight="900">综合 ${item.scoreTotal.toFixed(2)} / 5</text>`;

    return `
      <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeAttr(item.product)} 六维评分">
        <defs>
          <linearGradient id="radarFill-${escapeAttr(item.id)}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#63d7bf" stop-opacity="0.6" />
            <stop offset="100%" stop-color="#5aa9f4" stop-opacity="0.6" />
          </linearGradient>
        </defs>
        ${grid}
        ${spokes}
        <polygon points="${shape}" fill="url(#radarFill-${escapeAttr(item.id)})" stroke="#4d9df0" stroke-width="${compact ? 2 : 2.5}" />
        ${dots}
        ${labels}
        ${footer}
      </svg>
    `;
  }

  function topValues(key) {
    const counts = new Map();
    products.forEach((item) => counts.set(item[key], (counts.get(item[key]) || 0) + 1));
    return [...counts.entries()]
      .filter(([label]) => label)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hans-CN"))
      .map(([label]) => label);
  }

  function isHotTier(item) {
    return item.tier === "T0" || item.tier === "T0.5";
  }

  function scorePercent(score) {
    return Math.max(0, Math.min(100, (score / 5) * 100));
  }

  function shortText(text, max) {
    const value = String(text || "");
    return value.length > max ? `${value.slice(0, max)}...` : value;
  }

  function point(cx, cy, radius, angle) {
    return `${pointX(cx, radius, angle).toFixed(1)},${pointY(cy, radius, angle).toFixed(1)}`;
  }

  function pointX(cx, radius, angle) {
    return cx + Math.cos(angle) * radius;
  }

  function pointY(cy, radius, angle) {
    return cy + Math.sin(angle) * radius;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }
})();
