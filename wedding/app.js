(function buildWorkbench() {
  "use strict";
  const $ = (s) => document.querySelector(s),
    root = $("#page"),
    dialog = $("#detail");
  const escape = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const byId = (id) => hotels.find((h) => h.id === id),
    money = (n) => "¥" + n.toLocaleString("zh-CN");
  const storeKey = "sanya-wedding.fieldnotes.v1",
    statuses = ["待询价", "已询价", "已约看场", "已看场", "入围", "暂缓"];
  const selected = new Set(hotels.map((h) => h.id));
  let bay = "全部",
    month = "dec",
    people = 40,
    tier = 1,
    westinPlan = "melody",
    editing = null,
    currentHotel = "mgm",
    noteFilter = "all",
    flashTimer;
  const getRoute = () =>
    ["guide", "compare", "notes", "timeline"].includes(location.hash.slice(1))
      ? location.hash.slice(1)
      : "guide";
  function notice(msg) {
    const el = $("#notice");
    el.textContent = msg;
    el.className = "notice-visible";
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      el.textContent = "";
      el.className = "";
    }, 4500);
  }
  function getNotes() {
    const raw = localStorage.getItem(storeKey);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) throw new Error("记录格式异常");
    return list;
  }
  function readableNotes() {
    try {
      return getNotes();
    } catch {
      notice("无法读取浏览器记录。请检查浏览器存储权限。");
      return [];
    }
  }
  function saveList(list) {
    localStorage.setItem(storeKey, JSON.stringify(list));
  }
  const section = (title, text, action = "") =>
    `<div class="sectionhead"><div><h2>${title}</h2><p>${text}</p></div>${action}</div>`;
  const choose = (h) =>
    `<label class="check"><input type="checkbox" data-choose="${h.id}" ${selected.has(h.id) ? "checked" : ""}>${escape(h.name)}</label>`;
  const headActions = () =>
    `<button class="primary" data-jump="compare">并排对比 <span id="sel-count">${selected.size}</span> →</button>`;
  const estimate = (h, level = tier) =>
    venueEstimate(h, month, people, level, westinPlan);
  const monthName = () => (month === "dec" ? "12 月" : "11 月");
  const balance = (value) =>
    value < 0
      ? "缺 " + money(Math.round(-value / 100) * 100)
      : "余 " + money(Math.round(value / 100) * 100);
  const basis = (h) =>
    h.id === "stregis" && people > 30
      ? "超员须整体重报"
      : h[month]
        ? "有当月套餐条款"
        : "跨期样价外推";
  const formatEstimate = (n) => "约 " + money(Math.round(n / 100) * 100);
  function breakdown(h) {
    const v = estimate(h);
    return `<section class="estimate-detail"><h3>${people} 人两晚 · ${monthName()}房餐预算</h3>
    <p>${scenarioNames[tier]}情形合计 <strong>${formatEstimate(v.total)}</strong>。每晚需 ${v.neededUnits} 间，另加 ${v.extraUnits} 间，连住两晚。</p>
    <p class="fine">节省约 ${money(Math.round(estimate(h, 0).total / 100) * 100)}，偏高约 ${money(Math.round(estimate(h, 2).total / 100) * 100)}。两端按不同假设测算，实际报价可能超出。</p>
    ${v.conditional ? `<p class="cost-warning">瑞吉原包只适用 30 人以内。以下假设可保留初见草坪和原套餐价格结构，${people} 人档期、场地和整体价格均须重报。</p>` : ""}
    <dl class="cost-lines">${v.notes.map((n) => `<div><dt><span class="basis">${n.basis}</span>${n.label}</dt><dd><b>${money(n.amount)}</b><small>${n.detail}</small></dd></div>`).join("")}</dl></section>`;
  }
  function catalog() {
    const subset = hotels.filter((h) => bay === "全部" || h.bay === bay);
    root.innerHTML =
      section(
        "酒店与草坪",
        `${people} 位含新人，全部住两晚。卡片主价为 ${monthName()}房餐${scenarioNames[tier]}估算，点开可查每一笔。`,
        headActions(),
      ) +
      `<div class="toolbar" aria-label="筛选湾区">${["全部", "亚龙湾", "海棠湾"].map((b) => `<button class="chip" aria-pressed="${b === bay}" data-bay="${b}">${b} · ${hotels.filter((h) => b === "全部" || h.bay === b).length}</button>`).join("")}</div>
 <div class="catalog">${subset.map((h) => `<article class="card"><div class="meta"><span>${h.bay}</span><span class="status ${h.nov ? "target" : ""}">${h.status}</span></div><h3>${h.name}</h3><p class="plan">${h.plan}</p><div class="amount price"><small>约 ¥</small>${(Math.round(estimate(h).total / 100) * 100).toLocaleString("zh-CN")}</div><p class="caption">含新增 ${estimate(h).extraUnits} 间 × 2 晚及补餐<br>30 人原套餐 ¥${h.price} · ${h.priceLabel}</p><div class="cardend"><button class="link" data-detail="${h.id}">套餐与菜单 ↗</button><label class="check"><input type="checkbox" aria-label="对比${h.name}" data-choose="${h.id}" ${selected.has(h.id) ? "checked" : ""}>对比</label></div></article>`).join("")}</div>
 <p class="fine">进入「并排对比」可查看 18 万、19 万和 20 万三档总预算的布置与摄影额度。</p>`;
  }
  const infoRows = [
    ["档期与限制", "dates"],
    ["仪式草坪", "lawn"],
    ["两晚住宿", "rooms"],
    ["两餐安排", "meals"],
    ["晚宴菜品", "menu"],
    ["酒水", "drink"],
    ["人数与加价", "extraInfo"],
    ["套餐礼遇", "perks"],
    ["看场要点", "inspect"],
    ["资料版本", "source"],
  ];
  function showDetail(id) {
    const h = byId(id);
    if (!h) return;
    $("#detail-body").innerHTML =
      `<button class="closer" data-close aria-label="关闭详情">关闭 ×</button><div class="meta">${h.bay} · ${h.status}</div><h2 class="detail-title" id="detail-title">${h.full}</h2><p>${h.plan} · 30 人原套餐</p><div class="price"><small>¥</small>${h.price}</div><p class="fine">${h.priceLabel}</p>${budgetLedger(h)}${breakdown(h)}<h3>套餐与菜单</h3><dl class="details-grid">${infoRows.map(([label, key]) => `<div><dt>${label}</dt><dd>${h[key]}</dd></div>`).join("")}</dl><div class="detail-actions"><a href="${h.url}" target="_blank" rel="noreferrer">酒店官方场地页 ↗</a><button class="primary" data-new="${id}">记录这家酒店</button></div>`;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function latestRecord(notes, id) {
    return notes
      .filter((x) => x.hotel === id && x.quote !== "")
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.updated.localeCompare(a.updated),
      )[0];
  }
  const budgetKey = "sanya-wedding.budget.v1";
  function getBudget() {
    try {
      const n = Number(localStorage.getItem(budgetKey));
      return Number.isFinite(n) && n > 0 ? n : null;
    } catch {
      return null;
    }
  }
  const reserveKey = "sanya-wedding.other-reserve.v1";
  const photoKey = "sanya-wedding.photo-allowance.v1";
  const standardCaps = [180000, 190000, 200000];
  function allowance(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      const value = Number(raw);
      return raw !== null && Number.isFinite(value) && value >= 0
        ? value
        : fallback;
    } catch {
      return fallback;
    }
  }
  const reserve = () => allowance(reserveKey, 30000);
  const photography = () => allowance(photoKey, 15000);
  function budgetCaps() {
    const custom = getBudget();
    return custom && !standardCaps.includes(custom)
      ? [...standardCaps, custom]
      : standardCaps;
  }
  const capLabel = (cap) =>
    cap % 10000 === 0 ? cap / 10000 + " 万" : money(cap);
  function allocation(cap, hotelCost, other, photo) {
    const afterHotel = cap - hotelCost;
    const creative = afterHotel - other;
    return { afterHotel, creative, decor: creative - photo };
  }
  function budgetLedger(h) {
    const caps = budgetCaps(),
      total = estimate(h).total,
      other = reserve(),
      photo = photography();
    const row = (label, amountFor, summary = false) =>
      `<tr><th scope="row">${label}</th>${caps.map((cap) => `<td${summary ? ' class="ledger-total"' : ""}>${amountFor(cap)}</td>`).join("")}</tr>`;
    const at = (cap) => allocation(cap, total, other, photo);
    const signed = (n) => (n < 0 ? "缺 " + money(-n) : money(n));
    return `<section class="budget-ledger"><h3>整场预算怎么分</h3>
      <p class="fine">${people} 位 · 两晚 · ${monthName()}${scenarioNames[tier]}估算，金额单位为元。缺口表示按当前预留还差的金额。</p>
      <div class="scroll" tabindex="0" aria-label="整场预算逐项明细"><table class="cost-summary"><thead><tr><th>项目</th>${caps.map((cap) => `<th>${capLabel(cap)}总预算</th>`).join("")}</tr></thead><tbody>
      ${row("酒店房餐及费用预留", () => money(total))}
      ${row("扣酒店后结余", (cap) => signed(at(cap).afterHotel))}
      ${row("其他开支与应急", () => money(other))}
      ${row("布置＋影像可用", (cap) => signed(at(cap).creative), true)}
      ${row("摄影＋摄像规划额", () => money(photo))}
      ${row("策划与现场布置可用", (cap) => signed(at(cap).decor), true)}
      </tbody></table></div></section>`;
  }
  function totalsTable(cols) {
    const caps = budgetCaps(),
      other = reserve(),
      photo = photography();
    const rows = cols
      .map((h) => {
        const v = estimate(h);
        const cells = caps
          .map((cap) => {
            const a = allocation(cap, v.total, other, photo);
            return `<td><strong class="${a.decor < 0 ? "shortfall" : ""}">${balance(a.decor)}</strong><small>布置与影像合计${balance(a.creative)}</small></td>`;
          })
          .join("");
        return `<tr><th scope="row"><button class="link" data-detail="${h.id}">${h.name} ↗</button><small>${basis(h)}</small></th><td><b>${formatEstimate(v.total)}</b><small>另加 ${v.extraUnits} 间 × 2 晚</small></td>${cells}</tr>`;
      })
      .join("");
    return `<p class="cost-formula">总预算 − 酒店房餐 − 其他开支 ${money(other)} − 摄影摄像 ${money(photo)} ＝ <strong>策划与现场布置可用金额</strong></p>
    <div class="scroll" tabindex="0" role="region" aria-label="酒店预算总览"><table class="cost-summary"><thead><tr><th>酒店</th><th>酒店房餐估算</th>${caps.map((cap) => `<th>${capLabel(cap)}总预算</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function assumptions() {
    return `<details class="panel estimate-assumptions"><summary>分房、用餐和估值依据</summary>
    <p>婚房留给新人，其余两人一间，单数向上取整。多卧婚房其余卧室留空，瑞吉另外两套一居别墅安排宾客。按成人计费。若有人单住，每多一间要加两晚房费。</p>
    <p>按抵达日晚餐、婚礼日午餐与婚宴三顿正餐，加两次早餐。行程假设抵达前午餐、离店后午餐自行安排。增订客房单价含税及双早。套餐原房早餐未写清时，常规每份预留 120 元；瑞吉 6 人一次早午餐抵早餐。</p>
    <p>节省／常规／偏高三档中，抵达便餐每位 120／180／250 元，午餐每位 180／250／350 元；跨期借用的样价加 0%／5%／15%。周末、税费差额等酒店预留每场 0／3,000／8,000 元。默认取适用的非节假日，折扣失效、雨备场租或瑞吉整体换包可能另增费用。</p>
    <p>加房以以往散客促销为参照，婚礼团房价为规划假设。2026 年 11 月房券汇总列美高梅两晚 2,299 元、希尔顿三晚 3,299 元、瑞吉两晚 3,998 元、威斯汀两晚 2,599 元、丽思两晚 2,988 元。香格里拉官网另有 2026 年限期连住优惠。团房、房型、早饭和使用日期需要另核。<a href="https://www.xinfinite.net/t/topic/23430" target="_blank" rel="noreferrer">散客房券参照 ↗</a> · <a href="https://www.shangri-la.com/cn/sanya/shangrilasanya/offer-detail/rooms-suites/book-2-premium-nights-save-up-to-20%25/" target="_blank" rel="noreferrer">香格里拉连住条款 ↗</a></p>
    <p>美高梅 588 元／位与丽思 1,288 元／位取自套餐条款。其余晚宴单价取规划值，威斯汀常规档参考附件标题 698 元。酒店详情逐项列出所选单价。切换三档可查看涨价对结余的影响，实际价格以书面报价为准。</p></details>`;
  }
  function comparison() {
    const cols = hotels.filter((h) => selected.has(h.id)),
      notes = readableNotes();
    const rows = [
      [
        "套餐底价",
        (h) => {
          const line = estimate(h).notes[0];
          return money(line.amount) + " · " + line.basis + "\n" + line.detail;
        },
      ],
      [
        "房餐拆分",
        (h) =>
          estimate(h)
            .notes.slice(1)
            .map((n) => n.label + "　" + money(n.amount) + " · " + n.basis)
            .join("\n"),
      ],
      ["日期限制", (h) => h.dates],
      ["草坪与私密性", (h) => h.lawn],
      ["房型与晚数", (h) => h.rooms],
      ["餐次", (h) => h.meals],
      ["主菜与档口", (h) => h.menu],
      ["酒水", (h) => h.drink],
      ["加价与缺项", (h) => h.extraInfo],
      ["出片与看场", (h) => h.inspect],
      [
        "我的最新报价",
        (h) => {
          const n = latestRecord(notes, h.id);
          return n
            ? `${money(Number(n.quote))} · ${n.guests || "人数待填"}${n.guests ? " 人" : ""}\n${n.target || "婚期待填"} · ${n.date} 记录`
            : "尚未录入";
        },
      ],
    ];
    root.innerHTML =
      section(
        "并排对比",
        "按相同人数、房晚和餐次核算。点酒店名可核对每个单价和估算依据。",
      ) +
      `<div class="panel"><div class="choices">${hotels.map(choose).join("")}</div><div class="controls"><label class="field">婚礼月份<select id="month"><option value="nov" ${month === "nov" ? "selected" : ""}>2027 年 11 月</option><option value="dec" ${month === "dec" ? "selected" : ""}>2027 年 12 月</option></select></label><label class="field">计费人数（含新人）<select id="people">${[30, 35, 40, 42].map((n) => `<option value="${n}" ${people === n ? "selected" : ""}>${n} 位</option>`).join("")}</select></label><label class="field">估算情形<select id="tier">${scenarioNames.map((s, i) => `<option value="${i}" ${i === tier ? "selected" : ""}>${s}</option>`).join("")}</select></label><label class="field">威斯汀套餐<select id="westin-plan"><option value="melody" ${westinPlan === "melody" ? "selected" : ""}>旋律 · 汀海草坪</option><option value="music" ${westinPlan === "music" ? "selected" : ""}>乐章 · 微风草坪</option></select></label><label class="field">其他婚礼开支预留（元）<input id="reserve" type="number" min="0" max="99999999" value="${reserve()}"></label><label class="field">摄影＋摄像规划额（元）<input id="photo" type="number" min="0" max="99999999" value="${photography()}"></label><label class="field">自定义总预算（元，仅本机）<input id="budget" type="number" min="1" max="99999999" placeholder="可留空" value="${getBudget() || ""}"></label></div></div>` +
      (cols.length
        ? `<h3>18–20 万能留多少做布置</h3><p class="fine">粗体为预留影像后的布置额度，小字为布置与影像合计。缺口表示布置花费为零仍需补足的金额。表内约取整至百元，点酒店名可看逐项账单。默认其他开支 3 万元，含妆造主持服饰 1 万、交通杂项 5 千、应急 1.5 万。摄影摄像暂留 1.5 万为规划假设，可按实际报价修改。宾客机票自行承担。</p><div id="totals">${totalsTable(cols)}</div>`
        : "") +
      assumptions() +
      (cols.length
        ? `<div class="scroll" tabindex="0" role="region" aria-label="酒店对比表"><table class="matrix"><thead><tr><th scope="col">对比项目</th>${cols.map((h) => `<th scope="col">${h.name}</th>`).join("")}</tr></thead><tbody>${rows.map(([label, fn], i) => `<tr><th scope="row">${label}</th>${cols.map((h) => `<td class="${i === 1 ? "subtotal" : ""}">${escape(fn(h))}</td>`).join("")}</tr>`).join("")}<tr><th scope="row">看场记录</th>${cols.map((h) => `<td><button data-new="${h.id}">记录${h.name}</button></td>`).join("")}</tr></tbody></table></div>`
        : `<p class="empty">勾选上方的酒店，即可在这里对照。</p>`);
  }
  const localDate = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const hotelOptions = (id) =>
    hotels
      .map(
        (h) =>
          `<option value="${h.id}" ${id === h.id ? "selected" : ""}>${h.name}</option>`,
      )
      .join("");
  const labels = {
    lawn: "草坪与私密性",
    dining: "试餐与酒水",
    photo: "光线与机位",
    follow: "雨备、加房与待跟进",
  };
  function notesPage() {
    const list = readableNotes(),
      entry = list.find((n) => n.id === editing) || {};
    const visible = list
      .filter((n) => noteFilter === "all" || n.hotel === noteFilter)
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.updated.localeCompare(a.updated),
      );
    root.innerHTML =
      section(
        "看场记录",
        "记录保存在当前浏览器。换设备或清理浏览器前，可导出备份。",
      ) +
      `<form id="entry" class="panel"><h3>${editing ? "编辑记录" : "添加一条记录"}</h3><div class="formgrid">
 <label class="field">酒店<select name="hotel">${hotelOptions(entry.hotel || currentHotel)}</select></label>
 <label class="field">记录日期<input name="date" type="date" required value="${escape(entry.date || localDate())}"></label>
 <label class="field">进度<select name="status">${statuses.map((v) => `<option ${v === entry.status ? "selected" : ""}>${v}</option>`).join("")}</select></label>
 <label class="field">报价对应的婚期<input type="date" name="target" value="${escape(entry.target)}"></label>
 <label class="field">计费人数（含新人）<input type="number" name="guests" min="1" max="9999" value="${escape(editing ? entry.guests : people)}"></label>
 <label class="field">酒店书面总报价（元）<input type="number" name="quote" min="0" max="99999999" step="0.01" placeholder="待报价可留空" value="${escape(entry.quote)}"></label>
 <label class="field wide">报价范围、房型与晚数<input name="scope" maxlength="1200" placeholder="例如全员两晚，婚房独住，含早及两天聚餐" value="${escape(entry.scope)}"></label>
 ${Object.entries(labels)
   .map(
     ([k, l]) =>
       `<label class="field"><span>${l}</span><textarea maxlength="4000" name="${k}">${escape(entry[k])}</textarea></label>`,
   )
   .join("")}
 </div><div class="btns"><button class="primary" type="submit">保存记录</button>${editing ? '<button type="button" data-cancel>取消编辑</button>' : ""}</div></form>
 <div class="panel"><div class="records-head"><h3>已存记录 <span class="count">${visible.length} 条</span></h3><label class="field">筛选酒店<select id="notefilter"><option value="all">全部酒店</option>${hotelOptions(noteFilter)}</select></label></div>
 ${
   visible
     .map(
       (n) =>
         `<article class="noteitem"><div class="row"><h4>${byId(n.hotel).name} · ${escape(n.status)}</h4><small>${escape(n.date)}</small></div>${n.quote !== "" ? `<p><b>${money(Number(n.quote))}</b> ${n.guests ? `／ ${escape(n.guests)} 位` : ""}</p>` : ""}${n.target ? `<p>目标婚期　${escape(n.target)}</p>` : ""}${n.guests && n.quote === "" ? `<p>计费人数　${escape(n.guests)} 位</p>` : ""}${[
           ["scope", "报价范围"],
           ...Object.entries(labels),
         ]
           .filter(([k]) => n[k])
           .map(([k, l]) => `<p><small>${l}</small>　${escape(n[k])}</p>`)
           .join(
             "",
           )}<div class="btns"><button data-edit="${n.id}">编辑</button><button data-remove="${n.id}">删除</button></div></article>`,
     )
     .join("") ||
   '<p class="empty">还没有这组记录。看场时可以先记一道菜、一个机位，或一笔补差。</p>'
 }
 <hr><div class="btns"><button data-export>导出全部记录</button><label class="field">导入备份（合并记录）<input id="restore" type="file" accept=".json,application/json"></label></div></div>`;
  }
  const stages = [
    [
      "2026 年 12 月",
      "出发前先收同口径报价",
      "选两个 11 月或 12 月日期，按含新人共 40 人、全员两晚索取分项报价，列明加房、全部餐次、草坪和周末补差。预约销售、草坪、雨备厅与试餐。",
    ],
    [
      "元旦看场 · 亚龙湾",
      "美高梅、希尔顿与瑞吉",
      "将美高梅和希尔顿安排在同片区，给最在意的草坪预留拟仪式时段。瑞吉先确认初见草坪扩容和两晚房量，丽思按日期与预算机动安排。",
    ],
    [
      "元旦看场 · 海棠湾",
      "香格里拉与威斯汀",
      "比较观海椰林和全海景草坪，有时间再看威斯汀两块草坪。带同一份检查单，站在新人位和最后一排各拍一张，记录风声、住客动线、菜品和雨备步行时间。",
    ],
    [
      "2027 年 1–2 月",
      "选主场地和备选",
      "取得具名草坪、独占时段、雨备、房量释放、税费、改期条件和付款节点。结合酒店总价决定留给婚策及摄影的额度。",
    ],
    [
      "3–5 月",
      "锁定核心团队，通知宾客",
      "确定策划、摄影摄像、化妆和主持，发预留日期，建立房间分配初稿。",
    ],
    [
      "6–8 月",
      "定菜单、现场设计与接送",
      "确认仪式和餐桌摆位、音响灯光、花艺与进撤场。结合试餐或试妆决定复访日期。",
    ],
    [
      "婚前 12–4 周",
      "落实到场人数与房晚",
      "收回复、过敏与忌口，确认座次、接送和房间截止日，核对变更后的总报价。",
    ],
    [
      "婚前 2 周至婚礼日",
      "确认执行单，现场彩排",
      "签认保底餐数、房晚和流程，明确雨备决策时间及负责人，到场检查收音与夜间照明。",
    ],
    ["婚后 1–4 周", "对账与交付", "核对尾款、押金和物品，跟进照片及视频交付。"],
  ];
  function timeline() {
    root.innerHTML =
      section(
        "筹备日历",
        "按 2027 年底婚礼倒推。元旦为看场计划，预约和档期另行确认。",
      ) +
      stages
        .map(
          ([t, h, b]) =>
            `<article class="milestone"><div class="date">${t}</div><div><h3>${h}</h3><p>${b}</p></div></article>`,
        )
        .join("");
  }
  function render() {
    const page = getRoute();
    for (const a of document.querySelectorAll("#nav a")) {
      if (a.hash === "#" + page) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    ({ guide: catalog, compare: comparison, notes: notesPage, timeline })[
      page
    ]();
  }
  function go(s) {
    if (location.hash === "#" + s) render();
    else location.hash = s;
  }
  function newNote(id) {
    if (dialog.open) dialog.close();
    editing = null;
    currentHotel = id;
    go("notes");
  }
  function validEntry(n) {
    const date = /^\d{4}-\d{2}-\d{2}$/;
    return (
      n &&
      typeof n === "object" &&
      typeof n.id === "string" &&
      /^[a-zA-Z0-9-]{1,80}$/.test(n.id) &&
      byId(n.hotel) &&
      statuses.includes(n.status) &&
      date.test(n.date) &&
      typeof n.updated === "string" &&
      Number.isFinite(Date.parse(n.updated)) &&
      ["scope", ...Object.keys(labels), "target", "quote", "guests"].every(
        (k) => typeof n[k] === "string" && n[k].length <= 4000,
      ) &&
      (!n.target || date.test(n.target)) &&
      (!n.quote ||
        (/^\d+(\.\d{1,2})?$/.test(n.quote) && Number(n.quote) <= 99999999)) &&
      (!n.guests ||
        (/^\d+$/.test(n.guests) &&
          Number(n.guests) >= 1 &&
          Number(n.guests) <= 9999))
    );
  }
  function backup() {
    try {
      const blob = new Blob(
          [
            JSON.stringify(
              { format: "sanya-venue-notes", version: 1, records: getNotes() },
              null,
              2,
            ),
          ],
          { type: "application/json" },
        ),
        url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "三亚婚礼看场记录-" + localDate() + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
    } catch {
      notice("未能导出，请检查浏览器存储。");
    }
  }
  async function restore(file) {
    if (!file) return;
    try {
      if (file.size > 15000000) throw Error();
      const data = JSON.parse(await file.text());
      if (
        data.format !== "sanya-venue-notes" ||
        data.version !== 1 ||
        !Array.isArray(data.records) ||
        !data.records.every(validEntry)
      )
        throw Error();
      const records = new Map(getNotes().map((n) => [n.id, n]));
      let changed = 0;
      for (const n of data.records) {
        const prior = records.get(n.id);
        if (!prior || Date.parse(prior.updated) < Date.parse(n.updated)) {
          records.set(n.id, n);
          changed++;
        }
      }
      saveList([...records.values()]);
      notesPage();
      notice("已合并 " + changed + " 条新增或更新的记录。");
    } catch {
      notice("导入失败。请检查备份格式和可用存储空间。");
    }
  }
  document.addEventListener("click", (event) => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-detail")) showDetail(b.dataset.detail);
    else if (b.hasAttribute("data-close")) dialog.close();
    else if (b.dataset.bay) {
      bay = b.dataset.bay;
      catalog();
    } else if (b.dataset.jump) go(b.dataset.jump);
    else if (b.dataset.new) newNote(b.dataset.new);
    else if (b.dataset.edit) {
      editing = b.dataset.edit;
      notesPage();
      $("#entry").scrollIntoView({ block: "start" });
    } else if (b.hasAttribute("data-cancel")) {
      editing = null;
      notesPage();
    } else if (b.dataset.remove && confirm("删除这条看场记录？")) {
      try {
        saveList(getNotes().filter((n) => n.id !== b.dataset.remove));
        if (editing === b.dataset.remove) editing = null;
        notesPage();
        notice("记录已删除。");
      } catch {
        notice("删除失败，请检查浏览器存储。");
      }
    } else if (b.hasAttribute("data-export")) backup();
  });
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.choose) {
      if (el.checked) selected.add(el.dataset.choose);
      else selected.delete(el.dataset.choose);
      if (getRoute() === "compare") comparison();
      else $("#sel-count").textContent = selected.size;
    } else if (["reserve", "photo", "budget"].includes(el.id)) {
      if (!el.checkValidity()) {
        el.reportValidity();
        return;
      }
      try {
        const key = { reserve: reserveKey, photo: photoKey, budget: budgetKey }[
          el.id
        ];
        if (el.value !== "") localStorage.setItem(key, el.value);
        else localStorage.removeItem(key);
        if (el.id === "reserve") el.value = reserve();
        if (el.id === "photo") el.value = photography();
        if ($("#totals"))
          $("#totals").innerHTML = totalsTable(
            hotels.filter((h) => selected.has(h.id)),
          );
      } catch {
        notice("未能保存预算，请检查浏览器存储。");
      }
    } else if (el.id === "tier") {
      tier = Number(el.value);
      comparison();
    } else if (el.id === "westin-plan") {
      westinPlan = el.value;
      comparison();
    } else if (el.id === "month") {
      month = el.value;
      comparison();
    } else if (el.id === "people") {
      people = Number(el.value);
      comparison();
    } else if (el.id === "notefilter") {
      noteFilter = el.value;
      notesPage();
    } else if (el.id === "restore") restore(el.files[0]);
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "entry") return;
    e.preventDefault();
    const rec = Object.fromEntries(new FormData(e.target));
    rec.id = editing || crypto.randomUUID();
    rec.updated = new Date().toISOString();
    if (!validEntry(rec)) {
      notice("请检查日期、人数和金额。");
      return;
    }
    try {
      const list = getNotes(),
        i = list.findIndex((n) => n.id === rec.id);
      if (i < 0) list.push(rec);
      else list[i] = rec;
      saveList(list);
      editing = null;
      currentHotel = rec.hotel;
      noteFilter = "all";
      notesPage();
      notice("已保存到当前浏览器。");
    } catch {
      notice("保存失败，请检查浏览器存储权限与剩余空间。");
    }
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    }
  });
  window.addEventListener("hashchange", render);
  window.addEventListener("storage", (e) => {
    if (
      [storeKey, reserveKey, photoKey, budgetKey].includes(e.key) &&
      getRoute() === "compare"
    )
      comparison();
  });
  render();
})();
