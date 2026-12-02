// The three entries in each rate array are planning scenarios, all in CNY.
const venueAssumptions = {
  mgm: {
    units: 15,
    room: [1100, 1400, 1900],
    lunchSeats: 30,
    breakfast: true,
    drink: [40, 80, 150],
  },
  hilton: {
    units: 13,
    room: [1100, 1500, 2000],
    lunchSeats: 30,
    breakfast: true,
    drink: [30, 60, 120],
    dinner: [600, 800, 1000],
    proxy: [97999, 97999],
  },
  shangri: {
    units: 15,
    room: [1000, 1400, 1900],
    lunchSeats: 30,
    breakfast: true,
    drink: [0, 0, 0],
    dinner: [550, 700, 900],
    proxy: [71888, 78888],
  },
  stregis: {
    units: 9,
    room: [1900, 2400, 3200],
    lunchSeats: 0,
    breakfast: false,
    drink: [30, 60, 120],
    dinner: [1000, 1300, 1800],
  },
  ritz: {
    units: 15,
    room: [1600, 2200, 3000],
    lunchSeats: 0,
    breakfast: false,
    drink: [0, 0, 0],
  },
  westin: {
    units: 15,
    room: [1200, 1500, 2000],
    lunchSeats: 0,
    breakfast: false,
    drink: [40, 80, 150],
    dinner: [600, 698, 950],
    proxy: [75999, 75999],
  },
};
const scenarioNames = ["节省", "常规", "偏高"];
function venueEstimate(hotel, month, people, tier, westinPlan) {
  const terms = venueAssumptions[hotel.id];
  const notes = [];
  function add(label, amount, basis, detail) {
    notes.push({ label, amount, basis, detail });
  }
  const directBase = hotel[month];
  const westinUpgrade = hotel.id === "westin" && westinPlan === "music";
  const reference =
    directBase ??
    (westinUpgrade ? 91999 : terms.proxy[month === "nov" ? 0 : 1]);
  const conditional = hotel.id === "stregis" && people > 30;
  const rate = terms.room[tier];
  const neededUnits = 1 + Math.ceil((people - 2) / 2);
  const extraUnits = Math.max(0, neededUnits - terms.units);
  const extraGuests = Math.max(0, people - 30);
  const coveredGuests = Math.min(people, terms.units * 2);
  const proxyMargin = directBase ? 0 : [0, 0.05, 0.15][tier];
  const refText = {
    hilton: "借用 2027 年 3 月 19–20 日套价，11、12 月都待重报。",
    shangri: "借用 2026 年同月套价，12 月已计入原条款的 7,000 元季节差。",
    westin: westinUpgrade
      ? "乐章沿用 2026 年 85,999 元及 11、12 月补差 6,000 元。"
      : "旋律借用 2026 年套价 75,999 元。",
  };
  add(
    "30 人套餐底价",
    reference,
    directBase ? "条款价" : "样价外推",
    directBase
      ? hotel.limit +
          (conditional
            ? "。超过 30 人整体另议，沿用此底价仅供压力测算。"
            : "。目标日期余位待核。")
      : refText[hotel.id],
  );
  if (!directBase)
    add(
      "样价跨期调整",
      Math.round(reference * proxyMargin),
      "估算",
      "按参考套餐 × " +
        Math.round(proxyMargin * 100) +
        "% 留量，三档取 0%／5%／15%。",
    );
  add(
    "加房 · 两晚",
    extraUnits * 2 * rate,
    "估算",
    "每晚需 " +
      neededUnits +
      " 间（含婚房），现有 " +
      terms.units +
      " 间可分配，加 " +
      extraUnits +
      " 间 × 2 晚 × " +
      rate +
      " 元，按双早含税价。",
  );
  const breakfastServings = terms.breakfast
    ? 0
    : Math.max(0, coveredGuests * 2 - (hotel.id === "stregis" ? 6 : 0));
  const breakfastRate = [0, 120, 180][tier];
  add(
    "两天早餐补足",
    breakfastServings * breakfastRate,
    terms.breakfast ? "已含" : "估算",
    terms.breakfast
      ? "套餐房有早餐，补房按含双早估，无须再加。"
      : "补房按双早估。原套餐待核 " +
          breakfastServings +
          " 人次 × " +
          breakfastRate +
          " 元。" +
          (hotel.id === "stregis" ? "6 位早午餐抵一次早餐。" : "") +
          "节省档假设可谈到含早。",
  );
  const lunchRate = [180, 250, 350][tier];
  const lunchGuests = Math.max(0, people - terms.lunchSeats);
  add(
    "婚礼日午餐",
    lunchGuests * lunchRate,
    "估算",
    "已含 " +
      terms.lunchSeats +
      " 位，增补 " +
      lunchGuests +
      " 位 × " +
      lunchRate +
      " 元。" +
      (hotel.id === "mgm" ? "欢迎宴二选一，选三桌中式午宴。" : ""),
  );
  const arrivalRate = [120, 180, 250][tier];
  add(
    "抵达日晚餐",
    people * arrivalRate,
    "估算",
    people + " 位 × " + arrivalRate + " 元，安排一顿便餐。",
  );
  const dinnerRate = hotel.extra ?? terms.dinner[tier];
  add(
    "增订婚宴",
    extraGuests * dinnerRate,
    hotel.extra ? "条款价" : "估算",
    "套餐已含 30 位，加 " +
      extraGuests +
      " 位 × " +
      dinnerRate +
      " 元。" +
      (conditional
        ? "瑞吉无单人扩容价，此处为规划假设。"
        : hotel.id === "westin"
          ? "698 元取自随附菜单标题，实际增订价待核。"
          : ""),
  );
  const drinks = terms.drink[tier];
  add(
    "婚宴酒水补足",
    people * drinks,
    "估算",
    drinks
      ? people + " 位 × " + drinks + " 元，补足基础酒水。"
      : "沿用套餐饮品，假设增订餐同享原酒水。",
  );
  add(
    "酒店费用预留",
    [0, 3000, 8000][tier],
    "预留",
    "为可能的周末补差、服务费差额或其他酒店必付项留量；增订房餐单价已按含税口径估。",
  );
  return {
    notes,
    total: notes.reduce((sum, row) => sum + row.amount, 0),
    extraUnits,
    neededUnits,
    conditional,
    proxy: !directBase,
    reference,
  };
}
