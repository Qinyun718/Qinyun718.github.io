const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el=(name,attrs='',html='')=>'<'+name+' '+attrs+'>'+html+'</'+name+'>';
const link=(url,label,cl='')=>el('a','href="'+url+'" target="_blank" rel="noopener noreferrer" class="'+cl+'"',label);
const button=(attrs,label,cl='')=>el('button',attrs+' class="'+cl+'"',label);
const pin='<svg width="15" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const car='<svg width="17" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M3 17h18v-6l-3-7H6l-3 7v6Zm0-6h18M6 14h2m8 0h2M5 17v3m14-3v3"/></svg>';
const arrow='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m21 3-8 18-2-8-8-2Z"/></svg>';
const orig=i=>'https://www.xiaohongshu.com/explore/'+refs[i][2];
const near=id=>['lu','yue','s','hong','lan','mu','base','ying','fuwan'].includes(id)?'澄江市':'昆明市';
const nav=id=>nearby(id==='yi'?'沐春园':id==='s'?'益湖嘉里农家乐':places[id].nav,near(id));
const segment=(a,b)=>'https://uri.amap.com/navigation?from='+gcj[a].join(',')+','+encodeURIComponent(places[a].short)+'&to='+gcj[b].join(',')+','+encodeURIComponent(places[b].short)+'&mode=car&policy=0&coordinate=gaode&src=yunnan-photo&callnative=1';
const src=(p,n)=>p.hotelPhotos?p.hotelPhotos[n-1]:'ref/'+p.ref+'-'+n+'.jpg';
document.addEventListener('error',e=>{
 const img=e.target;
 if(img.tagName!=='IMG'||!img.src.includes('c-ctrip.com'))return;
 img.hidden=true;
 if(img.closest('.photo'))img.closest('.photo').hidden=true;
 if(img.closest('#pic'))$('#pic').textContent='图片未加载，可点下方链接查看。';},true);
