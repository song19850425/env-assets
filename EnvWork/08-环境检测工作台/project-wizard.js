(function () {
  const scenes = window.PROJECT_SCENES || [];
  const storageKey = "env-fieldwork-project-v1";
  const purposes = {
    dc: { label: "调查 / 环评现状", description: "环境质量、场地调查、环评现状与背景调查" },
    zx: { label: "自行监测", description: "排污单位按许可证、自行监测方案开展的例行监测" },
    ys: { label: "验收监测", description: "竣工环保验收及验收期间的质量与排放核查" },
    jd: { label: "监督抽查 / 委托", description: "监督检查、执法抽查或一般委托检测" },
    yj: { label: "应急 / 投诉", description: "突发事件、投诉核查及其他快速响应任务" }
  };
  const categories = {
    water: { label: "水质", description: "地表水、地下水、废水、饮用水与微生物" },
    air: { label: "废气", description: "有组织、无组织、锅炉与燃烧废气" },
    ambient: { label: "环境空气", description: "环境空气质量、沉降与相关现状调查" },
    soil: { label: "土壤 / 沉积物", description: "建设用地、农用地、水系沉积物与固废属性" },
    noise: { label: "噪声", description: "厂界、建筑施工、区域与交通噪声" },
    combo: { label: "组合任务", description: "水、气、土壤、噪声等多要素组合监测" }
  };

  const view = document.querySelector("#wizard-view");
  if (!view) return;

  const flow = document.querySelector("#wizard-flow");
  const result = document.querySelector("#project-result");
  const backButton = document.querySelector("#wizard-back");
  const nextButton = document.querySelector("#wizard-next");
  const selectionSummary = document.querySelector("#wizard-selection-summary");
  let currentStep = 1;
  let project = readProject();
  let draft = project ? {
    purpose: project.purpose,
    category: project.category,
    sceneId: project.sceneId
  } : { purpose: "", category: "", sceneId: "" };

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function readProject() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (!saved || !scenes.some((scene) => scene.id === saved.sceneId) || !Array.isArray(saved.factors)) return null;
      return saved;
    } catch (error) {
      return null;
    }
  }

  function saveProject() {
    if (!project) return;
    project.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(storageKey, JSON.stringify(project));
    } catch (error) {
      // 存储不可用时仍保留当前页面内的项目状态。
    }
    syncProjectIndicators();
  }

  function getScene(sceneId) {
    return scenes.find((scene) => scene.id === sceneId);
  }

  function getLocalDate() {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
  }

  function makeTaskNo() {
    return `XM-${getLocalDate().replace(/-/g, "")}-01`;
  }

  function choiceButton(type, value, title, description, selected) {
    return `<button class="choice-card${selected ? " is-selected" : ""}" type="button" data-${type}="${value}" aria-pressed="${selected}"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(description)}</small><span aria-hidden="true">→</span></button>`;
  }

  function renderPurposes() {
    document.querySelector("#purpose-options").innerHTML = Object.entries(purposes).map(([id, item]) =>
      choiceButton("purpose", id, item.label, item.description, draft.purpose === id)
    ).join("");
  }

  function availableScenes() {
    return scenes.filter((scene) => scene.purposes.includes(draft.purpose));
  }

  function renderCategories() {
    const available = new Set(availableScenes().map((scene) => scene.category));
    document.querySelector("#category-options").innerHTML = Object.entries(categories)
      .filter(([id]) => available.has(id))
      .map(([id, item]) => choiceButton("category", id, item.label, item.description, draft.category === id))
      .join("");
  }

  function renderScenes() {
    const matches = availableScenes().filter((scene) => scene.category === draft.category);
    document.querySelector("#scene-options").innerHTML = matches.map((scene) => `
      <button class="scene-choice${draft.sceneId === scene.id ? " is-selected" : ""}" type="button" data-scene="${scene.id}" aria-pressed="${draft.sceneId === scene.id}">
        <span class="scene-choice-number">${String(scenes.indexOf(scene) + 1).padStart(2, "0")}</span>
        <span><strong>${escapeHtml(scene.title)}</strong><small>${escapeHtml(scene.note || scene.reference)}</small></span>
        <span class="scene-choice-count">${scene.factors.length} 项因子</span>
        <span class="scene-choice-arrow" aria-hidden="true">→</span>
      </button>`).join("");
  }

  function updateStep() {
    document.querySelectorAll("[data-wizard-step]").forEach((fieldset) => {
      fieldset.hidden = Number(fieldset.dataset.wizardStep) !== currentStep;
    });
    document.querySelectorAll("[data-step-indicator]").forEach((indicator) => {
      const index = Number(indicator.dataset.stepIndicator);
      indicator.classList.toggle("is-active", index === currentStep);
      indicator.classList.toggle("is-complete", index < currentStep);
      if (index === currentStep) indicator.setAttribute("aria-current", "step");
      else indicator.removeAttribute("aria-current");
    });
    backButton.disabled = currentStep === 1;
    nextButton.textContent = currentStep === 3 ? "生成项目清单" : "下一步";
    nextButton.disabled = currentStep === 1 ? !draft.purpose : currentStep === 2 ? !draft.category : !draft.sceneId;

    const parts = [];
    if (draft.purpose) parts.push(purposes[draft.purpose].label);
    if (draft.category) parts.push(categories[draft.category].label);
    if (draft.sceneId) parts.push(getScene(draft.sceneId).title);
    selectionSummary.textContent = parts.length ? parts.join(" / ") : "请选择检测目的";
  }

  function showWizard() {
    flow.hidden = false;
    result.hidden = true;
    document.querySelector("#wizard-title").textContent = "开始一个检测项目";
    renderPurposes();
    if (draft.purpose) renderCategories();
    if (draft.category) renderScenes();
    updateStep();
  }

  function createProject() {
    const scene = getScene(draft.sceneId);
    if (!scene) return;
    const previous = project && project.sceneId === scene.id ? project : null;
    project = {
      projectName: previous ? previous.projectName : `${scene.title}项目`,
      taskNo: previous ? previous.taskNo : makeTaskNo(),
      date: previous ? previous.date : getLocalDate(),
      point: previous ? previous.point : "",
      env: previous ? previous.env : "",
      purpose: draft.purpose,
      category: draft.category,
      sceneId: scene.id,
      sceneTitle: scene.title,
      factors: previous ? previous.factors : [...scene.factors],
      focusFactor: previous ? previous.focusFactor : scene.factors[0],
      createdAt: previous ? previous.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    saveProject();
    window.location.hash = "#/project";
  }

  function updateFactorCount() {
    const scene = getScene(project.sceneId);
    document.querySelector("#selected-factor-count").textContent = `已选 ${project.factors.length} / ${scene.factors.length}`;
  }

  function showProjectResult() {
    project = readProject() || project;
    if (!project) {
      window.location.hash = "#/wizard";
      return;
    }
    const scene = getScene(project.sceneId);
    flow.hidden = true;
    result.hidden = false;
    document.querySelector("#wizard-title").textContent = "当前项目清单";

    document.querySelectorAll("[data-project-field]").forEach((input) => {
      input.value = project[input.dataset.projectField] || "";
    });
    document.querySelector("#result-purpose").textContent = purposes[project.purpose].label;
    document.querySelector("#result-category").textContent = categories[project.category].label;
    document.querySelector("#result-scene").textContent = project.sceneTitle;
    document.querySelector("#result-reference").textContent = scene.reference || "请在正式方案中补充执行依据。";
    const note = document.querySelector("#result-note");
    note.textContent = scene.note ? `执行提醒：${scene.note}` : "执行提醒：点位、频次、工况和质控要求须结合委托文件逐项确认。";
    document.querySelector("#factor-checks").innerHTML = scene.factors.map((factor, index) => `
      <label class="factor-option">
        <input type="checkbox" data-factor-index="${index}"${project.factors.includes(factor) ? " checked" : ""}>
        <span>${escapeHtml(factor)}</span>
      </label>`).join("");
    updateFactorCount();
    syncProjectIndicators();
  }

  function syncProjectIndicators() {
    const topbarButton = document.querySelector("#current-project-button");
    const toolbarButton = document.querySelector("#toolbar-project-button");
    [topbarButton, toolbarButton].forEach((button) => {
      if (button) button.hidden = !project;
    });
    if (project && topbarButton) {
      topbarButton.textContent = `当前项目：${project.projectName}`;
      topbarButton.title = `${project.sceneTitle} · ${project.factors.length} 项因子`;
    }
  }

  function exportProject() {
    if (!project) return;
    const scene = getScene(project.sceneId);
    const lines = [
      `# ${project.projectName}`,
      "",
      "## 任务信息",
      "",
      `- 任务号 / 委托单号：${project.taskNo || "待填写"}`,
      `- 计划采样日期：${project.date || "待填写"}`,
      `- 点位名称：${project.point || "待填写"}`,
      `- 天气 / 工况：${project.env || "待填写"}`,
      `- 检测目的：${purposes[project.purpose].label}`,
      `- 监测介质：${categories[project.category].label}`,
      `- 执行场景：${project.sceneTitle}`,
      "",
      "## 拟测因子",
      "",
      ...(project.factors.length ? project.factors.map((factor, index) => `${index + 1}. ${factor}`) : ["尚未选择因子"]),
      "",
      "## 依据与执行提醒",
      "",
      scene.reference || "待补充执行依据。",
      "",
      scene.note || "点位、频次、工况和质控要求须结合委托文件逐项确认。",
      "",
      "## 后续工作",
      "",
      "1. 在采样场景模块复核频次、工况与原始因子。",
      "2. 在因子对照模块逐项核对方法标准和库内覆盖。",
      "3. 将任务信息带入记录校验器，逐瓶补充容器、固定剂、体积、时间与质控记录。",
      "4. 在作业资料库查阅对应介质的指南、记录表和检查清单。",
      "",
      "> 本清单用于方案准备与规则预检，不替代正式审核。",
      `> 导出时间：${new Date().toLocaleString("zh-CN")}`
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const link = document.createElement("a");
    const safeTaskNo = (project.taskNo || "未编号").replace(/[\\/:*?"<>|]/g, "-");
    link.href = URL.createObjectURL(blob);
    link.download = `项目清单_${safeTaskNo}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 500);
  }

  view.addEventListener("click", (event) => {
    const purposeButton = event.target.closest("[data-purpose]");
    const categoryButton = event.target.closest("[data-category]");
    const sceneButton = event.target.closest("[data-scene]");
    const wizardAction = event.target.closest("[data-wizard-action]");
    const factorAction = event.target.closest("[data-factor-action]");
    const projectAction = event.target.closest("[data-project-action]");

    if (purposeButton) {
      if (draft.purpose !== purposeButton.dataset.purpose) {
        draft.category = "";
        draft.sceneId = "";
      }
      draft.purpose = purposeButton.dataset.purpose;
      renderPurposes();
      renderCategories();
      updateStep();
    } else if (categoryButton) {
      if (draft.category !== categoryButton.dataset.category) draft.sceneId = "";
      draft.category = categoryButton.dataset.category;
      renderCategories();
      renderScenes();
      updateStep();
    } else if (sceneButton) {
      draft.sceneId = sceneButton.dataset.scene;
      renderScenes();
      updateStep();
    } else if (wizardAction) {
      if (wizardAction.dataset.wizardAction === "back" && currentStep > 1) {
        currentStep -= 1;
        updateStep();
      } else if (wizardAction.dataset.wizardAction === "next" && !nextButton.disabled) {
        if (currentStep < 3) {
          currentStep += 1;
          updateStep();
        } else {
          createProject();
        }
      }
    } else if (factorAction && project) {
      const scene = getScene(project.sceneId);
      project.factors = factorAction.dataset.factorAction === "all" ? [...scene.factors] : [];
      project.focusFactor = project.factors[0] || "";
      saveProject();
      showProjectResult();
    } else if (projectAction && projectAction.dataset.projectAction === "export") {
      exportProject();
    }
  });

  view.addEventListener("input", (event) => {
    const field = event.target.dataset.projectField;
    if (!field || !project) return;
    project[field] = event.target.value;
    saveProject();
  });

  view.addEventListener("change", (event) => {
    if (!event.target.matches("[data-factor-index]") || !project) return;
    const scene = getScene(project.sceneId);
    project.factors = [...document.querySelectorAll("[data-factor-index]:checked")]
      .map((input) => scene.factors[Number(input.dataset.factorIndex)]);
    if (!project.factors.includes(project.focusFactor)) project.focusFactor = project.factors[0] || "";
    saveProject();
    updateFactorCount();
  });

  function injectModuleContext(route, frame) {
    project = readProject() || project;
    if (!project) return;
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !doc.body) return;

    const style = doc.createElement("style");
    style.textContent = `
      #env-project-context{position:relative;z-index:900;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 18px;background:#0e5c63;color:#fff;font:12px/1.5 sans-serif}
      .env-context-title{display:flex;align-items:center;gap:10px;min-width:0}.env-context-title strong{font-size:11px;opacity:.72;white-space:nowrap}.env-context-title span{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .env-context-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}.env-context-actions button,.env-context-actions select{min-height:30px;border:1px solid rgba(255,255,255,.45);border-radius:3px;background:transparent;color:#fff;padding:4px 10px;font:11px sans-serif}.env-context-actions button{cursor:pointer}.env-context-actions button:hover{background:#fff;color:#0e5c63}.env-context-actions select{max-width:220px;background:#fff;color:#17202a}
      .env-context-status{opacity:.82}.env-linked-card{outline:3px solid #b4552e!important;outline-offset:3px}.env-linked-row{outline:2px solid #b4552e;outline-offset:-2px;background:#f3efe6!important}
      .env-project-factor-panel{padding:14px 18px;border-bottom:1px solid #dfe5e8;background:#f3efe6;color:#17202a;font:12px/1.7 sans-serif}.env-project-factor-panel strong{display:block;margin-bottom:8px}.env-project-factor-panel span{display:inline-block;margin:0 6px 6px 0;padding:2px 8px;border:1px solid #cbdadd;border-radius:3px;background:#fff}.env-project-factor-panel small{display:block;color:#42515e}
      @media(max-width:640px){#env-project-context{align-items:flex-start;flex-direction:column;gap:8px}.env-context-actions{justify-content:flex-start}.env-context-status{width:100%}}
      @media print{#env-project-context,.env-project-factor-panel{display:none!important}}
    `;
    doc.head.appendChild(style);

    const previousBar = doc.querySelector("#env-project-context");
    const previousPanel = doc.querySelector(".env-project-factor-panel");
    if (previousBar) previousBar.remove();
    if (previousPanel) previousPanel.remove();

    const bar = doc.createElement("div");
    bar.id = "env-project-context";
    bar.innerHTML = `
      <div class="env-context-title"><strong>当前项目</strong><span>${escapeHtml(project.projectName)}</span></div>
      <div class="env-context-actions"><span class="env-context-status">${escapeHtml(project.sceneTitle)} · ${project.factors.length} 项因子</span><button type="button" data-env-return>返回项目清单</button></div>`;
    doc.body.prepend(bar);
    bar.querySelector("[data-env-return]").addEventListener("click", () => {
      window.location.hash = "#/project";
    });

    if (route === "scenes") linkSceneModule(doc, win, bar);
    if (route === "factors") linkFactorModule(doc, win, bar);
    if (route === "validator") linkValidatorModule(doc, win, bar);
  }

  function linkSceneModule(doc, win, bar) {
    const cards = [...doc.querySelectorAll(".card")];
    const target = cards.find((card) => card.querySelector("h3")?.textContent.trim() === project.sceneTitle);
    const input = doc.querySelector("#q");
    if (!target || !input) return;
    input.value = project.sceneTitle;
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
    target.classList.add("env-linked-card");
    const details = target.querySelector("details");
    if (details) details.open = true;
    bar.querySelector(".env-context-status").textContent = "已定位当前项目场景";

    const clearButton = doc.createElement("button");
    clearButton.type = "button";
    clearButton.textContent = "显示全部场景";
    clearButton.addEventListener("click", () => {
      input.value = "";
      input.dispatchEvent(new win.Event("input", { bubbles: true }));
      target.classList.remove("env-linked-card");
      bar.querySelector(".env-context-status").textContent = "已恢复全部场景";
    });
    bar.querySelector(".env-context-actions").insertBefore(clearButton, bar.querySelector("[data-env-return]"));
    setTimeout(() => target.scrollIntoView({ block: "start" }), 200);
  }

  function preferredFactorCategory(factor) {
    if (/土壤|沉积物/.test(factor)) return "soil";
    if (/环境空气|PM10|PM2\.5|降尘/.test(factor)) return "ambient";
    if (/固定源|无组织|烟气|油烟|臭气|三甲胺/.test(factor)) return "air";
    if (/噪声|飞机/.test(factor)) return "noise";
    return project.category === "combo" ? "water" : project.category;
  }

  function linkFactorModule(doc, win, bar) {
    if (!project.factors.length) {
      bar.querySelector(".env-context-status").textContent = "当前项目尚未选择因子";
      return;
    }
    const select = doc.createElement("select");
    select.setAttribute("aria-label", "选择要核对的项目因子");
    select.innerHTML = project.factors.map((factor) => `<option value="${escapeHtml(factor)}"${factor === project.focusFactor ? " selected" : ""}>${escapeHtml(factor)}</option>`).join("");
    bar.querySelector(".env-context-actions").insertBefore(select, bar.querySelector("[data-env-return]"));

    const filterFactor = (factor) => {
      doc.querySelectorAll(".env-linked-row").forEach((row) => row.classList.remove("env-linked-row"));
      const preferred = preferredFactorCategory(factor);
      const allSections = [...doc.querySelectorAll(".section")];
      const sections = allSections.sort((a, b) => Number(b.id === `sec-${preferred}`) - Number(a.id === `sec-${preferred}`));
      let match = null;
      for (const section of sections) {
        const rows = [...section.querySelectorAll("tbody tr")];
        const row = rows.find((item) => item.querySelector("b")?.textContent.trim() === factor) || rows.find((item) => item.textContent.includes(factor));
        if (row) {
          match = { section, row };
          break;
        }
      }
      if (!match) {
        bar.querySelector(".env-context-status").textContent = "未找到精确对照，请缩短关键词后人工核对";
        return;
      }
      const category = match.section.id.replace("sec-", "");
      const tab = doc.querySelector(`.tab[data-c="${category}"]`);
      if (tab) tab.click();
      const input = doc.querySelector(`#kw-${category}`);
      if (input) {
        input.value = factor;
        input.dispatchEvent(new win.Event("input", { bubbles: true }));
      }
      match.row.classList.add("env-linked-row");
      bar.querySelector(".env-context-status").textContent = `正在核对：${factor}`;
      setTimeout(() => match.row.scrollIntoView({ block: "center" }), 100);
    };

    select.addEventListener("change", () => {
      project.focusFactor = select.value;
      saveProject();
      filterFactor(select.value);
    });
    filterFactor(project.focusFactor || project.factors[0]);
  }

  function linkValidatorModule(doc, win, bar) {
    const status = bar.querySelector(".env-context-status");
    const applyButton = doc.createElement("button");
    applyButton.type = "button";
    applyButton.textContent = "应用项目信息";
    bar.querySelector(".env-context-actions").insertBefore(applyButton, bar.querySelector("[data-env-return]"));

    const applyProject = () => {
      const values = { taskNo: project.taskNo, date: project.date, point: project.point, env: project.env };
      Object.entries(values).forEach(([id, value]) => {
        const input = doc.querySelector(`#${id}`);
        if (input) input.value = value || "";
      });
      if (typeof win.save === "function") win.save();
      status.textContent = "任务信息已带入，样品瓶信息请逐项确认";
    };

    applyButton.addEventListener("click", () => {
      let hasDraft = false;
      try { hasDraft = Boolean(win.localStorage.getItem("cg_record_draft")); } catch (error) { hasDraft = false; }
      if (hasDraft && !win.confirm("将更新记录中的任务号、日期、点位和工况，其他已填写内容保持不变。是否继续？")) return;
      applyProject();
    });

    let hasDraft = false;
    try { hasDraft = Boolean(win.localStorage.getItem("cg_record_draft")); } catch (error) { hasDraft = false; }
    if (!hasDraft) applyProject();

    const panel = doc.createElement("div");
    panel.className = "env-project-factor-panel";
    panel.innerHTML = `<strong>当前项目因子（${project.factors.length} 项）</strong><div>${project.factors.length ? project.factors.map((factor) => `<span>${escapeHtml(factor)}</span>`).join("") : "尚未选择因子"}</div><small>因子已带入供逐瓶记录时核对；容器、固定剂、保存时限和质控要求仍需按方法标准确认。</small>`;
    bar.insertAdjacentElement("afterend", panel);
  }

  window.projectWizard = {
    showWizard,
    showProjectResult,
    syncProjectIndicators,
    enhanceModule: injectModuleContext
  };

  renderPurposes();
  syncProjectIndicators();
})();
