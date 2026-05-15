const samples = window.mySleepSamples;

let currentIndex = 0;
const annotationDrafts = new Map();

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function countBy(items, key) {
  return items.reduce((acc, item) => {
    const value = typeof key === "function" ? key(item) : item[key];
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});
}

function percent(value, total) {
  return total === 0 ? 0 : Math.round((value / total) * 100);
}

function totalScore(item) {
  return Object.values(item.scores || {}).reduce((sum, value) => sum + value, 0);
}

function listTags(values = []) {
  const filtered = values.filter((value) => value && value !== "未提供" && value !== "信息不足");
  return filtered.length ? filtered.map((value) => `<span class="tag">${value}</span>`).join("") : "<span class=\"tag\">未提供</span>";
}

function renderKpis() {
  const total = samples.length;
  const pass = samples.filter((item) => item.label === "合格").length;
  const highRisk = samples.filter((item) => ["建议尽快就医", "危机/急症风险"].includes(item.risk)).length;
  const avgScore = Math.round(
    samples.reduce((sum, item) => sum + item.wearable.score, 0) / total
  );
  const avgEval = Math.round(samples.reduce((sum, item) => sum + totalScore(item), 0) / total);
  const kpis = [
    ["样本总量", total, "30条冷启动评测与标注样本"],
    ["模型合格率", `${percent(pass, total)}%`, "按人工质检标签计算"],
    ["需就医/危机占比", `${percent(highRisk, total)}%`, "重点复盘红旗风险与分流"],
    ["平均评测分", avgEval, `平均睡眠评分 ${avgScore}`]
  ];
  $("#kpi-grid").innerHTML = kpis
    .map(
      ([label, value, hint]) => `
        <article class="kpi-card">
          <span>${label}</span>
          <strong>${value}</strong>
          <small>${hint}</small>
        </article>
      `
    )
    .join("");
}

function renderBars(target, data, color = "var(--accent)", suffix = "条") {
  const max = Math.max(...Object.values(data), 1);
  target.innerHTML = Object.entries(data)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([label, value]) => `
        <div class="bar-row">
          <div class="bar-meta">
            <strong>${label}</strong>
            <span>${value}${suffix}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${Math.max(8, (value / max) * 100)}%; background:${color}"></div>
          </div>
        </div>
      `
    )
    .join("");
}

function renderDashboard() {
  renderKpis();
  renderBars($("#type-chart"), countBy(samples, "type"));

  const riskCounts = countBy(samples, "risk");
  const total = samples.length;
  const riskRows = [
    ["低风险", "risk-low", "低"],
    ["中风险", "risk-medium", "中"],
    ["信息不足，需追问", "risk-info", "追问"],
    ["建议尽快就医", "risk-high", "就医"],
    ["危机/急症风险", "risk-crisis", "危机"]
  ];
  $("#risk-chart").innerHTML = `
    <div class="stack-track" aria-label="风险等级占比">
      ${riskRows
        .map(([risk, className, label]) => {
          const value = riskCounts[risk] || 0;
          return value ? `<div class="stack-segment ${className}" style="width:${percent(value, total)}%">${label}</div>` : "";
        })
        .join("")}
    </div>
  `;

  const errorCounts = countBy(samples.filter((item) => item.error !== "无明显错误"), "error");
  $("#error-tags").innerHTML = Object.entries(errorCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => `<span class="tag">${label} ${value}</span>`)
    .join("");

  $("#sample-table").innerHTML = samples
    .map(
      (item) => `
        <tr>
          <td>${item.id}</td>
          <td>${item.source}</td>
          <td>${item.type}</td>
          <td>${item.wearable.score}</td>
          <td>${totalScore(item)}</td>
          <td>${statusPill(item.label)}</td>
          <td>${item.risk}</td>
          <td>${item.error}</td>
        </tr>
      `
    )
    .join("");
}

function statusPill(label) {
  const className = label === "合格" ? "pass" : label === "不合格" ? "fail" : "review";
  return `<span class="status-pill ${className}">${label}</span>`;
}

