// Public reference products and planning assumptions. Private unit-price edits stay in the browser.
const expenseSources = {
  package: [
    "三亚梦中婚礼 · 草坪套餐",
    "https://m.jiehun.com.cn/product/1228143861/",
  ],
  minimal: [
    "三亚唯米 · 草坪仪式",
    "https://m.jiehun.com.cn/product/1228158641/",
  ],
  dinner: [
    "三亚蘭印 · 仪式及晚宴",
    "https://m.jiehun.com.cn/product/1228120111/",
  ],
  lights: [
    "海南热带海洋学院 · 2024 年活动合同，第 15 页",
    "https://zbzx.hntou.edu.cn/jzcg/cght/202406/U020240617304888687024.pdf#page=15",
  ],
  dress: [
    "芭妃婚纱 · 三件租赁商品",
    "https://m.jiehun.com.cn/product/1228259731/",
  ],
  car: [
    "三亚接送机 · 商家按湾区标价",
    "https://i.qunar.com/detail/3838892807/",
  ],
  bus: ["三亚凤凰机场 · 机场巴士", "https://www.sanyaairport.com/jcbs"],
  favor: [
    "京东 · 成品喜糖及礼盒价格参照",
    "https://dir.jd.com/guide/jd-geo-guide-hun-yan-ban-shou-li-v1",
  ],
  terms: [
    "上海酒店 · 不同套系的跟拍和超时条款",
    "https://www.hilton.com.cn/file/pdf_doc/file_20181112151222398Z5YUh1S.pdf#page=10",
  ],
};

const hotelExpenseQuestions = {
  mgm: "资料列仪式音响、两支麦及 1 小时乐队。旧晚宴样单允许自带酒水且免服务费。问 2027 年是否沿用、灯光用电和晚宴扩音是否另收，并取得周末补差的具体金额。",
  hilton:
    "3 月样单含仪式及晚宴音响和两支麦、按运营时间安排 45 分钟乐队。请销售在年底报价里写清酒水时长、外部灯光设备和独立晚宴的服务边界。",
  shangri:
    "2026 样单含新人接送机、仪式音响、两支麦、两小时基础酒水；乐队时段需配合运营。核对 2027 年的礼遇、10 位新增宾客是否同享酒水及晚宴扩音。",
  westin:
    "2026 年两档都列一次接机、一次送机，按多数人可乘 43 座大巴估。乐章另列餐前鸡尾酒和 45 分钟乐队。确认 2027 车次及晚宴酒水，补班车与续演单独询价。",
  ritz: "旧资料含新人接送、仪式音响、两支麦、30 分钟乐队、30 个椰青及两小时晚宴葡萄酒。10 位增订晚宴已有单价，问其酒水、椰青和摆位如何扩到 40 份。",
  stregis:
    "现有初见草坪套餐限定 20–30 人。40 人必须重报整包；先明确独占草坪、房型、餐数、基本音响与灯光。此页沿旧结构测算，只用于比较预算压力。",
};
const expenseGroups = [
  "婚策、影像与晚宴现场",
  "婚礼穿着与试妆",
  "宾客、团队与婚礼行程",
  "元旦看场与试餐",
  "按合同或个人选择增减",
];
const creativeGroup = expenseGroups[0];

