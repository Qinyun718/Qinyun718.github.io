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
    ["guide", "compare", "expenses", "notes", "timeline"].includes(
      location.hash.slice(1),
    )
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
 <p class="fine">进入「开销明细」可核对婚策、影像、礼服、接送和看场费用。并排对比按 18 万、19 万和 20 万显示结余。</p>`;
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
      `<button class="closer" data-close aria-label="关闭详情">关闭 ×</button><div class="meta">${h.bay} · ${h.status}</div><h2 class="detail-title" id="detail-title">${h.full}</h2><p>${h.plan} · 30 人原套餐</p><div class="price"><small>¥</small>${h.price}</div><p class="fine">${h.priceLabel}</p>${wholeLedger(h)}${breakdown(h)}<h3>套餐与菜单</h3><dl class="details-grid">${infoRows.map(([label, key]) => `<div><dt>${label}</dt><dd>${h[key]}</dd></div>`).join("")}</dl><div class="detail-actions"><a href="${h.url}" target="_blank" rel="noreferrer">酒店官方场地页 ↗</a><button class="primary" data-new="${id}">记录这家酒店</button></div>`;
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
  const costPrefix = "sanya-wedding.expenses.v1.";
  const includeVisit = () => allowance(costPrefix + "includeVisit", 1) !== 0;
  function whole(h) {
    return weddingEstimate(
      h,
      estimate(h),
      people,
      (key, fallback) => allowance(costPrefix + key, fallback),
      includeVisit(),
    );
  }
  const exactBalance = (n) => (n < 0 ? "缺 " : "余 ") + money(Math.abs(n));
  function src(id) {
    if (!id) return "";
    const [label, url] = expenseSources[id];
    return (
      '<a href="' +
      url +
      '" target="_blank" rel="noreferrer">' +
      label +
      " ↗</a>"
    );
  }
  function fullTotals(cols) {
    const caps = budgetCaps();
    return (
      '<div class="scroll" tabindex="0" role="region" aria-label="整场预算对比"><table class="cost-summary"><thead><tr><th>酒店</th><th>酒店房餐</th><th>酒店外及另选项目</th><th>预计支出</th><th>备用金</th><th>含备用金总额</th>' +
      caps.map((c) => "<th>" + capLabel(c) + "余额</th>").join("") +
      "</tr></thead><tbody>" +
      cols
        .map((h) => {
          const w = whole(h);
          return (
            '<tr><th scope="row"><button class="link" data-expense-hotel="' +
            h.id +
            '">' +
            h.name +
            " ↗</button><small>" +
            basis(h) +
            "</small></th>" +
            [w.venueSpend, w.other, w.spend, w.buffer, w.total]
              .map((n) => "<td>" + money(n) + "</td>")
              .join("") +
            caps
              .map(
                (c) =>
                  '<td><strong class="' +
                  (w.total > c ? "shortfall" : "") +
                  '">' +
                  exactBalance(c - w.total) +
                  "</strong></td>",
              )
              .join("") +
            "</tr>"
          );
        })
        .join("") +
      "</tbody></table></div>"
    );
  }
  function wholeLedger(h) {
    const w = whole(h);
    return (
      '<section class="budget-ledger"><h3>预计为这场婚礼准备多少钱</h3><p>酒店房餐 ' +
      money(w.venueSpend) +
      "，婚策、影像、看场及所选项目 " +
      money(w.other) +
      "，预计支出 <b>" +
      money(w.spend) +
      "</b>。再留 " +
      money(w.buffer) +
      " 备用，合计 <b>" +
      money(w.total) +
      '</b>。</p><button data-expense-hotel="' +
      h.id +
      '">查看或修改每笔开销 →</button></section>'
    );
  }
  function expenseOverview(w) {
    const caps = budgetCaps();
    return (
      '<div class="spend-metrics">' +
      [
        ["酒店房餐", w.venueSpend],
        ["酒店外及另选项目", w.other],
        ["预计支出", w.spend],
        ["备用金", w.buffer],
        ["合计需准备", w.total],
      ]
        .map(
          ([label, value]) =>
            "<div><small>" +
            label +
            "</small><b>" +
            money(value) +
            "</b></div>",
        )
        .join("") +
      "</div>" +
      '<div class="scroll" tabindex="0" aria-label="可用预算与缺口"><table class="cost-summary"><thead><tr><th>预算</th>' +
      caps.map((c) => "<th>" + capLabel(c) + "</th>").join("") +
      "</tr></thead><tbody>" +
      "<tr><th>扣备用金后余额</th>" +
      caps
        .map(
          (c) =>
            '<td class="' +
            (c < w.total ? "shortfall" : "") +
            '"><b>' +
            exactBalance(c - w.total) +
            "</b></td>",
        )
        .join("") +
      "</tr>" +
      "<tr><th>可给婚策、影像及晚宴布置</th>" +
      caps
        .map(
          (c) =>
            "<td>" +
            (c - w.total + w.creative < 0
              ? "缺 " + money(w.total - c - w.creative)
              : money(c - w.total + w.creative)) +
            "</td>",
        )
        .join("") +
      "</tr>" +
      "<tr><th>这套方案已安排</th>" +
      caps.map(() => "<td>" + money(w.creative) + "</td>").join("") +
      "</tr>" +
      "<tr><th>基础婚策整包签约上限¹</th>" +
      caps
        .map((c) => {
          const limit =
            c - w.total + w.items.find((item) => item.id === "package").amount;
          return (
            "<td>" +
            (limit < 0 ? "缺 " + money(-limit) : money(limit)) +
            "</td>"
          );
        })
        .join("") +
      '</tr></tbody></table></div><p class="fine">¹ 保留额外机位、晚宴布置、其余行程和备用金后，可给基础婚策整包的最高总价。缺额表示即使整包免费仍超预算。</p>'
    );
  }
  function expenseField(item, count) {
    const value = count ? item.count : item.chosen;
    const key = count ? item.countKey : item.key;
    return (
      '<label class="cost-field">' +
      (count ? "数量 · " + item.unit : "单价 · 元") +
      '<input type="number" aria-label="' +
      item.name +
      (count ? "数量" : "单价") +
      '" min="0" max="' +
      (count ? "9999" : "9999999") +
      '" step="' +
      (count ? "1" : "0.01") +
      '" data-cost-key="' +
      key +
      '" value="' +
      value +
      '" placeholder="' +
      (count ? item.qty : item.rate) +
      '"></label>'
    );
  }
  function expenseRow(item) {
    return (
      '<div class="expense-row" data-item="' +
      item.id +
      '"><div><b>' +
      item.name +
      '</b><small class="expense-basis">' +
      item.basis +
      " · 默认 " +
      item.qty +
      " " +
      item.unit +
      " × " +
      money(item.rate) +
      "</small><p>" +
      item.note +
      (item.source ? " " + src(item.source) : "") +
      '</p></div><div class="expense-numbers">' +
      expenseField(item, true) +
      expenseField(item, false) +
      "<strong data-line-total>" +
      money(item.amount) +
      "</strong></div></div>"
    );
  }
  function expensePage() {
    const h = byId(currentHotel),
      w = whole(h);
    root.innerHTML =
      section(
        "整场开销明细",
        "按酒店看一场婚礼的钱花在哪里。公开样价查阅于 2026 年 12 月 2 日，2027 年底的档期、供应商差价和进场条件待书面确认。",
      ) +
      '<div class="panel"><div class="controls"><label class="field">查看酒店<select id="expense-hotel">' +
      hotelOptions(h.id) +
      "</select></label><div><small>当前房餐口径</small><div>" +
      monthName() +
      " · " +
      people +
      " 位 · 两晚 · " +
      scenarioNames[tier] +
      (h.id === "westin"
        ? " · " + (westinPlan === "music" ? "乐章" : "旋律")
        : "") +
      '</div><a href="#compare">调整月份、人数及酒店档位 ↗</a></div><label class="check"><input id="include-visit" type="checkbox" ' +
      (includeVisit() ? "checked" : "") +
      ">将元旦看场计入总预算</label></div></div>" +
      '<div id="expense-overview">' +
      expenseOverview(w) +
      '</div><p class="fine">酒店房餐已计全员住宿、早餐、抵达日晚餐、婚礼日午餐与婚宴。工作台把酒店专项预留移至备用金。酒店房餐的跨期样价调整仍计入预计支出。<button class="link" data-detail="' +
      h.id +
      '">查看' +
      h.name +
      "房餐算式 ↗</button></p><p><b>" +
      h.name +
      "需核对的套餐权益</b>　" +
      hotelExpenseQuestions[h.id] +
      "</p>" +
      '<p class="cost-formula">单价和数量都能改，填 0 可取消，清空恢复默认。常用项目在各酒店间共用，接送及酒店加项按酒店单存。修改仅保存在当前浏览器。</p>' +
      expenseGroups
        .map((g, i) => {
          const rows = w.items.filter(
            (item) => item.group === g && item.id !== "buffer",
          );
          return (
            '<details class="panel expense-group" ' +
            (i === 0 ? "open" : "") +
            "><summary><span>" +
            g +
            '</span><strong data-group="' +
            i +
            '">' +
            money(rows.reduce((n, r) => n + r.amount, 0)) +
            "</strong></summary>" +
            rows.map(expenseRow).join("") +
            "</details>"
          );
        })
        .join("") +
      '<details class="panel expense-group"><summary><span>备用金与押金</span><strong data-buffer>' +
      money(w.buffer) +
      "</strong></summary>" +
      expenseRow(w.items.find((item) => item.id === "buffer")) +
      "<p>酒店专项还留 <b data-hotel-reserve>" +
      money(w.remainingHotelReserve) +
      "</b>。酒店确认的进场费、雨备费会先从专项转入预计支出，超出部分才增加总额。例如常规酒店专项为 3,000 元，若雨备净加价确定为 10,000 元，整场准备金额会增加 7,000 元。可退的租纱、场地或房间押金只占用现金，另记押金金额、付款人和退款日。定金若抵尾款，只占合同总额的一部分。</p></details>" +
      '<details class="panel expense-group"><summary><span>元旦带去核价的三份婚策样单</span></summary><p><b>¥19,888 · 草坪仪式。</b>唯米样单列仪式背景、座椅及团队，先核 40 把椅子、布置尺寸、到晚宴的拍摄工时及四人配置。还要核对是否含策划督导、甜品饮料及差额。若整套可等量替换，公开标价相差 ' +
      money(39800 - 19888) +
      "。 " +
      src("minimal") +
      "</p><p><b>¥39,800 · 当前测算。</b>梦中婚礼列出了花艺、椅子、迎宾及六类人员。核对档期有效性、鲜花比例、摄影摄像作品及晚宴另收什么。 " +
      src("package") +
      "</p><p><b>¥58,888 · 仪式及晚宴布置。</b>蘭印页面列了晚宴布置，主持、化妆、摄影和摄像均另订。换这套时须取消已覆盖的晚宴布置，再加入人员实价。 " +
      src("dinner") +
      "</p></details>" +
      '<details class="panel expense-group"><summary><span>签约前要拿到哪些净加价</span></summary><p><b>销售给两份总价。</b>同一草坪、40 人、20 间两晚，分别写晴天与转室内总价，确认围场时间、路人通道、雨备厅最低消费、风雨决策时间、电力、外部供应商进场费、节假日和税服费。写明能抵扣哪一笔。</p><p><b>婚策给两张配置单。</b>一张写仪式和四桌晚宴的花量、灯位、风绳配重、运装拆和晚撤场费。另一张列出实际摄影／摄像师、服务起止、超时单价、是否含原片、精修数、完整誓词音轨、短片及交付日。请看同一团队从晨妆到夜宴的一整场交付。</p><p><b>交通按航班分组。</b>酒店大巴问清一次往返的具体班次，错峰再买商务车。若自行乘机场大巴，两湾成人票最高 25 元／人／程，40 人往返票合计最高 2,000 元，还需核对末班、站点及到房门的距离。 ' +
      src("bus") +
      "</p><p><b>餐饮按净人数。</b>试餐多少人、签约后能否抵扣；确认 40 人是否开齐海鲜现做档、儿童素食及过敏餐是否占保底、续杯和开瓶、户外超时、外带蛋糕切件及工作餐。另核提早入住、延迟退房和临时取消房晚的计费。</p></details>";
  }
  function updateExpenseValues() {
    const w = whole(byId(currentHotel));
    $("#expense-overview").innerHTML = expenseOverview(w);
    for (const item of w.items) {
      const el = root.querySelector('[data-item="' + item.id + '"]');
      el.querySelector("[data-line-total]").textContent = money(item.amount);
      el.querySelectorAll("input")[0].value = item.count;
      el.querySelectorAll("input")[1].value = item.chosen;
    }
    expenseGroups.forEach((g, i) => {
      root.querySelector('[data-group="' + i + '"]').textContent = money(
        w.items
          .filter((r) => r.group === g && r.id !== "buffer")
          .reduce((n, r) => n + r.amount, 0),
      );
    });
    root.querySelector("[data-buffer]").textContent = money(w.buffer);
    root.querySelector("[data-hotel-reserve]").textContent = money(
      w.remainingHotelReserve,
    );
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
      `<div class="panel"><div class="choices">${hotels.map(choose).join("")}</div><div class="controls"><label class="field">婚礼月份<select id="month"><option value="nov" ${month === "nov" ? "selected" : ""}>2027 年 11 月</option><option value="dec" ${month === "dec" ? "selected" : ""}>2027 年 12 月</option></select></label><label class="field">计费人数（含新人）<select id="people">${[30, 35, 40, 42].map((n) => `<option value="${n}" ${people === n ? "selected" : ""}>${n} 位</option>`).join("")}</select></label><label class="field">估算情形<select id="tier">${scenarioNames.map((s, i) => `<option value="${i}" ${i === tier ? "selected" : ""}>${s}</option>`).join("")}</select></label><label class="field">威斯汀套餐<select id="westin-plan"><option value="melody" ${westinPlan === "melody" ? "selected" : ""}>旋律 · 汀海草坪</option><option value="music" ${westinPlan === "music" ? "selected" : ""}>乐章 · 微风草坪</option></select></label><label class="field">自定义总预算（元，仅本机）<input id="budget" type="number" min="1" max="99999999" placeholder="可留空" value="${getBudget() || ""}"></label></div></div>` +
      (cols.length
        ? `<h3>各家办完整场，需要准备多少钱</h3><p class="fine">当前非酒店方案含仪式布置、基础摄影摄像及一个额外机位，也含新人机票。余额已扣备用金。下表金额以元列示，仍属估算。点酒店名可查数量、单价和来源。</p><div id="whole-totals">${fullTotals(cols)}</div><p><button class="link" data-expense-hotel="${cols[0].id}">打开逐笔开销和可选项目 →</button></p><details class="panel"><summary>自定义布置额度试算（独立于上表）</summary><p class="fine">如果考虑自己另聘团队，可用原有的两笔预留倒推上限。此工具沿用本机记录，与整场逐项估算分开计算。</p><div class="controls"><label class="field">其他婚礼开支预留（元）<input id="reserve" type="number" min="0" max="99999999" value="${reserve()}"></label><label class="field">摄影＋摄像规划额（元）<input id="photo" type="number" min="0" max="99999999" value="${photography()}"></label></div><div id="totals">${totalsTable(cols)}</div></details>`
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
    ({
      guide: catalog,
      compare: comparison,
      expenses: expensePage,
      notes: notesPage,
      timeline,
    })[page]();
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
    if (b.dataset.expenseHotel) {
      if (dialog.open) dialog.close();
      currentHotel = b.dataset.expenseHotel;
      go("expenses");
    } else if (b.hasAttribute("data-detail")) showDetail(b.dataset.detail);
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
    if (el.id === "expense-hotel") {
      currentHotel = el.value;
      expensePage();
    } else if (el.dataset.costKey || el.id === "include-visit") {
      if (!el.checkValidity()) {
        el.reportValidity();
        return;
      }
      try {
        if (el.id === "include-visit")
          localStorage.setItem(
            costPrefix + "includeVisit",
            el.checked ? "1" : "0",
          );
        else if (el.value === "")
          localStorage.removeItem(costPrefix + el.dataset.costKey);
        else localStorage.setItem(costPrefix + el.dataset.costKey, el.value);
        updateExpenseValues();
      } catch {
        notice("未能保存，请检查浏览器存储权限。");
      }
    } else if (el.dataset.choose) {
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
        if (el.id === "budget" && $("#whole-totals"))
          $("#whole-totals").innerHTML = fullTotals(
            hotels.filter((h) => selected.has(h.id)),
          );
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
