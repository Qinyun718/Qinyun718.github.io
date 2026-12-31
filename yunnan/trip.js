const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el=(name,attrs='',html='')=>'<'+name+' '+attrs+'>'+html+'</'+name+'>';
const link=(url,label,cl='')=>el('a','href="'+url+'" target="_blank" rel="noopener noreferrer" class="'+cl+'"',label);
const button=(attrs,label,cl='')=>el('button',attrs+' class="'+cl+'"',label);
const pin='<svg width="15" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const car='<svg width="17" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M3 17h18v-6l-3-7H6l-3 7v6Zm0-6h18M6 14h2m8 0h2M5 17v3m14-3v3"/></svg>';
const arrow='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m21 3-8 18-2-8-8-2Z"/></svg>';
const orig=i=>'https://www.xiaohongshu.com/explore/'+refs[i][2];
const near=id=>['wheel','lu','yue','s','hong','lan','mu','base','ying','fuwan'].includes(id)?'澄江市':'昆明市';
const nav=id=>nearby(id==='yi'?'沐春园':id==='s'?'益湖嘉里农家乐':places[id].nav,near(id));
const segment=(a,b)=>'https://uri.amap.com/navigation?from='+gcj[a].join(',')+','+encodeURIComponent(places[a].short)+'&to='+gcj[b].join(',')+','+encodeURIComponent(places[b].short)+'&mode=car&policy=0&coordinate=gaode&src=yunnan-photo&callnative=1';
const src=(p,n)=>'ref/'+(p.ref||p.id)+'-'+n+'.jpg';
function photoCredit(p){
  if(p.credit)return link(p.credit.url,p.credit.author+' ↗')+' · '+link(p.credit.license,'CC BY-SA 4.0');
  const title=p.id==='lan'?'《'+refs[p.ref][1]+'》':' · 原帖';
  return link(orig(p.ref),refs[p.ref][0]+title+' ↗');
}
document.addEventListener('error',e=>{
 const img=e.target;
 if(img.tagName!=='IMG'||(!img.src.includes('c-ctrip.com')&&img.src!==scenery.wheel))return;
 if(img.src===scenery.wheel){img.hidden=true;img.style.display='none';return}
 img.hidden=true;
 if(img.closest('.photo'))img.closest('.photo').hidden=true;
 if(img.closest('#pic'))$('#pic').textContent='图片未加载，可点下方链接查看。';},true);