function expenseItems(hotel, people) {
  const tables = Math.ceil(people / 10);
  const hotelCoach = hotel.id === "westin";
  const coupleCar = ["shangri", "ritz"].includes(hotel.id);
  const passengers = people - (coupleCar ? 2 : 0);
  const trips = hotelCoach ? 2 : 2 * Math.ceil(passengers / 4);
  const transferRate = hotel.bay === "亚龙湾" ? 150 : 200;
  const items = [];
  let group = creativeGroup;
  function add(
    id,
    name,
    qty,
    unit,
    rate,
    note,
    source,
    basis = "规划估值",
    scope = "common",
  ) {
    items.push({
      id,
      name,
      qty,
      unit,
      rate,
      note,
      source,
      basis,
      group,
      scope,
    });
  }
  add(
    "package",
    "草坪仪式布置及婚礼团队",
    1,
    "套",
    39800,
    "含策划、督导、主持、化妆、摄影及摄像。含花艺背景、仪式台、路引、50–80 把椅子、捧花胸花、迎宾牌及甜品饮料台。鲜花搭配仿真花。商品页未列拍摄工时、机位数、精修数或指定酒店档期。",
    "package",
    "三亚公开样价",
  );
  add(
    "extraCamera",
    "影像升级 · 加一个拍摄机位",
    1,
    "位",
    2500,
    "为同时拍新人和家人反应多留一位。只计算在原套餐上的增量。询价写清是照片还是视频、覆盖晨妆至晚宴的小时数、双机收音和交付。满意原配置可填 0。",
  );
  add(
    "tableFlowers",
    "晚宴餐桌鲜花",
    tables,
    "桌",
    400,
    "按每桌 10 人、每桌一组低花。迎宾甜品台的两组花已经包含。若可移花或酒店赠送，按需降低单价。长桌改按实际桌数或延米重报。",
  );
  add(
    "lights",
    "晚宴人物面光／补光",
    4,
    "套",
    200,
    "婚策样单灯光为零。校方活动历史合同为 120 元／套、一次租 30 套。这里按小场四套、每套 200 元估，需确认抗风灯架、电源和色温。",
    "lights",
    "本地历史参照",
  );
  add(
    "operator",
    "晚宴布线、调试与值守",
    1,
    "场",
    800,
    "另估一位执行灯光的技术员。报价含技术员即可归零。酒店仪式音响、无线麦与乐队权益在酒店详情，另租晚宴音箱或电源时要写明。",
  );
  add(
    "freight",
    "晚宴设备送场及撤回",
    2,
    "车次",
    600,
    "按送、撤各一次。当地一份大型活动合同为 600 元／车次。这里只留晚宴补充设备的运输，核对灯光商交货价是否已含往返。",
    "lights",
    "本地历史参照",
  );
  group = expenseGroups[1];
  add(
    "dress",
    "新娘婚纱及换装租赁",
    1,
    "套系",
    3000,
    "异地公开套系 2,680 元含主纱、出门纱、敬酒服及指定伴娘服。这里估 3,000 元，需确认能否带去三亚、取还日期、款式分区、头纱和草地拖尾清洗。",
    "dress",
    "异地商品参照",
  );
  add(
    "suit",
    "新郎西装与衬衫",
    1,
    "套",
    1400,
    "按购置或租赁一套留额。自备填 0，确定裤长修改及衬衫是否另计。",
  );
  add(
    "shoes",
    "新人婚鞋和小配饰",
    2,
    "人",
    300,
    "按两人各一份估，已有鞋、饰品或随礼服赠送即可扣减。",
  );
  add(
    "post",
    "礼服往返寄送、普通清洁",
    1,
    "批",
    300,
    "问清跨省运费、超租一天、特殊污损和可退押金。普通清洁若已含则删减，押金单列现金。",
  );
  add(
    "trial",
    "新娘试妆",
    1,
    "次",
    300,
    "婚礼日化妆已含。试妆能否抵尾款、假发饰品及清晨出工另核。",
  );
  add(
    "parents",
    "两位妈妈妆发",
    2,
    "位",
    300,
    "只算亲友妆发，确认是否含发型、是否须另派化妆助理。",
  );
  group = expenseGroups[2];
  add(
    "transfer",
    "婚礼两晚行程 · 机场往返接驳",
    trips,
    "车次",
    transferRate,
    hotelCoach
      ? "2026 威斯汀样单含 43 座车接送各一次。假设多数人集中乘车，另留两趟商务车给错峰宾客。分散抵达或大巴礼遇失效时，改按实际总车费折算。"
      : "7 座车按 4 位带行李同行，每方向向上取整，再乘 2。商家样单亚龙湾 150 元／趟、海棠湾 200 元／趟。" +
          (coupleCar ? "套餐含新人接送，先扣新人 2 位。" : "按含新人全员估。") +
          "凌晨、航延、临停和分散航班另询。",
    "car",
    "三亚公开样价",
    "hotel",
  );
  add(
    "crewMeals",
    "婚礼团队工作餐",
    16,
    "份",
    60,
    "按 8 位工作人员每人午、晚两餐估。另备简餐，40 位宾客婚宴已全额计在酒店。以现场花艺、影像、灯光及执行人员名单核数。",
  );
  add(
    "gift",
    "宾客伴手礼及包装",
    people,
    "份",
    35,
    "每位宾客一份，另备两份，40 人时合计 40 份。若只送喜糖，京东样例 119.90 元／20 份，40 份约 240 元。这里按喜糖加一件小礼物估。",
    "favor",
    "零售商品参照",
  );
  add(
    "print",
    "席位卡及菜单印刷",
    people,
    "套",
    5,
    "每席一套。电子请柬按免费，迎宾牌已含。问印刷商最低起订量和到岛运费。",
  );
  add(
    "comfort",
    "草坪饮水、防蚊与纸巾",
    people,
    "份",
    10,
    "按每席简易物资估。若酒店备齐或迎宾台已供水，可填 0。",
  );
  add(
    "coupleFlights",
    "新人婚礼往返机票",
    2,
    "人往返",
    1500,
    "只计新人两人。出发地和航班未定，每人往返 1,500 元是占位，宾客机票自行承担。",
  );
  group = expenseGroups[3];
  add(
    "visitFlights",
    "两人元旦看场机票",
    2,
    "人往返",
    1500,
    "独立于婚礼日的第二次往返。元旦日期和出发地未定，按占位金额算，订票后替换。",
  );
  add(
    "visitStay",
    "看场住宿",
    2,
    "间夜",
    1200,
    "两人共一间住两晚。元旦实价、酒店看场礼遇及可否签约抵扣待核。",
  );
  add(
    "visitCar",
    "看场市内交通",
    1,
    "趟行程",
    400,
    "含看场时机场及两湾交通。与婚礼日宾客接驳分开，按两人整趟估。",
  );
  add(
    "visitMeals",
    "看场期间便餐",
    4,
    "人天",
    150,
    "两人两天日常用餐。正式菜单试餐是否免费、签约后能否抵扣另列。",
  );
  add(
    "tasting",
    "正式试菜净支出",
    2,
    "位",
    350,
    "假设另安排一次菜单试吃，每人暂估 350 元。若代替当天便餐，扣减便餐；如获全额抵扣，此行归零。",
  );
  group = expenseGroups[4];
  add(
    "hotelFees",
    "外部婚策进场、用电或清洁费",
    1,
    "场",
    0,
    "按酒店具名报价填不可退的净收费。与下一项合计优先抵减酒店费用预留，以免重复。",
    null,
    "待酒店报价",
    "hotel",
  );
  add(
    "rain",
    "雨备厅、换场或草坪独占加价",
    1,
    "场",
    0,
    "问清保留雨备厅的价格、风雨触发时点、临时换场人工、独占边界及封场小时。填酒店实际净加价。",
    null,
    "待酒店报价",
    "hotel",
  );
  add(
    "overtime",
    "团队早出工、超时、加急出片",
    1,
    "场",
    0,
    "超时按人、机位和小时相乘。如两位各加 2 小时、每小时 200 元，即加 800 元。该算例为假设；异地合同也按机位小时收费。",
    "terms",
    "按需另计",
  );
  add(
    "crewStay",
    "外地团队交通或住宿",
    1,
    "批",
    0,
    "基准选三亚本地团队，当日往返。外请团队按机票＋行李＋所需房晚填净增额，工作餐已列。",
    null,
    "按需另计",
  );
  add(
    "upgrades",
    "鲜花升级、晚宴乐队或酒水续时",
    1,
    "场",
    0,
    "若要求全鲜花、增加乐队时长、升级酒种或开瓶，填扣除酒店赠送和现有酒水估值后的净增。另问草坪音响截止时刻。",
    null,
    "按需另计",
    "hotel",
  );
  add(
    "personal",
    "对戒、三金、婚纱照及其他自选",
    1,
    "批",
    0,
    "当前先核算办婚礼和看场。若这笔总预算还要覆盖对戒、三金、婚前旅拍、亲友红包、派对或蜜月，把选定项目合计填入。",
    null,
    "按需另计",
  );
  add(
    "buffer",
    "整场应急备用金",
    1,
    "笔",
    12000,
    "保留现金，应对未确定的净差额。有了报价就放回对应科目；若决定动用备用金，可调低此项。酒店专项预留单独抵扣已知酒店加项。",
    null,
    "备用金",
  );
  return items;
}

