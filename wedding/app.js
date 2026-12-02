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
  const selected = new Set(["mgm", "hilton", "stregis"]);
  let bay = "全部",
    month = "nov",
    people = 30,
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
  function catalog() {
    const subset = hotels.filter((h) => bay === "全部" || h.bay === bay);
    root.innerHTML =
      section(
        "酒店与草坪",
        "30 人套餐，含两晚住宿。点开酒店可看适用日期、菜单和现场核对项。",
        headActions(),
      ) +
      `<div class="toolbar" aria-label="筛选湾区">${["全部", "亚龙湾", "海棠湾"].map((b) => `<button class="chip" aria-pressed="${b === bay}" data-bay="${b}">${b} · ${hotels.filter((h) => b === "全部" || h.bay === b).length}</button>`).join("")}</div>
 <div class="catalog">${subset.map((h) => `<article class="card"><div class="meta"><span>${h.bay}</span><span class="status ${h.nov ? "target" : ""}">${h.status}</span></div><h3>${h.name}</h3><p class="plan">${h.plan}</p><div class="amount price"><small>¥</small>${h.price}</div><p class="caption">${h.priceLabel}</p><div class="cardend"><button class="link" data-detail="${h.id}">套餐与菜单 ↗</button><label class="check"><input type="checkbox" aria-label="对比${h.name}" data-choose="${h.id}" ${selected.has(h.id) ? "checked" : ""}>对比</label></div></article>`).join("")}</div>
 <p class="fine">金额来自套餐资料。具体档期、同日活动、场地独占和加房费用，以目标日期的书面报价为准。</p>`;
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
      `<button class="closer" data-close aria-label="关闭详情">关闭 ×</button><div class="meta">${h.bay} · ${h.status}</div><h2 class="detail-title" id="detail-title">${h.full}</h2><p>${h.plan}</p><div class="price"><small>¥</small>${h.price}</div><p class="fine">${h.priceLabel}</p><dl class="details-grid">${infoRows.map(([label, key]) => `<div><dt>${label}</dt><dd>${h[key]}</dd></div>`).join("")}</dl><div class="detail-actions"><a href="${h.url}" target="_blank" rel="noreferrer">酒店官方场地页 ↗</a><button class="primary" data-new="${id}">记录这家酒店</button></div>`;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function partial(h) {
    if (!h[month]) return "目标月份待报价";
    const base = h[month],
      diff = people - 30;
    if (!diff) return money(base) + " · 套餐基准";
    if (!h.extra) return "超过 30 人整体另议";
    return (
      money(base + diff * h.extra) +
      " · 套餐＋增订晚宴\n" +
      money(base) +
      "＋" +
      diff +
      " × " +
      money(h.extra)
    );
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
  function budgetBalance(h, budget) {
    if (!budget) return "填入预算后显示";
    if (!h[month] || (people > 30 && !h.extra)) return "目标方案待报价";
    const available = budget - h[month] - (people - 30) * (h.extra || 0);
    return (
      (available < 0 ? "已超 " : "余 ") +
      money(Math.abs(available)) +
      "，还需支付未报价房餐及场外执行"
    );
  }
  function comparison() {
    const cols = hotels.filter((h) => selected.has(h.id)),
      notes = readableNotes();
    const rows = [
      [
        "当月基准",
        (h) =>
          h[month]
            ? money(h[month]) + "／30 人\n" + h.limit
            : "需重报 2027 年底",
      ],
      ["人数测算", partial],
      ["整场预算余额", (h) => budgetBalance(h, getBudget())],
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
        "选择酒店，按同一月份和计费人数对照。表格可横向滑动。",
      ) +
      `<div class="panel"><div class="choices">${hotels.map(choose).join("")}</div><div class="controls"><label class="field">婚礼月份<select id="month"><option value="nov" ${month === "nov" ? "selected" : ""}>2027 年 11 月</option><option value="dec" ${month === "dec" ? "selected" : ""}>2027 年 12 月</option></select></label><label class="field">计费人数（含新人）<select id="people">${[30, 35, 40, 42].map((n) => `<option value="${n}" ${people === n ? "selected" : ""}>${n} 位</option>`).join("")}</select></label><label class="field">整场预算（元，仅本机）<input id="budget" inputmode="numeric" type="number" min="1" max="99999999" placeholder="可留空" value="${getBudget() || ""}"></label></div><p class="fine">人数测算仅合计已有条款的套餐和增订晚宴。额外客房、其他餐次、周末补差与执行费用仍要询价。42 位可模拟 40 位宾客加两位新人。</p></div>` +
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
 <label class="field">计费人数（含新人）<input type="number" name="guests" min="1" max="9999" value="${escape(entry.guests)}"></label>
 <label class="field">酒店书面总报价（元）<input type="number" name="quote" min="0" max="99999999" step="0.01" placeholder="待报价可留空" value="${escape(entry.quote)}"></label>
 <label class="field wide">报价范围、房型与晚数<input name="scope" maxlength="1200" placeholder="例如 15 间两晚，含税、午餐和晚宴，周末另加" value="${escape(entry.scope)}"></label>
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
      "选两个 11 月或 12 月日期，要求酒店分别列 30／35／40 位宾客加新人后的房、餐、草坪和周末补差。预约销售、草坪、雨备厅与试餐。",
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
    } else if (el.id === "budget") {
      const value = el.value;
      if (!el.checkValidity()) {
        el.reportValidity();
        return;
      }
      try {
        if (value) localStorage.setItem(budgetKey, value);
        else localStorage.removeItem(budgetKey);
        const row = document.querySelectorAll(".matrix tbody tr")[2];
        if (row)
          row
            .querySelectorAll("td")
            .forEach(
              (td, i) =>
                (td.textContent = budgetBalance(
                  hotels.filter((h) => selected.has(h.id))[i],
                  getBudget(),
                )),
            );
      } catch {
        notice("未能保存预算，请检查浏览器存储。");
      }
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
    if (e.key === storeKey && getRoute() === "compare") comparison();
  });
  render();
})();
