const modules = {
  taxonomy: { title: "环境检测项目全分类", file: "modules/project-taxonomy.html", projectLinked: true },
  scenes: { title: "采样场景分类", file: "modules/sampling-scenes.html", projectLinked: true },
  validator: { title: "采样记录合规校验器", file: "modules/record-validator.html", projectLinked: true },
  factors: { title: "采样向导 × 一单一库", file: "modules/factor-crosswalk.html", projectLinked: true },
  resources: { title: "环保检测作业资料库", file: "modules/resource-library.html", projectLinked: true },
  containers: { title: "采样容器与工具图鉴", file: "modules/sampling-containers.html", projectLinked: true },
  soilguide: { title: "HJ/T 166 土壤监测图解", file: "modules/soil-hjt166-guide.html", projectLinked: true },
  water: { title: "基础水质自行监测", file: "modules/water-self-monitoring.html", projectLinked: true },
  specindex: { title: "五大技术规范图解索引", file: "modules/spec-index.html" },
  hj91: { title: "污水监测 HJ 91.1", file: "modules/spec-hj91-1.html" },
  hj164: { title: "地下水监测 HJ 164", file: "modules/spec-hj164.html" },
  hj194: { title: "环境空气手工监测 HJ 194", file: "modules/spec-hj194.html" },
  hj1405: { title: "排放口点位 HJ 1405", file: "modules/spec-hj1405.html" },
  aiworkflow: { title: "AI 全流程示意图", file: "modules/ai-workflow.html" },
  plansheet: { title: "现场采样计划表", file: "modules/form-sampling-plan.html" },
  recordsheet: { title: "现场采样记录表", file: "modules/form-field-record.html" },
  tasksheet: { title: "实验分组任务单", file: "modules/form-group-task.html" },
  handover: { title: "实验室交互方案", file: "modules/form-lab-handover.html" },
  organization: { title: "实验室人员架构与流程", file: "modules/lab-organization.html" },
  instruments: { title: "仪器设备配置助手", file: "modules/instrument-config.html" },
  layout: { title: "实验室完整平面图", file: "modules/lab-layout.html" },
  rooms: { title: "各房间平面布置", file: "modules/room-layouts.html" },
  utilities: { title: "实验室气路水路电路", file: "modules/lab-utilities.html" },
  cma: { title: "CMA 体系文件助手", file: "modules/cma-documents.html" },
  review: { title: "评审补充要求图解", file: "modules/review-requirements.html" },
  expansion: { title: "扩项评审陪跑资料包", file: "modules/expansion-review-pack.html" },
  limscompare: { title: "国内 LIMS 横向对比", file: "modules/lims-comparison.html" },
  limsroadmap: { title: "自研 LIMS 技术路线图", file: "modules/lims-roadmap.html" },
  onecode: { title: "采样一码到底", file: "modules/sampling-one-code.html", projectLinked: true },
  fivegas: { title: "五气分析仪教学", file: "modules/five-gas-teaching.html" },
  cod: { title: "COD 检测实验", file: "modules/cod-experiment.html" }
};

const dashboardView = document.querySelector("#dashboard-view");
const wizardView = document.querySelector("#wizard-view");
const moduleView = document.querySelector("#module-view");
const moduleFrame = document.querySelector("#module-frame");
const moduleTitle = document.querySelector("#active-module-title");
const standaloneLink = document.querySelector("#standalone-link");
const frameLoading = document.querySelector("#frame-loading");

function parseRoute() {
  if (window.location.hash === "#/wizard") return "wizard";
  if (window.location.hash === "#/project") return "project";
  const match = window.location.hash.match(/^#\/module\/([a-z]+)$/);
  return match && modules[match[1]] ? match[1] : "dashboard";
}

function routeHash(route) {
  if (route === "dashboard") return "#/";
  if (route === "wizard" || route === "project") return `#/${route}`;
  return `#/module/${route}`;
}

function setActiveNavigation(route) {
  document.querySelectorAll(".nav-item[data-route], .nav-item[data-module]").forEach((item) => {
    const itemRoute = item.dataset.module || item.dataset.route;
    const active = itemRoute === route || (route === "project" && itemRoute === "wizard");
    item.classList.toggle("is-active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
}

function renderRoute() {
  const route = parseRoute();
  const isDashboard = route === "dashboard";
  const isWizard = route === "wizard" || route === "project";
  const isModule = Boolean(modules[route]);
  dashboardView.hidden = !isDashboard;
  wizardView.hidden = !isWizard;
  moduleView.hidden = !isModule;
  setActiveNavigation(route);
  window.projectWizard.syncProjectIndicators();

  if (isDashboard) {
    document.title = "环境检测工作台";
    return;
  }

  if (isWizard) {
    document.title = `${route === "project" ? "当前项目清单" : "项目向导"} · 环境检测工作台`;
    if (route === "project") window.projectWizard.showProjectResult();
    else window.projectWizard.showWizard();
    return;
  }

  const currentModule = modules[route];
  document.title = `${currentModule.title} · 环境检测工作台`;
  moduleTitle.textContent = currentModule.title;
  standaloneLink.href = currentModule.file;

  if (moduleFrame.getAttribute("src") !== currentModule.file) {
    frameLoading.hidden = false;
    moduleFrame.classList.remove("is-loaded");
    moduleFrame.src = currentModule.file;
  } else if (currentModule.projectLinked) {
    window.projectWizard.enhanceModule(route, moduleFrame);
  }
}

moduleFrame.addEventListener("load", () => {
  const source = moduleFrame.getAttribute("src");
  if (!source) return;
  frameLoading.hidden = true;
  moduleFrame.classList.add("is-loaded");
  const route = Object.keys(modules).find((key) => modules[key].file === source);
  if (route && modules[route].projectLinked) window.projectWizard.enhanceModule(route, moduleFrame);
});

document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-module], [data-route]");
  if (!trigger) return;
  const route = trigger.dataset.module || trigger.dataset.route;
  const nextHash = routeHash(route);
  if (window.location.hash === nextHash) renderRoute();
  else window.location.hash = nextHash;
});

window.addEventListener("hashchange", renderRoute);

document.querySelector("#export-pdf-button").addEventListener("click", () => {
  const route = parseRoute();
  if (modules[route] && moduleFrame.getAttribute("src")) {
    try {
      moduleFrame.contentWindow.focus();
      moduleFrame.contentWindow.print();
      return;
    } catch (error) {
      // 跨窗口打印不可用时退回打印当前页面。
    }
  }
  window.print();
});

renderRoute();