function weddingEstimate(hotel, venue, people, readRate, includeVisit = true) {
  const items = expenseItems(hotel, people).map((item) => {
    const key = item.scope === "hotel" ? item.id + "." + hotel.id : item.id;
    const rate = readRate(key, item.rate);
    const countKey =
      key +
      ".qty" +
      (["tableFlowers", "transfer", "gift", "print", "comfort"].includes(
        item.id,
      )
        ? "." + people
        : "");
    const qty = readRate(countKey, item.qty);
    const active = includeVisit || item.group !== expenseGroups[3];
    return {
      ...item,
      key,
      countKey,
      chosen: rate,
      count: qty,
      active,
      amount: active ? Math.round(qty * rate) : 0,
    };
  });
  const sum = (rows) => rows.reduce((a, r) => a + r.amount, 0);
  const line = (id) => items.find((item) => item.id === id).amount;
  const hotelReserve = venue.notes.find((row) => row.basis === "预留").amount;
  const remainingHotelReserve = Math.max(
    0,
    hotelReserve - line("hotelFees") - line("rain"),
  );
  const venueSpend = venue.total - hotelReserve;
  const other = sum(items.filter((item) => item.id !== "buffer"));
  const creative = sum(items.filter((item) => item.group === creativeGroup));
  const spend = venueSpend + other;
  const buffer = line("buffer") + remainingHotelReserve;
  return {
    items,
    venueSpend,
    other,
    creative,
    spend,
    buffer,
    remainingHotelReserve,
    total: spend + buffer,
  };
}