const addOns=[[['ying','yue'],['wheel','yue'],['wheel','ying','yue']],[['lu','fuwan'],['hong','lu'],['hong','yue','lu'],['lan','mu']],[['yi','yang','chun','central','shuang','hai'],['yang','chun','central','shuang','hai'],['dou','yi','yang']],[['news','yang','hai'],['cui','hai']]];
let day=0,plans=[0,0,0,0],active=0,album,frame,markers=[],routes=[],pins=[],dd=0;
const plan=()=>days[day].plans[plans[day]];
const lunches={
  0:{key:'lunch',ids:['jiao','ring','jun'],make:arrivalPlans},
  2:{key:'day3Lunch',ids:['yin','ai'],make:sendOffPlans}
};
const isRestaurant=id=>Object.values(lunches).some(menu=>menu.ids.includes(id));
const restaurantIndex=()=>plan().list.findIndex(([id])=>isRestaurant(id));
const selectedRestaurant=()=>plan().list[restaurantIndex()][0];
const otherRestaurant=()=>lunches[day].ids.find(id=>id!==selectedRestaurant());
const params=new URLSearchParams(location.search);
for(const [index,menu] of Object.entries(lunches)){
  // 旧链接的 3 号晚餐改为送机前午饭。
  const choice=params.get(menu.key)||(index==='2'?params.get('dinner'):null);
  if(menu.ids.includes(choice))days[index].plans=menu.make(choice);
}
function switchRestaurantButton(inMeals=false){
  const selected=selectedRestaurant();
  const ids=lunches[day].ids.filter(id=>id!==selected && (id!=='jun'||inMeals));
  const labels={ring:'改去环城南路店',jiao:'改去小西门店',jun:'备选 · 菌哥火锅'};
  return ids.map(id=>button('data-restaurant="'+id+'"',(labels[id]||'午饭换成'+places[id].short)+' ›','sharedLink')).join('　');
}
function changeRestaurant(el,id){
  const menu=lunches[day];
  if(!menu?.ids.includes(id))return;
  const index=restaurantIndex();
  const target=el.closest('#food')?'#food':'#stop'+index;
  const top=$(target).getBoundingClientRect().top;
  const open=$$('.fold[open]');
  days[day].plans=menu.make(id);
  if(day===0&&id==='jun'&&plans[0]===1)plans[0]=0;
  const url=new URL(location.href);
  if(day===0)url.hash='day1'+routeSuffix(plan(),plans[0]);
  if(day===2)url.searchParams.delete('dinner');
  if(id===menu.ids[0])url.searchParams.delete(menu.key);
  else url.searchParams.set(menu.key,id);
  history.replaceState(null,'',url);
  render();
  selectStop(index);
  open.forEach(v=>v.open=true);
  $(target+' [data-restaurant]').focus({preventScroll:true});
  window.scrollBy(0,$(target).getBoundingClientRect().top-top);
}
// 翠湖只用于市区住宿的里程估算，不能把它当成酒店导航。
function cityEstimate(i){
  return plan().list[i]?.[0]==='cui' && (day===2 || (day===3 && i===0));
}
function stopName(i){
  return cityEstimate(i)?'市区住宿':places[plan().list[i][0]].short;
}
function openStop(i){
  selectStop(i);
  if(cityEstimate(i)){
    $('#stop'+i).scrollIntoView({block:'center'});
    return;
  }
  openPlace(plan().list[i][0]);
}
const map=L.map('map',{attributionControl:false,zoomControl:false,scrollWheelZoom:false,zoomSnap:0.25,minZoom:8.5,maxZoom:16,maxBounds:[[23.91,101.64],[25.83,104.03]],maxBoundsViscosity:1,zoomAnimation:false,fadeAnimation:false,preferCanvas:true});
L.control.zoom({position:'topleft',zoomInTitle:'放大',zoomOutTitle:'缩小'}).addTo(map);
L.control.attribution({prefix:false}).addAttribution('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · OSRM').addTo(map);
L.control.scale({imperial:false,maxWidth:85}).addTo(map);
let drawRegion;
if(typeof regionalMap==='function'){
 drawRegion=regionalMap(map, overviewData,()=>routes);
 const details=document.createElement('script');
 details.src='region.js?v=2';
 details.onload=()=>drawRegion.update(regionData);
 details.onerror=()=>{$('#tileNotice').hidden=false;$('#tileNotice').textContent='仅显示主路和湖岸线。支路见高德路线。'};
 document.head.appendChild(details);
} else {
 $('#tileNotice').hidden=false;
}
const group=L.layerGroup().addTo(map);
function fit(){
 if(!routes.length)return;
 const all=routes.flatMap(p=>p.getLatLngs()).concat(pins.map(id=>geo[id]));
 map.invalidateSize({animate:false});
 const viewport=map.getSize();
 const min=Math.max(8.5,Math.ceil(4*Math.log2(Math.max(viewport.x/2.35,viewport.y/2.06)*360/256))/4);
 map.setMinZoom(min);
 // 手机底部留出比例尺和署名的位置，避免最南端的地名被隐藏。
 const padx=viewport.x<420?32:55;
 const short=viewport.y<365;
 map.fitBounds(L.latLngBounds(all),{paddingTopLeft:[padx,short?24:46],paddingBottomRight:[padx,short?48:46],maxZoom:14,animate:false});
 labels();
}
function labels(){
 const box=map.getSize();
 const used=[{x:0,y:0,w:47,h:85},{x:0,y:box.y-25,w:94,h:25},{x:box.x-152,y:box.y-19,w:152,h:19}];
 // Separate closely spaced badges without changing the stop coordinates or road.
 const points=markers.map(m=>map.latLngToContainerPoint(m.getLatLng()));
 const layout=points.map(p=>p.clone());
 for(let pass=0;pass<8;pass++){
   for(let i=0;i<layout.length;i++)for(let j=i+1;j<layout.length;j++){
     const a=layout[i],b=layout[j],d=a.distanceTo(b);
     if(d>=36||d===0)continue;
     const delta=a.subtract(b).multiplyBy((36-d)/d/2);
     layout[i]=a.add(delta);layout[j]=b.subtract(delta);
   }
 }
 layout.forEach((pt,i)=>{
   const marker=markers[i].getElement();
   if(!marker)return;
   const offset=pt.subtract(points[i]).round();
   marker.style.left=offset.x+'px';marker.style.top=offset.y+'px';
   used.push({x:pt.x-17,y:pt.y-17,w:34,h:34});
 });
 const focus=pins.indexOf(plan().list[active]?.[0]);
 const order=markers.map((m,i)=>i).sort((a,b)=>Number(b===focus)-Number(a===focus));
 for(const i of order){
   const pt=layout[i],label=markers[i].getElement()?.querySelector('.maplabel');
   if(!label)continue;
   const w=label.offsetWidth+4,h=label.offsetHeight+2;
   const center=Math.min(Math.max(2,pt.x-w/2),box.x-w-2);
   const candidates=[['',pt.x+19,pt.y-14],['left',pt.x-w-19,pt.y-14],['down',center,pt.y+19],['up',center,pt.y-h-17]];
   let found=false;
   for(const [cl,x,y] of candidates){
     if(x<1||x+w>box.x-1||y<1||y+h>box.y-2)continue;
     if(used.some(r=>x+w>r.x&&r.x+r.w>x&&y+h>r.y&&r.y+r.h>y))continue;
     used.push({x,y,w,h});
     label.className='maplabel '+cl;
     label.style.translate=(x-(cl==='up'||cl==='down'?pt.x-w/2:x))+'px 0';
     found=true;break;
   }
   label.style.visibility=found?'visible':'hidden';
 }
 drawRegion?.(used);
}
map.on('zoomend moveend resize',labels);
function selectStop(i,move=false){
 active=i;
 const id=plan().list[i][0];
 markers.forEach((m,j)=>{const on=pins[j]===id;m.getElement()?.querySelector('.poi')?.classList.toggle('sel',on);m.setZIndexOffset(on?1000:0)});
 routes.forEach((r,j)=>r.setStyle({color:j===i-1?'#c25641':'#146357',weight:j===i-1?5.5:4.5}));
 if(i)routes[i-1].bringToFront();
 $$('.step').forEach((x,j)=>x.classList.toggle('sel',i===j));
 $$('#mapstops button').forEach((x,j)=>x.classList.toggle('sel',i===j));
 if(move){map.setView(geo[id],Math.max(map.getZoom(),13),{animate:false});if(innerWidth<=800)$('#map').scrollIntoView({block:'center'});}
 labels();
}
function plot(){
 group.clearLayers();markers=[];routes=[];
 const list=plan().list;
 pins=[...new Set(list.map(v=>v[0]))];
 list.forEach(([id],i)=>{
  if(!i)return;
  const coords=roads[list[i-1][0]+'_'+id][2];
  L.polyline(coords,{color:'#fffef5',weight:8,interactive:false,opacity:.97}).addTo(group);
  const r=L.polyline(coords,{weight:4.5,color:'#146357',opacity:.96}).addTo(group);
  r.on('click',()=>openStop(i));routes.push(r);
 });
 pins.forEach(id=>{
  const first=list.findIndex(v=>v[0]===id);
  const numbers=list.flatMap((v,i)=>v[0]===id?[i+1]:[]);
  const name=cityEstimate(first)?'翠湖（估算）':estimates[id]?estimates[id]+'（估算）':places[id].short;
  const caption=cityEstimate(first)&&day===2?'住宿':name;
  const m=L.marker(geo[id],{title:name,keyboard:true,icon:L.divIcon({className:'marker',iconSize:[29,29],iconAnchor:[14,14],html:'<span class="poi">'+numbers.join('/')+'</span><span class="maplabel">'+caption+'</span>'})});
  m.on('click',()=>openStop(id===list[active]?.[0]?active:first));m.addTo(group);markers.push(m);
 });
 fit();selectStop(plan().focus);
}
function gallery(p,long=false){
  if(!p.pics.length){
    const caption=p.id==='wheel'?'仙湖奇迹世界 · 玉溪网':p.id==='yue'?'月亮湾白沙滩 · 携程 YoYo_7F0G4X0Q':'携程景点图';
    return scenery[p.id]?link(sources[p.id],'<img loading="lazy" alt="'+p.short+'" src="'+scenery[p.id]+'"><span>'+caption+' ↗</span>','remote'):'';
  }
  const shared=p.ref===2;
  if(shared&&!long){
    const first=plan().list.find(([id])=>places[id].ref===2);
    if(first&&first[0]!==p.id)return button('data-group="hong"','与'+places[first[0]].short+'共用照片，查看三个地点 ›','sharedLink');
  }
  const images=p.pics.slice(0,long?9:4).map(([n,alt],i)=>button(
    'data-photo="'+p.id+','+i+'" aria-label="放大'+(p.credit?'参考':'原帖')+'图 '+n+' '+alt+'"',
    (p.id==='lan'||p.id==='luTree'?'<small>图 '+n+'</small>':'')+
    '<img loading="lazy" src="'+src(p,n)+'" alt="'+alt+'"><span>'+alt+'</span>','photo'
  )).join('');
  const warning=shared?'<p class="warn">三处冬樱共用照片，具体拍摄点待核实。</p>':'';
  const extra=p.id==='lu'?button('data-tree','横枝机位和笔架山 ›','sharedLink'):'';
  return warning+'<div class="shots" data-album="'+p.id+'">'+images+'</div>'+
    '<div class="imgtitle"><span>'+photoCredit(p)+'</span>'+
    (shared&&!long?button('data-group="hong"','对比三处冬樱 ›','sharedLink'):'')+(long?'':extra)+'</div>';
}
function treeReference(){
  return '<section class="treeRef"><h3>波息湾横枝和笔架山</h3>'+
    '<p>图 1 沿湖找低垂的横枝，镜头从树下朝湖面拍，人站在岸边。图 14 是从笔架山看湖，时间够再走山路。</p>'+
    gallery(treeAlbum,true)+'</section>';
}
function actions(p,more=true){
  const label=isRestaurant(p.id)?'餐厅详情':p.id==='base'?'酒店详情':p.id==='air'?'机场详情':'机位详情';
  const info=more?button('data-detail="'+p.id+'"',label+' ›','more'):
    sources[p.id]?link(sources[p.id],p.id==='jiao'?'旧店资料 ↗':p.id==='ring'?'高德门店 ↗':isRestaurant(p.id)?'门店和菜单 ↗':p.id==='base'?'酒店页面 ↗':'位置来源 ↗','more'):'';
  return '<div class="actions">'+link(nav(p.id),arrow+' 高德地图','go')+button('data-copy="'+p.id+'"','复制地名','soft')+info+'</div>';
}
const estimates={jiao:'小西门',ring:'环城南路口'};
function legTo(i,drive){
  if(!i)return '';
  const prev=plan().list[i-1][0],id=plan().list[i][0];
  const km=roads[prev+'_'+id][0];
  const area=estimates[prev]||estimates[id];
  const route=cityEstimate(i)||cityEstimate(i-1)?'<span>按翠湖估算</span>':
    area?'<span>按'+area+'估算</span>':link(segment(prev,id),'高德路线 ↗');
  const dist=area?'约 '+Math.round(km)+' 公里':km<1?Math.round(km*1000)+' 米':km+' 公里';
  const lunch=prev==='lan'&&id==='mu'
    ?'<div class="break"><b>'+plan().lunch+'　午饭</b><br>'+eatLink('village')+
      '<p>小湾村 75 号。'+plan().lunch.slice(-5)+'–15:20 休息、补妆、换婚纱。</p></div>':'';
  return lunch+'<div class="leg">'+car+'<span>'+(lunch?'从阑珊宿约 ':'')+dist+' · '+drive+' 分钟</span>'+route+'</div>';
}
function walkFromHotel(id){
  const p=places[id];
  return '<div class="walkLeg">从酒店步行约 200 米到园区</div>'+
    '<article class="step" id="walkStop">'+button('data-detail="'+id+'" aria-label="查看摩天轮机位"','4','num')+
    '<div class="timebar"><span class="time">'+p.light+'</span><h3>'+button('data-detail="'+id+'"',p.short)+'</h3></div>'+
    '<p>进园后找能拍全摩天轮的位置，日落前拍剪影。人多就不排队乘坐。</p>'+
    link(nav(id),pin+p.nav,'dest')+gallery(p)+actions(p)+
    '<p class="walkBack">18:30 步行回酒店，19:00 在澄宴中餐厅吃饭。</p></article>';
}
function showStep([id,t,drive,detail,optional],i){
  const p=places[id],estimate=cityEstimate(i);
  const title=estimate?'昆明住处':button('data-detail="'+id+'"',p.short);
  const marker=button('data-zoom="'+i+'" aria-label="在地图上查看'+stopName(i)+'"',i+1,'num');
  const head='<div class="timebar"><span class="time">'+t+'</span><h3>'+title+'</h3>'+
    (optional?'<span class="optional">'+optional+'</span>':'')+'</div>';
  const destination=estimate?'<p class="estimate">地图以翠湖为参照，住宿地址见酒店订单。</p>':
    button('data-zoom="'+i+'" aria-label="地图定位 '+p.nav+'"',pin+p.nav,'dest');
  const photos=estimate?'':p.pics.length===1?
    '<div class="peek">'+button('data-photo="'+id+',0"','<img src="'+src(p,p.pics[0][0])+'" alt="'+p.short+'"><span>'+(p.credit?'':'原帖图 '+p.pics[0][0]+' · ')+p.pics[0][1]+' ↗</span>')+'</div>':gallery(p);
  const meal=day===1&&id==='lu'?button('data-lunch','午饭选项 ›','sharedLink'):'';
  return legTo(i,drive)+'<article class="step" id="stop'+i+'">'+marker+head+'<p>'+detail+'</p>'+meal+destination+photos+(estimate?'':actions(p))+(isRestaurant(id)?switchRestaurantButton():'')+'</article>';
}
const times=['','',departureFlight,''];
function flight(){
  if(day<2)return;
  const v=$('#flight').value;
  $('label[for="flight"]').textContent=day===2?'朋友的航班':'航班起飞时间';
  $('#flightHint').textContent=day===2
    ?'出发提醒按起飞前 4 小时算，含去机场的车程。'
    :'按国内航班预留 4 小时，含还车和接驳。';
  if(day===2){
    $('#intro').textContent=v&&v!==departureFlight
      ?'航班改为 '+v+'，请看地图下的出发提醒。下方行程按 '+departureFlight+' 编排。'
      :'13:20 一起吃午饭，15:00 送机，'+departureFlight+' 起飞。';
  }
  if(!v){$('#limit').textContent='';return}
  const [h,m]=v.split(':').map(Number);
  const t=h*60+m-240;
  const out=(t<0?'前一天 ':'')+String(Math.floor((t+1440)%1440/60)).padStart(2,'0')+':'+String((t+1440)%60).padStart(2,'0');
  if(day===2){
    const shop=places[selectedRestaurant()].short;
    $('#limit').textContent=t>=900
      ?'15:00 从'+shop+'出发，预计 15:40–16:05 到机场。'
      :'最晚 '+out+' 出发去机场。'+(t<830?'跳过市区聚餐，提前出发。':'午饭需要提前或缩短。');
    return;
  }
  const deadline=plans[3]?760:800;
  const caution=t>=deadline?'':t<640?'取消市区拍摄。':'缩短翠湖停留时间。';
  $('#limit').textContent='最晚 '+out+' 出发去机场。'+caution;
}
$('#flight').oninput=e=>{times[day]=e.target.value;flight()};
function render(){
  const p=plan(),d=days[day];
  $('#days').innerHTML=days.map((v,j)=>button('data-day="'+j+'" aria-pressed="'+(day===j)+'" aria-label="'+v.date+' '+v.week+' '+v.name+'"',
    '<b>'+v.date+'</b><span>'+v.week+'</span>',j===day?'on':'')).join('');
  $('#title').textContent=d.name;
  if(day!==2)$('#intro').textContent=p.note;
  $('#plans').innerHTML=d.plans.map((v,i)=>button('data-variant="'+i+'" aria-pressed="'+(i===plans[day])+'"',v.name,i===plans[day]?'on':'')).join('');
  let km=0,lo=0,hi=0;
  p.list.forEach(([id,t,drive],i)=>{
    if(!i)return;
    km+=roads[p.list[i-1][0]+'_'+id][0];
    const [a,b]=drive.split('–').map(Number);
    lo+=a;hi+=b;
  });
  const duration=n=>n>=60?Math.floor(n/60)+'小时'+(n%60?n%60+'分':''):n+'分';
  $('#totals').textContent='约 '+Math.round(km)+' 公里 · '+duration(lo)+'–'+duration(hi);
  $('#mapstops').innerHTML=p.list.map(([id,t],i)=>{
    const start=t.match(/^[0-9]{2}:[0-9]{2}/)?.[0]||(id==='air'?'按航班':t);
    return button('data-stop="'+i+'" aria-label="第'+(i+1)+'站 '+stopName(i)+' '+start+'"',
      '<span>'+start+'</span><b>'+stopName(i).replace('阑珊宿花园','阑珊宿').replace(' · 波息湾','').replace('酒店','').replace('MU · ','')+'</b>');
  }).join('');
  if(p.walk)$('#mapstops').insertAdjacentHTML('beforeend',button('data-walk aria-label="17:30 步行去摩天轮"','<span>17:30</span><b>摩天轮</b>'));
  $('#timeline').innerHTML=p.list.map(showStep).join('')+(p.walk?walkFromHotel(p.walk):'');
  $('#meals').innerHTML=mealPlan();
  $$('.fold').forEach(el=>el.open=false);
  $('.timer').hidden=day<2;
  $('#flight').value=times[day];flight();
  const extra=addOns[day][plans[day]];
  $('#options small').textContent=extra.length+' 处';
  $('#extra').innerHTML=extra.map(id=>button('data-detail="'+id+'"',places[id].short)).join('');
  $('#next').textContent=day===3?'查看全部机位 ↓':days[day+1].date+'　'+days[day+1].name+'　›';
  plot();
}
function openPlace(id,compare=false){
  const scene=scenes.find(g=>g.ids.includes(id));
  const back=compare&&scene?button('data-group="'+scene.cover+'"','‹ 返回'+scene.title,'backGroup'):'';
  $('#detailTitle').textContent=isRestaurant(id)?'餐厅详情':id==='base'?'住宿':id==='air'?'机场':'机位详情';
  const p=places[id],item=(t,v)=>v?'<div class="info"><b>'+t+'</b><p>'+v+'</p></div>':'';
  const when=days.flatMap((d,i)=>d.plans.flatMap((v,j)=>{
    if(v.walk===id)return [button('data-jump="'+i+','+j+',walk"',d.date+' · '+v.name,'soft')];
    const stop=v.list.findIndex(([key],k)=>key===id && !(id==='cui'&&(i===2||k===0)));
    if(stop<0)return [];
    return [button('data-jump="'+i+','+j+','+stop+'"',d.date+' · '+v.name,'soft')];
  }));
  $('#detailBody').innerHTML=back+'<small>'+p.region+'</small><h2>'+p.short+'</h2>'+
    '<p class="detailTime">'+(id==='air'?'':isRestaurant(id)?'昆明午饭　':id==='base'?'看晚霞　':'建议拍摄　')+p.light+'</p>'+
    '<div class="dest">'+pin+p.nav+'</div>'+actions(p,false)+
    item(id==='air'?'接送与租车':id==='base'||isRestaurant(id)?'地址':'怎么走',p.walk)+
    gallery(p,true)+item(isRestaurant(id)?'可以点': '拍什么',p.shot)+item(id==='base'?'入住日期':'备注',p.tip)+
    (id==='lu'?treeReference():'')+
    (when.length?'<b>相关行程</b><div class="actions">'+when.join('')+'</div>':'');
  revealDetail();
}
function photo(shift=0){
 const p=album;frame=(frame+shift+p.pics.length)%p.pics.length;
 const [n,txt]=p.pics[frame];$('#pic').innerHTML='<img src="'+src(p,n)+'" alt="'+txt+'">';
 $('#caption').innerHTML=(p.credit?'':'图 '+n+'　')+txt+(p.ref===2?'（地点待核实）':'')+'<div>'+photoCredit(p)+'</div>';
 $('#prevPhoto').disabled=$('#nextPhoto').disabled=p.pics.length<2;
 if(!$('#viewer').open)$('#viewer').showModal();
}
$('#prevPhoto').onclick=()=>photo(-1);$('#nextPhoto').onclick=()=>photo(1);
$('#viewer').onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight')photo(e.key==='ArrowLeft'?-1:1)};
let touchX;$('#pic').ontouchstart=e=>touchX=e.touches[0].clientX;$('#pic').ontouchend=e=>{const dx=e.changedTouches[0].clientX-touchX;if(Math.abs(dx)>42)photo(dx>0?-1:1)};
function atlas(i){
 const filters=['全部','抚仙湖','昆明'];
 const matches=j=>scenes.filter(g=>!j||g.area===filters[j]);
 $('#filters').innerHTML=filters.map((t,j)=>button('data-filter="'+j+'" aria-pressed="'+(j===i)+'"',t+' '+matches(j).length+' 组',j===i?'on':'')).join('');
 $('#grid').innerHTML=matches(i).map(g=>{
   const p=places[g.cover],single=g.ids.length===1;
   const image=scenery[p.id]||src(p,p.pics[0][0]);
   const attr=single?'data-detail="'+p.id+'"':'data-group="'+g.cover+'"';
   const badge=g.area+(g.shared?' · 共用参考图':'');
   const line=single?p.light:'对比 '+g.ids.length+' 处';
   return button(attr,'<div class="cover '+(scenery[p.id]?'plain':'')+'"><img loading="lazy" src="'+image+'" alt="'+(g.shared?'同篇冬樱示意，地点未逐图确认':p.short)+'"><em>'+badge+'</em></div>'+
    '<b>'+g.title+'</b><span class="places">'+g.hint+'</span><span class="tileLink">'+line+' <i aria-hidden="true">›</i></span>','tile');
 }).join('');
 $('#windowNote').hidden=i===2;
 $('#windowNote').innerHTML='<div><small>地点待核实</small><b>隔河附近 · 湖景窗座</b><p>原帖未提供店名和坐标，未列入行程。</p></div>'+link(orig(6),'看 Sucy_ 原图 ↗','soft');
}
function compareGroup(cover){
 const g=scenes.find(s=>s.cover===cover);
 const rows=g.ids.map(id=>{
   const p=places[id];
   const thumb=g.shared?'':('<img src="'+(scenery[id]||src(p,p.pics[0][0]))+'" alt="'+p.short+'">');
   const action=button('data-pick="'+id+'" aria-label="'+p.short+'导航与详情"','导航与详情 ›','compareLink');
   return '<div class="choice">'+thumb+'<div><b>'+p.short+'</b><span>'+p.light+'</span><p>'+contrasts[id]+'</p></div>'+action+'</div>';
 }).join('');
 $('#detail .dhead strong').textContent='机位对比';
 $('#detailBody').innerHTML='<small>'+g.area+' · '+g.ids.length+' 处</small><h2>'+g.title+'</h2><div class="choices">'+rows+'</div>'+(g.shared?gallery(places[g.cover],true):'');
 revealDetail();
}
function revealDetail(){
 const modal=$('#detail');
 if(!modal.open)modal.showModal();
 else modal.querySelector('.close').focus({preventScroll:true});
 modal.scrollTop=0;
}
function nearby(keyword,city='昆明市'){
 return 'https://uri.amap.com/search?keyword='+encodeURIComponent(keyword)+'&city='+encodeURIComponent(city)+'&view=map&src=yunnan-photo&callnative=1';
}
// 店名用于高德搜索。只知道品类、尚未选分店时，不设置确定的到店导航。
const dining={
  cheng:['澄宴中餐厅','宝麗湾酒店内。看完日落再回去，先问收餐时间。','抚仙湖宝麗湾酒店 澄宴中餐厅'],
  village:['同尘院全湖景餐厅（小湾店）','小湾村 75 号。铜锅洋芋饭要问当天有没有。'],
  mu:['MU · 目咖啡','小湾村豹子洞。拍婚纱前先问收费和换衣地点。','MU·目咖啡'],
  beef:['菜市场三帽牛肉米线','澄江，店名和摊位待核实。原帖写三帽 19 元、红烧 9 元。',null],
  lotus:['荷花小院土菜馆','南岸路居镇洪家营路口。洋芋饭、白斩鸡、炒黄鳝。只在走南岸时考虑。','路居镇 荷花小院土菜馆'],
  sunset:['阑珊咖啡','店址待核实，和阑珊宿花园分开记。',null],
  yin:[places.yin.nav,places.yin.walk+'土鸡汤米干、'+places.yin.shot+'。'],
  ai:[places.ai.nav,places.ai.walk+places.ai.shot+'。'],
  bbq:['会丰烧烤','烤肉、小块烤豆腐。分店还没选。','会丰烧烤'],
  mushroom:['野生菌火锅','群里分享的店在大理。昆明的菌哥火锅是另查的备选。',null],
  jiao:[places.jiao.nav,places.jiao.shot+'。旧址在东风西路 221 号，地址和元旦午市待确认。'],
  kong:['孔大麻麻鸡（南亚店）','滇池路南亚风情园。麻麻鸡、木姜子洋芋、鸡汤米干。截图标 07:30–13:00，约 19 元/人。'],
  zozo:['ZozoLab 咖啡','普罗旺斯、面包 Dirty。店名来自饮品卡，地址待核实。',null]
};
const lakeFood=['cheng','village','mu','beef','lotus','sunset'];
const cityFood=['yin','ai','bbq','mushroom','jiao','kong','zozo'];
function eatLink(id){
  const [name,,query=name]=dining[id];
  if(!query)return '<b>'+name+'</b>';
  const city=id==='lotus'?'玉溪市':lakeFood.includes(id)?'澄江市':'昆明市';
  return link(nearby(query,city),name+(id==='bbq'?' · 搜分店':'')+' ↗');
}
// 只标能从原资料追溯的出处。就近搜店和额外查到的店不计入原来的 13 条。
const foodSource={
  cheng:'旧攻略 · 酒店内备选', village:'旧攻略 · 小湾村午饭', mu:'旧攻略 · 小红书',
  beef:'旧攻略 · 群友分享', lotus:'旧攻略 · 小红书', sunset:'旧攻略',
  yin:'餐厅截图', ai:'旧攻略', bbq:'旧攻略 · 群友分享', mushroom:'旧攻略 · 群友分享',
  jiao:'餐厅截图', kong:'餐厅截图', zozo:'旧攻略 · 饮品卡'
};
function mealPlan(all=false){
  const filters=button('data-menu="day" aria-pressed="'+!all+'"',days[day].date,all?'':'on')+
    button('data-menu="all" aria-pressed="'+all+'"','全部记录 '+Object.keys(dining).length,all?'on':'');
  const row=(name,source,detail='',id='')=>'<div class="eat"'+(id?' data-eat="'+id+'"':'')+'>'+
    '<div class="eatName">'+name+'<small>'+source+'</small></div>'+(detail?'<p>'+detail+'</p>':'')+'</div>';
  const section=(label,html)=>'<section class="meal"><h4>'+label+'</h4>'+html+'</section>';
  const group=(label,...ids)=>section(label,ids.map(id=>{
    const more=isRestaurant(id)?link(sources[id],id==='jiao'?'旧店资料 ↗':'菜单 ↗'):id==='lotus'?link(orig(7),'原帖 ↗'):id==='mu'?link(orig(4),'原帖 ↗'):
      id==='village'?link('https://you.ctrip.com/food/0/78512961.html','菜单 ↗'):
      id==='cheng'?link('https://www.trip.com/restaurant/china/chengjiang/detail/restaurant-151787533/','店址 ↗'):'';
    return row(eatLink(id),foodSource[id],dining[id][1]+(more?' '+more:''),id);
  }).join(''));
  const luchong=time=>section(time+'　午饭',
    row(link(nearby('禄充风景区 洋芋饭','澄江市'),'禄充 · 洋芋饭 ↗'),'旧攻略 · 未选店')+
    row(link(nearby('禄充 蓝海饭店','澄江市'),'蓝海饭店 ↗'),'另查的备选','禄充景区榕树湾 3 号。先问 14 点后还有没有铜锅饭。 '+
      link('https://gs.ctrip.com/html5/you/foods/fooddetail/2171/16376602.html','携程 ↗')));
  let rows;
  if(all){
    rows='<p class="foodNote">旧攻略 10 条，餐厅截图 3 家。</p>'+
      group('抚仙湖',...lakeFood)+group('昆明',...cityFood);
  }else if(day===0){
    const id=selectedRestaurant();
    const time=places[id].light+'　昆明午饭';
    const lunch=id==='jiao'?group(time,id):id==='ring'
      ?section(time,row(link(sources.ring,places.ring.nav+' ↗'),'同品牌 · 另查','佴家湾路 468 号，百富琪对面。元旦午市与米干供应待确认。'))
      :section(time,row(link(nav('jun'),places.jun.nav+' ↗'),'另查的店',places.jun.walk+places.jun.tip+' '+link(sources.jun,'菜单 ↗')));
    rows=lunch+switchRestaurantButton(true)+group('19:00　抚仙湖晚饭','cheng');
  }else if(day===1){
    if(plan().lunch){
      const start=plan().list.find(([id])=>id==='lan')[1].slice(0,5);
      rows=section(start+'　咖啡',row(button('data-detail="lan"','阑珊宿花园 ›','sharedLink'),'小红书',link(orig(8),'原帖 ↗')))+
        group(plan().lunch+'　午饭','village')+group('15:30　咖啡','mu')+group('19:00　晚饭','cheng');
    }else{
      rows=luchong('12:40')+group('18:30　晚饭','cheng');
    }
  }else if(day===2){
    rows=group(places[selectedRestaurant()].light+'　送机前一起吃午饭',selectedRestaurant())+
      group('午饭备选',otherRestaurant())+switchRestaurantButton()+
      group('留昆明的人可选 · 宵夜','bbq');
  }else{
    rows=days[0].plans[0].list.some(([id])=>id==='jiao'||id==='ring')
      ?section('11:20　午饭',row(link(nearby('翠湖公园南门 餐厅','昆明市'),'翠湖南门附近 ↗'),'未选店'))
      :group('11:20　午饭 · 小西门','jiao');
    rows+=group('住在滇池路附近再选','kong')+group('咖啡备选','zozo');
  }
  return '<div class="foodtabs" role="group" aria-label="餐厅范围">'+filters+'</div>'+rows;
}
const routeSuffix=(p,i)=>p.suffix??(i?'-b':'');
function switchDay(i,j,write=true){
 day=i;if(j!==undefined)plans[i]=j;render();
 if(write)history.replaceState(null,'','#day'+(i+1)+routeSuffix(plan(),plans[i]));
 window.scrollTo(0,0);
}
function deep(){
 const m=location.hash.match(/^#day([1-4])(-[bcd])?$/);
 if(!m)return render();
 const i=Number(m[1])-1;
 const j=days[i].plans.findIndex((p,n)=>routeSuffix(p,n)===(m[2]||''));
 switchDay(i,Math.max(j,0),false);
}
function showSection(hash){
  if(!['#atlas','#notes','#credits','#food'].includes(hash))return;
  if(hash==='#atlas')atlas(0);
  const section=$(hash);
  section.open=true;
  section.scrollIntoView({block:'start'});
  section.querySelector('summary').focus({preventScroll:true});
}
// 页内查看机位或原帖时保留当前日期和路线链接。
$$('nav a,footer a').forEach(a=>a.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(a.hash==='#route')window.scrollTo(0,0);
  else showSection(a.hash);
}));
window.onhashchange=()=>{
  if(location.hash.startsWith('#day'))deep();
  else showSection(location.hash);
};
$('#overview').onclick=fit;
$('#next').onclick=()=>{if(day<3)switchDay(day+1);else showSection('#atlas')};
function showWalk(){
  selectStop(plan().list.length-1);
  $$('#mapstops button,.step').forEach(el=>el.classList.toggle('sel',el.hasAttribute('data-walk')||el.id==='walkStop'));
  $('#walkStop').scrollIntoView({block:'center'});
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.classList.contains('close'))return b.closest('dialog').close();
 if(d.day!=null)return switchDay(+d.day);
 if(d.variant!=null)return switchDay(day,+d.variant);
 if(d.walk!=null)return showWalk();
 if(d.jump){
   const [i,j,idx]=d.jump.split(',');
   $('#detail').close();switchDay(+i,+j);
   if(idx==='walk')return showWalk();
   selectStop(+idx);$('#stop'+idx).scrollIntoView({block:'center'});return;
 }
 if(d.zoom!=null)return selectStop(+d.zoom,true);
 if(d.stop!=null){selectStop(+d.stop);$('#stop'+d.stop).scrollIntoView({block:'center'});return}
 if(d.restaurant)return changeRestaurant(b,d.restaurant);
 if(d.lunch!=null){
   $('#meals').innerHTML=mealPlan();
   showSection('#food');
   return;
 }
 if(d.menu){
   $('#meals').innerHTML=mealPlan(d.menu==='all');
   $('#meals [aria-pressed="true"]').focus({preventScroll:true});
   return;
 }
 if(d.filter!=null)return atlas(+d.filter);
 if(d.tree!=null){openPlace('lu');$('#detailBody .treeRef').scrollIntoView({block:'start'});return}
 if(d.group)return compareGroup(d.group);
 if(d.pick)return openPlace(d.pick,true);
 if(d.detail){let i=plan().list.findIndex((v,j)=>v[0]===d.detail&&!cityEstimate(j));if(i>=0)selectStop(i);openPlace(d.detail);return}
 if(d.photo){let [id,n]=d.photo.split(',');album=id===treeAlbum.id?treeAlbum:places[id];frame=+n;photo();return}
 if(d.copy){const v=places[d.copy];try{await navigator.clipboard.writeText(near(v.id)+' '+v.nav);b.textContent='已复制';setTimeout(()=>b.textContent='复制地名',1800)}catch{window.prompt('请复制导航地名',near(v.id)+' '+v.nav)}}
});
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
$('#links').innerHTML=refs.flatMap((r,id)=>r?[id]:[]).map((id,i)=>link(orig(id),'<small>0'+(i+1)+'</small><b>'+refs[id][0]+'</b><span class="noteName">'+refs[id][1]+'</span><span>↗</span>','linkrow')).join('');
$('#atlas small').textContent=scenes.length+' 组 · '+new Set(scenes.flatMap(g=>g.ids)).size+' 处';
$('#notes small').textContent=refs.filter(Boolean).length+' 篇';
atlas(0);deep();showSection(location.hash);
let lastWidth=innerWidth;window.addEventListener('resize',()=>{if(innerWidth!==lastWidth){lastWidth=innerWidth;requestAnimationFrame(fit)}});