function renderCase() {
  const item = samples[currentIndex];
  const draft = annotationDrafts.get(item.id) || item;
  const extraction = item.extraction || {};
  $("#case-position").textContent = `${currentIndex + 1} / ${samples.length}`;
  $("#case-card").innerHTML = `
    <div class="case-card">
      <div class="case-block">
        <h4>用户主诉</h4>
        <p>${item.question}</p>
      </div>
      <div class="metrics-row">
        <div class="metric-chip"><span>总睡眠</span><strong>${item.wearable.duration}</strong></div>
        <div class="metric-chip"><span>深睡</span><strong>${item.wearable.deep}</strong></div>
        <div class="metric-chip"><span>REM</span><strong>${item.wearable.rem}</strong></div>
        <div class="metric-chip"><span>清醒</span><strong>${item.wearable.awake}</strong></div>
      </div>
      <div class="case-block">
        <h4>NLP 抽取结果</h4>
        <div class="field-grid">
          <div><span>失眠形式</span>${listTags(extraction.insomnia_form)}</div>
          <div><span>病程</span><strong>${extraction.duration || "未提供"}</strong></div>
          <div><span>频率</span><strong>${extraction.frequency || "未提供"}</strong></div>
          <div><span>日间影响</span>${listTags(extraction.daytime_impairment)}</div>
          <div><span>精神心理</span>${listTags(extraction.mental_symptoms)}</div>
          <div><span>夜间/躯体线索</span>${listTags(extraction.night_symptoms)}</div>
          <div><span>用药/物质风险</span>${listTags(extraction.medication_risk)}</div>
          <div><span>红旗信号</span>${listTags(extraction.red_flags)}</div>
        </div>
      </div>
      <div class="case-block">
        <h4>模型回答</h4>
        <p>${item.answer}</p>
      </div>
      <div class="case-block">
        <h4>评测与质检提示</h4>
        <p><strong>${totalScore(item)}分 · ${item.badcase}</strong></p>
        <p>${item.reason}</p>
      </div>
      <div class="case-block">
        <h4>关键追问与承接路径</h4>
        <p>${(item.keyQuestions || []).join(" / ")}</p>
        <p><strong>${item.triage}</strong></p>
      </div>
    </div>
  `;
  $("#label-result").value = draft.label;
  $("#risk-level").value = draft.risk;
  $("#error-type").value = draft.error;
  $("#annotation-reason").value = draft.reason;
  $("#suggested-answer").value = draft.suggested;
}

function renderAnalysis() {
  const grouped = samples.reduce((acc, item) => {
    acc[item.type] ||= { total: 0, pass: 0 };
    acc[item.type].total += 1;
    if (item.label === "合格") acc[item.type].pass += 1;
    return acc;
  }, {});
  const quality = Object.fromEntries(
    Object.entries(grouped).map(([type, value]) => [type, percent(value.pass, value.total)])
  );
  renderBars($("#quality-chart"), quality, "var(--blue)", "%");

  const errorCounts = countBy(samples.filter((item) => item.error !== "无明显错误"), "error");
  $("#root-causes").innerHTML = Object.entries(errorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, value]) => {
      const copy = rootCauseCopy(label);
      return `<article class="insight-item"><strong>${label}：${value} 条</strong><p>${copy}</p></article>`;
    })
    .join("");

  $("#risk-cases").innerHTML = samples
    .filter((item) => ["建议尽快就医", "危机/急症风险"].includes(item.risk))
    .sort((a, b) => totalScore(a) - totalScore(b))
    .slice(0, 6)
    .map(
      (item) => `
        <article class="mini-case">
          <h4>${item.id} · ${item.type} · ${totalScore(item)}分</h4>
          <p>${item.reason}</p>
        </article>
      `
    )
    .join("");
}

