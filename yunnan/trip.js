const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el=(name,attrs='',html='')=>'<'+name+' '+attrs+'>'+html+'</'+name+'>';
const link=(url,label,cl='')=>el('a','href="'+url+'" target="_blank" rel="noopener noreferrer" class="'+cl+'"',label);
const button=(attrs,label,cl='')=>el('button',attrs+' class="'+cl+'"',label);
const pin='<svg width="15" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const car='<svg width="17" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M3 17h18v-6l-3-7H6l-3 7v6Zm0-6h18M6 14h2m8 0h2M5 17v3m14-3v3"/></svg>';
const arrow='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m21 3-8 18-2-8-8-2Z"/></svg>';
const orig=i=>'https://www.xiaohongshu.com/explore/'+refs[i][2];
const near=id=>['lu','yue','s','hong','mu','base','ying','fuwan'].includes(id)?'澄江市':'昆明市';
const nav=id=>nearby(id==='yi'?'沐春园':id==='s'?'益湖嘉里农家乐':places[id].nav,near(id));
const segment=(a,b)=>'https://uri.amap.com/navigation?from='+gcj[a].join(',')+','+encodeURIComponent(places[a].short)+'&to='+gcj[b].join(',')+','+encodeURIComponent(places[b].short)+'&mode=car&policy=0&coordinate=gaode&src=yunnan-photo&callnative=1';
const src=(p,n)=>'ref/'+p.ref+'-'+n+'.jpg';
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&e.target.src.includes('c-ctrip.com'))e.target.hidden=true},true);
const addOns=[[['fuwan','yue','lao'],['lu','yue']],[['yue','ying','fuwan'],['s','mu']],[['chun','central','shuang','hai'],['yi','yang']],[['news','yang','hai'],['cui','hai']]];
let day=0,plans=[0,0,0,0],active=0,album,frame,markers=[],routes=[],pins=[],dd=0;
const plan=()=>days[day].plans[plans[day]];
const displayDay=()=>days[day].date.replace('01.0','1 月 ')+' 日';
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
 details.onerror=()=>{$('#tileNotice').hidden=false;$('#tileNotice').textContent='当前显示主要道路和湖岸线，查看小路请点高德路线。'};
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
 if(move){map.setView(geo[id],Math.max(map.getZoom(),13),{animate:false});if(innerWidth<=775)$('#map').scrollIntoView({block:'center'});}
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
  r.on('click',()=>{selectStop(i);openPlace(id)});routes.push(r);
 });
 pins.forEach(id=>{
  const first=list.findIndex(v=>v[0]===id);
  const numbers=list.flatMap((v,i)=>v[0]===id?[i+1]:[]);
  const m=L.marker(geo[id],{title:places[id].short,keyboard:true,icon:L.divIcon({className:'marker',iconSize:[29,29],iconAnchor:[14,14],html:'<span class="poi">'+numbers[0]+'</span><span class="maplabel">'+places[id].short+(numbers.length>1?' · 返':'')+'</span>'})});
  m.on('click',()=>{selectStop(first);openPlace(id)});m.addTo(group);markers.push(m);
 });
 fit();selectStop(plan().focus);
}
function gallery(p,long=false){
 if(!p.pics.length)return scenery[p.id]?link(sources[p.id],'<img loading="lazy" alt="'+p.short+' · 携程景点图" src="'+scenery[p.id]+'"><span>携程 · '+p.short+'实景 ↗</span>','remote'):'';
 const shared=p.ref===2;
 if(shared&&!long){
   const first=plan().list.find(([id])=>places[id].ref===2);
   if(first&&first[0]!==p.id)return button('data-group="hong"','与'+places[first[0]].short+'共用参考图 · 对比三处 ›','sharedLink');
 }
 const images=p.pics.slice(0,long?9:4).map(([n,alt],i)=>button('data-photo="'+p.id+','+i+'" aria-label="放大图 '+n+' '+alt+'"','<img src="'+src(p,n)+'" alt="'+alt+'"><span>图 '+n+'</span>','photo')).join('');
 return (shared?'<div class="warn">红沙滩、S 湾、抚海湾共用这组图，照片与地点尚未逐一核实。</div>':'')+'<div class="shots '+(p.pics.length===1?'single':'')+'">'+images+'</div><div class="imgtitle"><span>'+refs[p.ref][0]+' · '+(shared?'同篇参考':p.pics.length+' 张选图')+'</span>'+link(orig(p.ref),'小红书原帖 ↗')+'</div>'+(shared&&!long?button('data-group="hong"','比较红沙滩、S 湾和抚海湾 ›','sharedLink'):'');
}
function actions(p,more=true){
 return '<div class="actions">'+link(nav(p.id),arrow+' 高德找点','go')+button('data-copy="'+p.id+'"','复制地名','soft')+(more?button('data-detail="'+p.id+'"',p.id==='base'?'酒店详情 ›':p.id==='air'?'抵离详情 ›':'机位详情 ›','more'):sources[p.id]?link(sources[p.id],p.ref?'定位依据 ↗':'地点与实景 ↗','more'):'')+'</div>';
}
function showStep(v,i){
 const [id,t,drive,action,detail]=v,p=places[id];
 let leg='';
 if(i){const prev=plan().list[i-1][0],len=roads[prev+'_'+id][0];leg='<div class="leg">'+car+' 约 '+len+' km · '+drive+' 分钟 '+link(segment(prev,id),'高德路线 ↗')+'</div>'}
 return leg+'<article class="step" id="stop'+i+'">'+button('data-zoom="'+i+'" aria-label="地图定位 '+p.short+'"',i+1,'num')+'<div class="timebar"><span class="time">'+t+'</span><span>'+action+'</span></div><h3>'+button('data-detail="'+id+'"',id==='cui'&&(day===2||i===0)?'昆明住处 · 翠湖估时':p.short)+'</h3><p>'+detail+'</p>'+button('data-zoom="'+i+'"',pin+p.nav,'dest')+(p.ref===2||p.pics.length>1||scenery[p.id]&&!(id==='cui'&&(day===2||i===0))?gallery(p):p.pics.length?'<div class="peek">'+button('data-photo="'+id+',0"','<img src="'+src(p,p.pics[0][0])+'" alt="'+p.short+'"><span>原帖图 '+p.pics[0][0]+' · '+p.pics[0][1]+' ↗</span>')+'</div>':'')+actions(p)+'</article>';
}
function flight(){
 const v=$('#flight').value;
 if(!v){$('#limit').textContent='尚未填航班，先按起飞前 4 小时离开市区预留。';return}
 const [h,m]=v.split(':').map(Number);
 const t=h*60+m-(day===2&&plans[2]===1?255:240);
 let out=(t<0?'前一天 ':'')+String(Math.floor((t+1440)%1440/60)).padStart(2,'0')+':'+String((t+1440)%60).padStart(2,'0');
 const caution=day===2?(t<(plans[2]?870:885)?'时间偏早，请缩短游玩或直接送机。':'按表出发即可，不建议压缩送机余量。'):(t<640?'建议取消市区拍摄，先去机场。':t<800?'请缩短翠湖停留，提早带上行李。':'午饭后仍有余量，按实时路况启程。');
 $('#limit').textContent='建议最迟 '+out+' 离开最后一站。'+caution;
}
const times=['','','19:00',''];
$('#flight').oninput=e=>{times[day]=e.target.value;flight()};
function render(){
 const p=plan(),d=days[day];
 $('#days').innerHTML=days.map((v,j)=>button('data-day="'+j+'" aria-pressed="'+(day===j)+'"','<div class="digit">'+v.date+'</div><div><span>DAY 0'+(j+1)+' · '+v.week+'</span><b>'+v.name+'</b></div>',j===day?'on':'')).join('');
 $('#date').textContent='DAY 0'+(day+1)+'  /  '+displayDay()+'  ·  '+d.week;
 $('#title').textContent=p.title;$('#intro').textContent=p.intro;
 $('#plans').innerHTML=d.plans.map((v,i)=>button('data-variant="'+i+'" aria-pressed="'+(i===plans[day])+'"',v.name,i===plans[day]?'on':'')).join('');
 let km=0,lo=0,hi=0;
 p.list.forEach(([id,t,drive],i)=>{if(!i)return;km+=roads[p.list[i-1][0]+'_'+id][0];const arr=drive.split('–').map(Number);lo+=arr[0];hi+=arr[1]});
 const duration=n=>n>=60?Math.floor(n/60)+'时'+(n%60?String(n%60).padStart(2,'0')+'分':''):n+'分';
 $('#totals').textContent='约 '+Math.round(km)+' km · '+duration(lo)+'–'+duration(hi);
 $('#mapstops').innerHTML=p.list.map(([id],j)=>button('data-stop="'+j+'"',(j+1)+' '+(id==='cui'&&(day===2||j===0)?'市区参照':places[id].short))).join('<span>→</span>');
 $('#timeline').innerHTML=p.list.map(showStep).join('');
 $('#rest').textContent=p.rest;
 $('#food').innerHTML=mealPlan();
 $('.timer').hidden=day<2;$('#flight').value=times[day];flight();
 $('#extra').innerHTML='可换机位 · 不累加　'+addOns[day][plans[day]].map(id=>button('data-detail="'+id+'"',places[id].short+' ↗')).join('');
 $('#next').textContent=day===3?'查看全部机位与备选 ↓':'下一天　'+days[day+1].date+' · '+days[day+1].name+' →';
 plot();
}
function openPlace(id,compare=false){
 const scene=scenes.find(g=>g.ids.includes(id));
 const back=compare&&scene?button('data-group="'+scene.cover+'"','‹ 返回'+scene.title+'对比','backGroup'):'';
 $('#detail .dhead strong').textContent=id==='base'?'住宿信息':id==='air'?'抵离信息':'机位手记';
 let p=places[id];const item=(t,v)=>'<div class="info"><b>'+t+'</b><p>'+v+'</p></div>';
 const when=days.flatMap((d,i)=>d.plans.flatMap((v,j)=>v.list.some(k=>k[0]===id)?[button('data-jump="'+i+','+j+','+id+'"',d.date+' · '+v.name+' ↗','soft')]:[]));
 $('#detailBody').innerHTML=back+'<small>'+p.region+'</small><h2>'+p.short+'</h2>'+item('导航到哪里',p.nav)+actions(p,false)+item('建议光线与时间',p.light)+gallery(p,true)+item('到达后怎么走',p.walk)+item('取景方法',p.shot)+item('现场提醒',p.tip)+(when.length?'<b>查看这站的路线</b><div class="actions">'+when.join('')+'</div>':item('备选安排','与呈贡公园群顺路，替换春城公园即可。园区步行时间请按实际入口预留。'));
 revealDetail();
}
function photo(shift=0){
 const p=album;frame=(frame+shift+p.pics.length)%p.pics.length;
 const [n,txt]=p.pics[frame];$('#pic').innerHTML='<img src="'+src(p,n)+'" alt="'+txt+'">';
 $('#caption').innerHTML='图 '+n+'　'+txt+link(orig(p.ref),refs[p.ref][0]+' · 查看原帖 ↗');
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
   const badge=g.area+' · '+(g.shared?'3 处共用图':single?'1 处':g.ids.length+' 处');
   const line=single?p.light:'对比 '+g.ids.length+' 处';
   return button(attr,'<div class="cover '+(scenery[p.id]?'plain':'')+'"><img loading="lazy" src="'+image+'" alt="'+(g.shared?'同篇冬樱示意，地点未逐图确认':p.short)+'"><em>'+badge+'</em></div>'+
    '<b>'+g.title+'</b><span class="places">'+g.hint+'</span><span class="decision">'+g.caption+'</span><span class="tileLink">'+line+' <i aria-hidden="true">›</i></span>','tile');
 }).join('');
 $('#windowNote').hidden=i===2;
 $('#windowNote').innerHTML='<div><small>取景灵感 · 具体位置待核实</small><b>隔河附近的湖景窗座</b><p>从室内向外拍，窗框里留一棵树、草坪和蓝色湖面。作者只说在隔河附近，没给店名或坐标。冬天草色可能不同，暂不排进路线。</p></div>'+link(orig(6),'看 Sucy_ 原图 ↗','soft');
}
function compareGroup(cover){
 const g=scenes.find(s=>s.cover===cover);
 const rows=g.ids.map(id=>{
   const p=places[id];
   const thumb=g.shared?'':('<img src="'+(scenery[id]||src(p,p.pics[0][0]))+'" alt="'+p.short+'">');
   const action=button('data-pick="'+id+'" aria-label="'+p.short+'导航与详情"','导航与详情 ›','compareLink');
   return '<div class="choice">'+thumb+'<div><b>'+p.short+'</b><span>'+p.light+'</span><p>'+contrasts[id]+'</p></div>'+action+'</div>';
 }).join('');
 $('#detail .dhead strong').textContent='同类机位对比';
 $('#detailBody').innerHTML='<small>'+g.area+' · '+g.ids.length+' 处选一</small><h2>'+g.title+'</h2><p class="compareHint">'+g.caption+'</p><div class="choices">'+rows+'</div>'+(g.shared?gallery(places[g.cover],true):'');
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
function mealPlan(){
 const alt=plans[day]===1;
 const at=(keyword,name,city)=>link(nearby(keyword,city),name+' ↗');
 const hotel=at('抚仙湖宝麗湾酒店 澄宴中餐厅','酒店内 · 澄宴中餐厅','澄江市');
 let meals=[];
 const lunch=(time,text)=>meals.push(['午餐',time,text]);
 const dinner=(time,text)=>meals.push(['晚餐',time,text]);
 if(day===0){
   lunch('12:15–13:15','长水机场就餐，预留取车时间。');
   dinner('18:30 后',hotel+'，先办入住再吃饭。');
 }else if(day===1){
   if(!alt)lunch('12:15–13:30',at('同尘院全湖景餐厅 小湾店','同尘院全湖景餐厅（小湾店）','澄江市')+'，小湾村 75 号。想吃铜锅洋芋饭可先问这家。');
   else lunch('12:30–14:00',at('禄充风景区 铜锅洋芋饭','禄充周边找洋芋饭','澄江市')+'，饭后再去波息湾。');
   dinner(alt?'18:00 后':'19:00 后',hotel+'，出发前先问收餐时间。');
 }else if(day===2){
   if(alt)lunch('11:55–13:00',at('海洪湿地公园 餐厅','海洪湿地周边')+'，饭后逛湿地。');
   else lunch('12:15–13:35',at('呈贡 沐春园 餐厅','沐春园周边')+'，吃完直奔羊甫头。');
   dinner('送机后','留昆组在住处附近吃，具体餐馆待定。');
 }else lunch(alt?'11:20–12:40':'11:20–13:20',at('翠湖公园南门 餐厅','翠湖南门周边')+'，按航班时间缩短午休。');
 const entry=meals.map(([label,time,t])=>'<div class="meal"><b>'+label+'</b><time>'+time+'</time><span>'+t+'</span></div>').join('');
 return '<div class="mealBox"><div class="mealTitle"><b>顺路吃饭</b><span>用餐建议 · 以当天营业为准</span></div>'+entry+(day<2?
  '<details><summary>洋芋饭备选 · 荷花小院土菜馆（南岸）</summary><p><b>荷花小院土菜馆</b> · 玉溪市江川区路居镇洪家营路口。可问洋芋饭、白斩鸡和炒黄鳝。离北岸酒店较远，特地去会绕路，仅在改走南岸时考虑。先核对店址和营业情况。</p><div class="mealSources">'+at('路居镇 荷花小院土菜馆','高德搜店','玉溪市')+link(orig(7),'又一村原帖 ↗')+link('https://yuxi.jiwu.com/loupan/191190.html','地址参考 ↗')+link('https://you.ctrip.com/food/0/78512961.html','小湾店菜单 ↗')+link('https://www.trip.com/restaurant/china/chengjiang/detail/restaurant-151787533/','澄宴地址 ↗')+'</div></details>':'')+'</div>';
}
function switchDay(i,j,write=true){
 day=i;if(j!==undefined)plans[i]=j;render();
 if(write)history.replaceState(null,'','#day'+(i+1)+(plans[i]?'-b':''));
 $('#route').scrollIntoView({block:'start'});
}
function deep(){
 const m=location.hash.match(/^#day([1-4])(-b)?$/);
 if(m)switchDay(+m[1]-1,m[2]?1:0,false);else render()
}
window.onhashchange=()=>{if(location.hash.startsWith('#day'))deep()};
$('#overview').onclick=fit;$('#next').onclick=()=>{if(day<3)switchDay(day+1);else $('#atlas').scrollIntoView()};
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.classList.contains('close'))return b.closest('dialog').close();
 if(d.day!=null)return switchDay(+d.day);
 if(d.variant!=null)return switchDay(day,+d.variant);
 if(d.jump){let [i,j,id]=d.jump.split(',');$('#detail').close();switchDay(+i,+j);let idx=plan().list.findIndex(v=>v[0]===id);selectStop(idx);$('#stop'+idx).scrollIntoView({block:'center'});return}
 if(d.zoom!=null)return selectStop(+d.zoom,true);
 if(d.stop!=null){selectStop(+d.stop);$('#stop'+d.stop).scrollIntoView({block:'center'});return}
 if(d.filter!=null)return atlas(+d.filter);
 if(d.group)return compareGroup(d.group);
 if(d.pick)return openPlace(d.pick,true);
 if(d.detail){let i=plan().list.findIndex(v=>v[0]===d.detail);if(i>=0)selectStop(i);openPlace(d.detail);return}
 if(d.photo){let [id,n]=d.photo.split(',');album=places[id];frame=+n;photo();return}
 if(d.copy){const v=places[d.copy];try{await navigator.clipboard.writeText(near(v.id)+' '+v.nav);b.textContent='已复制';setTimeout(()=>b.textContent='复制地名',1800)}catch{window.prompt('请复制导航地名',near(v.id)+' '+v.nav)}}
});
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
$('#links').innerHTML=refs.flatMap((r,id)=>r?[id]:[]).map((id,i)=>link(orig(id),'<small>0'+(i+1)+'</small><b>'+refs[id][0]+'</b>'+refs[id][1]+'<span>↗</span>','linkrow')).join('');
atlas(0);deep();
let lastWidth=innerWidth;window.addEventListener('resize',()=>{if(innerWidth!==lastWidth){lastWidth=innerWidth;requestAnimationFrame(fit)}});