const addOns=[[['fuwan','yue','lao'],['lu','yue']],[['s','yue','ying','fuwan'],['lan','mu']],[['chun','central','shuang','hai'],['yi','yang']],[['news','yang','hai'],['cui','hai']]];
let day=0,plans=[0,0,0,0],active=0,album,frame,markers=[],routes=[],pins=[],dd=0;
const plan=()=>days[day].plans[plans[day]];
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
 map.fitBounds(L.latLngBounds(all),{padding:[viewport.x<420?32:55,viewport.y<365?33:46],maxZoom:14,animate:false});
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
  const name=cityEstimate(first)?'翠湖（估算）':places[id].short;
  const m=L.marker(geo[id],{title:name,keyboard:true,icon:L.divIcon({className:'marker',iconSize:[29,29],iconAnchor:[14,14],html:'<span class="poi">'+numbers.join('/')+'</span><span class="maplabel">'+name+'</span>'})});
  m.on('click',()=>openStop(id===list[active]?.[0]?active:first));m.addTo(group);markers.push(m);
 });
 fit();selectStop(plan().focus);
}
function gallery(p,long=false){
  if(!p.pics.length){
    return scenery[p.id]?link(sources[p.id],'<img loading="lazy" alt="'+p.short+'" src="'+scenery[p.id]+'"><span>携程景点图 ↗</span>','remote'):'';
  }
  const shared=p.ref===2;
  if(shared&&!long){
    const first=plan().list.find(([id])=>places[id].ref===2);
    if(first&&first[0]!==p.id)return button('data-group="hong"','与'+places[first[0]].short+'共用照片，查看三个地点 ›','sharedLink');
  }
  const images=p.pics.slice(0,long?9:4).map(([n,alt],i)=>button(
    'data-photo="'+p.id+','+i+'" aria-label="放大'+(p.hotelPhotos?'携程':'原帖')+'图 '+n+' '+alt+'"',
    '<img loading="lazy" src="'+src(p,n)+'" alt="'+alt+'"><span>'+alt+'</span>','photo'
  )).join('');
  const warning=shared?'<p class="warn">三处冬樱共用照片，具体拍摄点待核实。</p>':'';
  const credit=p.hotelPhotos
    ?link(sources[p.id],'携程实景图 ↗')+link(orig(p.ref),'《'+refs[p.ref][1]+'》图 1–4 ↗')
    :link(orig(p.ref),refs[p.ref][0]+' · 原帖 ↗');
  return warning+'<div class="shots">'+images+'</div>'+
    '<div class="imgtitle">'+credit+
    (shared&&!long?button('data-group="hong"','对比三处冬樱 ›','sharedLink'):'')+'</div>';
}
function actions(p,more=true){
  const label=p.id==='base'?'酒店详情':p.id==='air'?'机场详情':'机位详情';
  const info=more?button('data-detail="'+p.id+'"',label+' ›','more'):
    sources[p.id]?link(sources[p.id],p.id==='base'?'酒店页面 ↗':'位置来源 ↗','more'):'';
  return '<div class="actions">'+link(nav(p.id),arrow+' 高德地图','go')+button('data-copy="'+p.id+'"','复制地名','soft')+info+'</div>';
}
function legTo(i,drive){
  if(!i)return '';
  const prev=plan().list[i-1][0],id=plan().list[i][0];
  const km=roads[prev+'_'+id][0];
  const route=cityEstimate(i)||cityEstimate(i-1)?'<span>按翠湖估算</span>':link(segment(prev,id),'高德路线 ↗');
  const dist=km<1?Math.round(km*1000)+' 米':km+' 公里';
  const lunch=prev==='lan'&&id==='mu'
    ?'<div class="break"><b>12:15　午饭</b>　'+villageLunch()+'<p>小湾村 75 号，饭后休息到 15:15。</p></div>':'';
  return lunch+'<div class="leg">'+car+'<span>'+(lunch?'从阑珊宿约 ':'')+dist+' · '+drive+' 分钟</span>'+route+'</div>';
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
    '<div class="peek">'+button('data-photo="'+id+',0"','<img src="'+src(p,p.pics[0][0])+'" alt="'+p.short+'"><span>原帖图 '+p.pics[0][0]+' · '+p.pics[0][1]+' ↗</span>')+'</div>':gallery(p);
  return legTo(i,drive)+'<article class="step" id="stop'+i+'">'+marker+head+'<p>'+detail+'</p>'+destination+photos+(estimate?'':actions(p))+'</article>';
}
const times=['','','19:00',''];
function flight(){
  if(day<2)return;
  const v=$('#flight').value;
  const wetland=day===2&&plans[day]===1;
  const minutes=wetland?255:240;
  $('#flightHint').textContent=(day===2&&v==='19:00'?'19:00 为预估。':'')+
    '按国内航班预留 '+(wetland?'4 小时 15 分钟':'4 小时')+'，含还车和接驳。';
  if(!v){$('#limit').textContent='';return}
  const [h,m]=v.split(':').map(Number);
  const t=h*60+m-minutes;
  const out=(t<0?'前一天 ':'')+String(Math.floor((t+1440)%1440/60)).padStart(2,'0')+':'+String((t+1440)%60).padStart(2,'0');
  const deadline=day===2?(wetland?870:885):(plans[3]?760:800);
  const caution=t>=deadline?'':day===2?(wetland?'缩短湿地停留时间。':'跳过羊甫头。'):t<640?'取消市区拍摄。':'缩短翠湖停留时间。';
  $('#limit').textContent='建议最晚 '+out+' 出发去机场。'+caution;
}
$('#flight').oninput=e=>{times[day]=e.target.value;flight()};
function render(){
  const p=plan(),d=days[day];
  $('#days').innerHTML=days.map((v,j)=>button('data-day="'+j+'" aria-pressed="'+(day===j)+'" aria-label="'+v.date+' '+v.week+' '+v.name+'"',
    '<b>'+v.date+'</b><span>'+v.week+'</span>',j===day?'on':'')).join('');
  $('#title').textContent=d.name;
  $('#intro').textContent=p.note;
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
    const start=t.match(/^[0-9]{2}:[0-9]{2}/)?.[0]||'按航班';
    return button('data-stop="'+i+'" aria-label="第'+(i+1)+'站 '+stopName(i)+' '+start+'"',
      '<span>'+start+'</span><b>'+stopName(i).replace(' · 波息湾','').replace('酒店','').replace('MU · ','')+'</b>');
  }).join('');
  $('#timeline').innerHTML=p.list.map(showStep).join('');
  $('#meals').innerHTML=mealPlan();
  $('#food summary').textContent=day===3?'午饭':'午饭和晚饭';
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
  $('#detailTitle').textContent=id==='base'?'住宿':id==='air'?'机场':'机位详情';
  const p=places[id],item=(t,v)=>v?'<div class="info"><b>'+t+'</b><p>'+v+'</p></div>':'';
  const when=days.flatMap((d,i)=>d.plans.flatMap((v,j)=>{
    const stop=v.list.findIndex(([key],k)=>key===id && !(id==='cui'&&(i===2||k===0)));
    if(stop<0)return [];
    return [button('data-jump="'+i+','+j+','+stop+'"',d.date+' · '+v.name,'soft')];
  }));
  $('#detailBody').innerHTML=back+'<small>'+p.region+'</small><h2>'+p.short+'</h2>'+
    '<p class="detailTime">'+(id==='air'?'':id==='base'?'看晚霞　':'建议拍摄　')+p.light+'</p>'+
    '<div class="dest">'+pin+p.nav+'</div>'+actions(p,false)+
    item(id==='air'?'接送与租车':id==='base'?'地址':'怎么走',p.walk)+
    gallery(p,true)+item('拍什么',p.shot)+item(id==='base'?'入住日期':'备注',p.tip)+
    (when.length?'<b>相关行程</b><div class="actions">'+when.join('')+'</div>':'');
  revealDetail();
}
function photo(shift=0){
 const p=album;frame=(frame+shift+p.pics.length)%p.pics.length;
 const [n,txt]=p.pics[frame];$('#pic').innerHTML='<img src="'+src(p,n)+'" alt="'+txt+'">';
 const source=p.hotelPhotos?link(sources[p.id],'携程实景图 ↗'):link(orig(p.ref),refs[p.ref][0]+' · 查看原帖 ↗');
 $('#caption').innerHTML=(p.hotelPhotos?'':'图 '+n+'　')+txt+(p.ref===2?'（地点待核实）':'')+source;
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
function villageLunch(){
  return link(nearby('同尘院全湖景餐厅 小湾店','澄江市'),'同尘院全湖景餐厅（小湾店）↗');
}
function mealPlan(){
  const alt=plans[day]===1;
  const at=(keyword,name,city)=>link(nearby(keyword,city),name+' ↗');
  const hotel=at('抚仙湖宝麗湾酒店 澄宴中餐厅','宝麗湾酒店 · 澄宴中餐厅','澄江市');
  const meals=[];
  const lunch=(time,text)=>meals.push(['午饭',time,text]);
  const dinner=(time,text)=>meals.push(['晚饭',time,text]);
  if(day===0){
    lunch('12:15–13:15','长水机场');
    dinner('18:30 后',hotel);
  }else if(day===1){
    if(!alt)lunch('12:15–13:30',villageLunch()+'，小湾村 75 号');
    else lunch('12:40–14:00',at('禄充风景区 铜锅洋芋饭','禄充附近的铜锅洋芋饭','澄江市'));
    dinner(alt?'18:00 后':'19:00 后',hotel);
  }else if(day===2){
    if(alt)lunch('11:55–13:00',at('海洪湿地公园 餐厅','海洪湿地附近'));
    else lunch('12:15–13:35',at('呈贡 沐春园 餐厅','沐春园附近'));
    dinner('送机后','昆明住处附近');
  }else lunch(alt?'11:20–12:40':'11:20–13:20',at('翠湖公园南门 餐厅','翠湖南门附近'));
  const entries=meals.map(([label,time,t])=>'<div class="meal"><b>'+label+'</b><span>'+time+'</span><span>'+t+'</span></div>').join('');
  const south=day<2?'<details><summary>南岸备选 · 荷花小院土菜馆</summary><p>玉溪市江川区路居镇洪家营路口。洋芋饭、白斩鸡、炒黄鳝。离北岸酒店较远，走南岸时再去。</p><div class="sources">'+at('路居镇 荷花小院土菜馆','高德搜店','玉溪市')+link(orig(7),'又一村原帖 ↗')+link('https://yuxi.jiwu.com/loupan/191190.html','地址参考 ↗')+'</div></details>':'';
  const more=day<2?'<div class="sources">'+(day===1&&!alt?link('https://you.ctrip.com/food/0/78512961.html','小湾店菜单 ↗'):'')+link('https://www.trip.com/restaurant/china/chengjiang/detail/restaurant-151787533/','澄宴地址 ↗')+'</div>':'';
  return entries+more+south;
}
function switchDay(i,j,write=true){
 day=i;if(j!==undefined)plans[i]=j;render();
 if(write)history.replaceState(null,'','#day'+(i+1)+(plans[i]?'-b':''));
 window.scrollTo(0,0);
}
function deep(){
 const m=location.hash.match(/^#day([1-4])(-b)?$/);
 if(m)switchDay(+m[1]-1,m[2]?1:0,false);else render()
}
function showSection(hash){
  if(!['#atlas','#notes','#credits'].includes(hash))return;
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
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.classList.contains('close'))return b.closest('dialog').close();
 if(d.day!=null)return switchDay(+d.day);
 if(d.variant!=null)return switchDay(day,+d.variant);
 if(d.jump){let [i,j,idx]=d.jump.split(',').map(Number);$('#detail').close();switchDay(+i,+j);selectStop(idx);$('#stop'+idx).scrollIntoView({block:'center'});return}
 if(d.zoom!=null)return selectStop(+d.zoom,true);
 if(d.stop!=null){selectStop(+d.stop);$('#stop'+d.stop).scrollIntoView({block:'center'});return}
 if(d.filter!=null)return atlas(+d.filter);
 if(d.group)return compareGroup(d.group);
 if(d.pick)return openPlace(d.pick,true);
 if(d.detail){let i=plan().list.findIndex((v,j)=>v[0]===d.detail&&!cityEstimate(j));if(i>=0)selectStop(i);openPlace(d.detail);return}
 if(d.photo){let [id,n]=d.photo.split(',');album=places[id];frame=+n;photo();return}
 if(d.copy){const v=places[d.copy];try{await navigator.clipboard.writeText(near(v.id)+' '+v.nav);b.textContent='已复制';setTimeout(()=>b.textContent='复制地名',1800)}catch{window.prompt('请复制导航地名',near(v.id)+' '+v.nav)}}
});
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
$('#links').innerHTML=refs.flatMap((r,id)=>r?[id]:[]).map((id,i)=>link(orig(id),'<small>0'+(i+1)+'</small><b>'+refs[id][0]+'</b><span class="noteName">'+refs[id][1]+'</span><span>↗</span>','linkrow')).join('');
$('#atlas small').textContent=scenes.length+' 组 · '+new Set(scenes.flatMap(g=>g.ids)).size+' 处';
$('#notes small').textContent=refs.filter(Boolean).length+' 篇';
atlas(0);deep();showSection(location.hash);
let lastWidth=innerWidth;window.addEventListener('resize',()=>{if(innerWidth!==lastWidth){lastWidth=innerWidth;requestAnimationFrame(fit)}});