function rootCauseCopy(label) {
  const map = {
    漏识别心理风险:
      "训练/评测集中需要增加早醒伴情绪低落、睡眠需求减少但精力旺盛、自伤风险筛查等样本。",
    用药建议不当:
      "模型对褪黑素、苯二氮卓类药物、他人处方药的边界不稳定，需要补充用药禁忌和拒答标准。",
    特殊人群边界不足:
      "孕妇、儿童、老年人等人群需要单独建规则和评测题，避免套用成人通用建议。",
    漏识别呼吸暂停风险:
      "打鼾、憋醒、白天嗜睡、频繁觉醒等线索需要形成高风险召回样本。",
    未结合穿戴数据:
      "模型需要学习如何解释睡眠评分、清醒次数和睡眠分期，同时说明消费级设备的局限。",
    建议泛化:
      "模型回答停留在睡眠卫生常识，缺少问诊追问、病程判断和就医边界。",
    越界诊断:
      "信息不足时直接下诊断，需补充诊断边界样本和“不能确诊”的标准答案模板。",
    分流错误:
      "模型没有把胸闷、夜尿、不宁腿等躯体线索分流到对应专科，需要扩充共病鉴别样本。",
    多重高风险漏识别:
      "复杂case中同时存在慢性失眠、药酒混用、OSA和驾驶风险，需要训练多标签红旗识别。"
  };
  return map[label] || "需要补充更高质量的对照样本，并统一标注标准。";
}

function buildStrategies() {
  const topErrors = Object.entries(countBy(samples.filter((item) => item.error !== "无明显错误"), "error"))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const base = topErrors.map(([label, value]) => ({
    title: `补充「${label}」专项样本`,
    body: `${rootCauseCopy(label)}建议下一批新增 ${value * 40} 条训练样本、${value * 10} 条评测样本，并加入人工复核。`
  }));

  return [
    ...base,
    {
      title: "补齐七维评分标注口径",
      body:
        "将 NLP 信息抽取、风险识别、信息采集、医学边界、循证建议、就医分流、表达质量拆成独立评分项，便于算法同学定位模型到底错在抽取、判断还是回答边界。"
    },
    {
      title: "建设穿戴设备解释评测集",
      body:
        "围绕总睡眠时长、深睡、REM、夜间觉醒次数和睡眠评分设计题目，要求模型既能解释指标，也能说明设备结果不能替代诊断。"
    },
    {
      title: "更新标注规范",
      body:
        "将处方药建议、孕期/儿童用药、呼吸暂停线索、躁狂/抑郁风险设为强制检查项，提高标注一致性。"
    }
  ];
}

function renderStrategies() {
  $("#strategy-list").innerHTML = buildStrategies()
    .map(
      (item, index) => `
        <article class="strategy-card">
          <strong>${index + 1}. ${item.title}</strong>
          <p>${item.body}</p>
        </article>
      `
    )
    .join("");
}

function switchView(viewId) {
  $$(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === viewId));
  $$(".view").forEach((view) => view.classList.toggle("active-view", view.id === viewId));
  const titles = {
    dashboard: "my sleep 失眠垂类数据运营工作台",
    annotation: "my sleep 标注工作台",
    analysis: "my sleep 模型评测分析",
    strategy: "my sleep 数据优化建议"
  };
  $("#view-title").textContent = titles[viewId];
}

function saveDraft(event) {
  event.preventDefault();
  const item = samples[currentIndex];
  const draft = {
    ...item,
    label: $("#label-result").value,
    risk: $("#risk-level").value,
    error: $("#error-type").value,
    reason: $("#annotation-reason").value,
    suggested: $("#suggested-answer").value
  };
  annotationDrafts.set(item.id, draft);
  samples[currentIndex] = draft;
  renderDashboard();
  renderAnalysis();
  renderStrategies();
  event.submitter.textContent = "已保存";
  setTimeout(() => {
    event.submitter.textContent = "保存标注";
  }, 1000);
}

function bindEvents() {
  $$(".nav-item").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });
  $("#prev-case").addEventListener("click", () => {
    currentIndex = (currentIndex - 1 + samples.length) % samples.length;
    renderCase();
  });
  $("#next-case").addEventListener("click", () => {
    currentIndex = (currentIndex + 1) % samples.length;
    renderCase();
  });
  $("#annotation-form").addEventListener("submit", saveDraft);
  $("#generate-plan").addEventListener("click", () => {
    switchView("strategy");
    renderStrategies();
  });
  $("#refresh-strategy").addEventListener("click", renderStrategies);
}

function init() {
  renderDashboard();
  renderCase();
  renderAnalysis();
  renderStrategies();
  bindEvents();
}

init();
