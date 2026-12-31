// 每站依次为地点、计划时间、上一段车程（分钟）、现场备注、标签。
function arrivalPlans(id='ai'){
  const shop=places[id];
  return [{
    name:'宝麗湾、抚海湾',focus:3,suffix:'',
    note:'昆明吃午饭，先到宝麗湾入住、化妆。17:30 出发去广龙抚海湾湿地公园拍日落。',
    list:[
      ['air','11:50–12:40','','会合、取行李、取车。取车时先问餐厅午市和等位情况。'],
      [id,'13:30–14:40','40–60',shop.walk+'四个人可以点'+shop.shot+'。','昆明午饭'],
      ['base','16:00–17:30','70–90','办入住、放行李留 15 分钟，化妆换衣留 75 分钟。晚到就顺延，晚饭也可以推后。','入住'],
      ['fuwan','17:55–18:45','20–25','停车后沿步道往湖边沙滩走。18:05 左右拍人像，日落前拍湖面和剪影。来晚了就直接去水边，18:35 往停车场走。','日落约 18:30'],
      ['base','19:10 左右','15–25','回酒店，19:15 去澄宴中餐厅吃饭。入住时确认收餐时间。','晚饭']
    ]
  }];
}

const garden='小湾村 58 号。先问花园咖啡店能否拍照。从竹棚下拍木拱门，再去花径和藤椅。';
const backToHotel=['base','18:55 左右','15–25','回酒店，19:00 在澄宴中餐厅吃饭。'];
const redBeach='往红山咀方向走约 500 米找冬樱，往返步行留 20 分钟。花少或到得晚就直接去禄充。';
const deadTree='从波息湾停车场往湖边走，对照图 3 找大枯树。先拍树和湖的全景，再拍人像，避开脸上的枝影。榕树有人排队就去旁边的石滩拍倒影。';

// 笔架山和波息湾共用一个停车点。红沙滩只替换上午，保留原来的分享链接。
function treeAndVillage(withGarden,morning='bi'){
  const hill=morning==='bi';
  return {
    name:'禄充＋小湾村',suffix:hill?(withGarden?'':'-e'):(withGarden?'-f':'-g'),focus:1,morning,
    garden:withGarden,
    note:(hill?'上午上笔架山，午饭后步行去波息湾拍大枯树。':'上午拍红沙滩冬樱，午饭后去波息湾拍大枯树。')+
      (withGarden?'下午去小湾村，先到阑珊宿，再去目咖啡。':'下午直接去目咖啡。'),
    lunchAtLake:hill?'12:15–13:15':'12:00–13:00',
    list:[
      ['base',hill?'09:45 出发':'09:55 出发','',hill?'带上手捧花和拍照的衣服，穿平底鞋上山。':'沿北岸往西开，先去红沙滩。'],
      hill?['bi','10:45–12:00','35–50','沿步道上山。11:15–11:35 在观景处俯拍湖面，左边留出岩壁。拍完下山。','含上下山']
          :['hong','10:30–11:30','25–35',redBeach,'备选'],
      ['lu','13:30–14:50',hill?'':'20–30',deadTree+'15:00 前回到车上，直接去小湾村。'],
      ...(withGarden?[['lan','15:50–16:40','35–50',garden+'如果停车要等，就直接去目咖啡。','可跳过']]:[]),
      ['mu',withGarden?'16:50–18:30':'15:50–18:30',withGarden?'3–5':'35–50',
        '先拍单拱窗、连拱和石阶，17:30 去露台拍合照和日落。提前问店里能否穿婚纱拍照。'],
      backToHotel
    ]
  };
}
function smallBay(){
  return {
    name:'只去小湾村',suffix:'-c',focus:1,
    note:'上午在阑珊宿拍花园。午饭后在小湾村逛逛，15:30 去目咖啡。',
    lunch:'12:15–13:15',
    list:[
      ['base','10:30 出发','','带上当天要用的衣服、手捧花和平底鞋。'],
      ['lan','11:00–11:50','15–25',garden],
      ['mu','15:30–18:30','3–5','先拍拱窗、连拱和石阶，17:15 去露台。日落约 18:30。'],
      backToHotel
    ]
  };
}

// 三条路线都在送机前一起吃饭。保留原海洪湿地链接 #day3-b。
const departureFlight='19:30';
function sendOffPlans(id){
  const restaurant=places[id];
  const market=['dou','11:10–12:20','55–70','先逛主场馆一楼鲜切花区。穿鲜艳衣服可以抱浅色花束，在花摊前拍照。12:05 包好花，走回停车场。'];
  const finish=drive=>[
    [id,restaurant.light,drive,restaurant.walk+'可点'+restaurant.shot+'。14:45 结账，15:00 开车去机场。','一起吃午饭'],
    ['air','15:40–16:05','40–65','送朋友到出发层，再开去海埂公园附近的住处。','送机'],
    ['stay','17:30 左右','55–85','按酒店订单导航，入住后在附近吃晚饭。']
  ];
  const checkout=['base','10:00 退房','','带齐行李和证件，直接从酒店出发。'];
  return [
    {
      name:'斗南花市', focus:1, suffix:'',
      list:[checkout,market,...finish('35–50')]
    },
    {
      name:'冬樱＋花市', focus:2, suffix:'-c',
      list:[
        ['base','09:15 退房','','提前 45 分钟出发，加拍谊康南路。10 点出发就直接去斗南。'],
        ['yi','10:20–10:45','50–65','拍沐春园靠谊康南路一侧的冬樱。10:45 开往斗南。','可跳过'],
        ['dou',market[1],'15–25',market[3]],
        ...finish('35–50')
      ]
    },
    {
      name:'海洪湿地', focus:1, suffix:'-b',
      list:[
        checkout,
        ['hai','11:35–12:40','70–95','沿水杉栈道拍倒影，再到湖边拍海鸥。12:40 从停车场出发去吃午饭。'],
        ...finish('25–40')
      ]
    }
  ];
}
// 未填航班时显示完整路线。按起飞前四小时倒推，给还车、接驳和登机留时间。
function leaveBy(time){
  const [h,m]=time.split(':').map(Number);
  return h*60+m-240;
}
function clockText(minutes){
  const t=(minutes+1440)%1440;
  return (minutes<0?'前一天 ':'')+String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
}
function returnPlan(time=''){
  const latest=time?leaveBy(time):Infinity;
  const walk=latest>=615; // 09:00 起至少逛半小时，再留 45 分钟回住处退房。
  const stairs=latest>=720; // 12:00 从虹山出发
  const lunch=latest>=810;  // 13:30 从潘家湾出发
  const end=Math.min(600,latest-45);
  const list=[];
  if(walk)list.push(['geng','09:00–'+clockText(end),'',
    '沿湖边步道拍海鸥，朝西山方向拍合照。'+clockText(end)+' 往回走。']);
  list.push(['stay',walk?clockText(end+15)+'–'+clockText(end+35):'出发前','',
    stairs?'行李随车带走，10:35 从酒店出发去虹山。':'退房，带齐行李，直接去机场。']);
  if(stairs)list.push(['school',places.school.light,'30–40',
    '到驿站后往右下坡约 50 米，找居民楼外的台阶。站在楼梯下往上拍，给住户留出通道。12:00 回到车上。']);
  if(lunch)list.push(['pan',places.pan.light,'15–25',
    '潘家湾 11–12 号。可以点烤鱼配米饭。13:30 吃完直接去机场。','午饭']);
  list.push(['air',lunch?'14:10–14:35':stairs?'12:45–13:05':'按航班时间',lunch?'40–65':stairs?'45–65':'55–85',
    '按租车订单导航到还车点，还车和接驳另留 30–45 分钟。']);
  return {
    name:stairs?'海埂 → 虹山 → 长水机场':'海埂 → 长水机场',focus:stairs?2:0,suffix:'',
    note:lunch?'退房后去虹山拍冬樱，在潘家湾吃午饭，13:30 去机场。':
      stairs?'退房后去虹山，12:00 从楼梯附近直接去机场，午饭在机场吃。':
      walk?'上午逛海埂公园，退房后直接去机场。':'航班较早，退房后直接去机场。',
    list
  };
}
const days = [
  {
    date: '1月1日', week: '周五', name: '昆明 → 抚仙湖',
    plans: arrivalPlans()
  },
  {
    date: '1月2日', week: '周六', name: '抚仙湖',
    plans: [
      treeAndVillage(true),
      {
        name:'只拍西岸',suffix:'-b',focus:2,lunchAtLake:'12:40–13:40',
        note:'想晚一点拍大枯树就走这条。14:45 到波息湾，拍完直接回酒店，不去小湾村。',
        list:[
          ['base','10:50 出发','','沿北岸往西开。'],
          ['hong','11:25–12:10','25–35',redBeach,'可跳过'],
          ['lu','14:45–16:30','20–30',deadTree+'16:30 前回到车上。'],
          ['base','17:15 左右','30–45','回酒店休息，18:30 在澄宴中餐厅吃饭。']
        ]
      },
      smallBay(),
      treeAndVillage(false),
      treeAndVillage(true,'hong'),
      treeAndVillage(false,'hong')
    ]
  },
  {
    date: '1月3日', week: '周日', name: '抚仙湖 → 昆明',
    plans: sendOffPlans('yin')
  },
  {
    date: '1月4日', week: '周一', get name(){return this.plans[0].name},
    plans: [returnPlan()]
  }
];
