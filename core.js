const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dec=s=>{try{return decodeURIComponent(s)}catch(_){return s}};
const phone=$('#phone');
let cur=null;

/* ---------- 存储 ---------- */
const store={
 get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(_){return d}},
 set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(_){toast('本地存储空间不足，请清理相册');return false}}
};
let saved=store.get('mp-saved',[]);if(!Array.isArray(saved))saved=[];
let events=store.get('mp-events',{});if(!events||typeof events!=='object')events={};
let photos=store.get('mp-photos',[]);if(!Array.isArray(photos))photos=[];
let FEED=store.get('mp-feed',{items:[],at:0,round:0});if(!FEED||!Array.isArray(FEED.items))FEED={items:[],at:0,round:0};
let SEEN=store.get('mp-seen',[]);if(!Array.isArray(SEEN))SEEN=[];
let refreshing=false,air=false;

/* ---------- 提示 ---------- */
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),1700)}

/* ---------- 时间 ---------- */
function tick(){
 const d=new Date(),t=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');
 ['#sTime','#wTime','#lTime'].forEach(s=>{const el=$(s);if(el)el.textContent=t});
 const ds=d.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});
 $('#wDate').textContent=ds;$('#lDate').textContent=ds;
}
tick();setInterval(tick,15000);

/* ---------- 壁纸 ---------- */
const WPS=[
'radial-gradient(120% 80% at 78% 6%,rgba(217,184,124,.22),transparent 44%),radial-gradient(90% 70% at 6% 80%,rgba(96,128,160,.18),transparent 48%),repeating-linear-gradient(92deg,rgba(255,255,255,.026) 0 1px,transparent 1px 3px),linear-gradient(160deg,#15181d,#0a0c0f 54%,#1c2026)',
'radial-gradient(100% 70% at 18% 10%,rgba(184,122,78,.2),transparent 46%),radial-gradient(90% 80% at 90% 84%,rgba(217,184,124,.14),transparent 50%),repeating-linear-gradient(88deg,rgba(255,255,255,.02) 0 1px,transparent 1px 4px),linear-gradient(155deg,#1b1613,#0b0908 60%,#1d1a16)',
'radial-gradient(90% 70% at 72% 18%,rgba(111,174,156,.18),transparent 46%),radial-gradient(80% 60% at 10% 86%,rgba(70,110,140,.2),transparent 48%),linear-gradient(150deg,#0e1619,#070a0c 58%,#131c20)',
'radial-gradient(100% 70% at 50% 0%,rgba(217,184,124,.16),transparent 48%),repeating-linear-gradient(90deg,rgba(255,255,255,.018) 0 1px,transparent 1px 3px),linear-gradient(170deg,#16191e,#090b0e 60%,#171a1f)'
];
let wi=+store.get('mp-wall',0)||0;wi=((wi%WPS.length)+WPS.length)%WPS.length;
function setWall(i){
 wi=(i+WPS.length)%WPS.length;
 phone.style.setProperty('--wp',WPS[wi]);
 store.set('mp-wall',wi);
 const n=$('#setWallN');if(n)n.textContent=(wi+1)+' / '+WPS.length;
}
setWall(wi);

/* ---------- 应用 ---------- */
const APPS=[
 {id:'cal',n:'日历'},{id:'photo',n:'照片'},{id:'weather',n:'天气'},{id:'map',n:'地图'},
 {id:'music',n:'音乐'},{id:'calc',n:'计算器'},{id:'notes',n:'备忘录'},{id:'wall',n:'壁纸'},
 {id:'news',n:'资讯'},{id:'clock',n:'时钟'},{id:'files',n:'文件'},{id:'settings',n:'设置'},
 {id:'phone',n:'电话',dock:1},{id:'browser',n:'浏览器',dock:1},{id:'chat',n:'聊天',dock:1},{id:'camera',n:'相机',dock:1}
];
const ICO={
cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="15" rx="3"/><path d="M8 3.5v4M16 3.5v4M4 10h16M8 14h2M14 14h2M8 17h2"/></svg>',
photo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="m5 17 4.2-4 3.1 2.5 2.4-2 4.3 3.5"/></svg>',
weather:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18h10a4 4 0 0 0 .3-8A6.2 6.2 0 0 0 5.4 9.2 4.4 4.4 0 0 0 7 18Z"/><path d="M12 2.5v2M3.5 7l1.6 1M20.5 7l-1.6 1"/></svg>',
map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z"/><circle cx="12" cy="9" r="2.3"/></svg>',
music:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4v11.2a3.2 3.2 0 1 1-2-3V7l8-2v8.2a3.2 3.2 0 1 1-2-3V3.8L14 5"/></svg>',
calc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7h8v3H8zM8 14h2M14 14h2M8 17h2M14 17h2"/></svg>',
notes:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h8l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 20V5a1.5 1.5 0 0 1 1-1.5Z"/><path d="M14.5 3.8V8H19M9 12h6M9 16h6"/></svg>',
wall:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg>',
news:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h12.5v13H5.5A1.5 1.5 0 0 1 4 17V5.5Z"/><path d="M16.5 8H20v8.5a2 2 0 0 1-2 2M7 9h6M7 12h6M7 15h4"/></svg>',
clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
files:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h3.2l1.8 2.2h8A2 2 0 0 1 20.5 9.7v7.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.5Z"/></svg>',
settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18"/></svg>',
phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5 4.5 5a2 2 0 0 0-.8 2.4 18 18 0 0 0 12.9 12.9 2 2 0 0 0 2.4-.8l1.5-2.5-4.2-3-2.1 2a14.3 14.3 0 0 1-6.2-6.2l2-2.1-3-4.2Z"/></svg>',
browser:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-3.5 2v-5A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01"/></svg>',
camera:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6.5" width="18" height="13" rx="3"/><path d="m8 6.5 1.3-2h5.4l1.3 2"/><circle cx="12" cy="13" r="3.5"/></svg>'
};
const icoHTML=a=>`<button class="ico" data-app="${a.id}"><span class="sym">${ICO[a.id]||''}</span><small>${a.n}</small></button>`;
$('#grid').innerHTML=APPS.filter(a=>!a.dock).map(icoHTML).join('');
$('#dock').innerHTML=APPS.filter(a=>a.dock).map(icoHTML).join('');

const DARK=new Set(['cal','clock','weather','phone','camera','photo','map','music','files','settings','calc','chat']);
function openApp(id,src){
 if(cur&&cur!==id){const o=$('#app-'+cur);if(o)o.classList.remove('open')}
 const el=$('#app-'+id);if(!el)return;
 if(src){
  const s=src.querySelector('.sym')||src,r=s.getBoundingClientRect(),sr=$('.screen').getBoundingClientRect();
  el.style.transformOrigin=(s.left+s.width/2-r.left)+'px '+(s.top+s.height/2-r.top)+'px';
 }
 cur=id;el.classList.add('open');phone.classList.add('inapp');phone.classList.toggle('dark-app',DARK.has(id));
 if(id==='cal')drawCal();
 if(id==='clock'){tickClock();worldTimes()}
 if(id==='weather')buildWeather();
 if(id==='photo')drawPhotos();
 if(id==='map')drawMapCard(0);
 if(id==='music')drawMusic();
 if(id==='files')drawFiles();
 if(id==='settings')drawSettings();
 if(id==='camera')startCam();
}
function closeApp(){
 if(!cur)return;
 if(cur==='camera')stopCam();
 const el=$('#app-'+cur);if(el)el.classList.remove('open');
 cur=null;phone.classList.remove('inapp','dark-app');
}
$('#homebar').onclick=closeApp;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeApp()});

function tapIcon(e){
 const b=e.target.closest('[data-app]');if(!b)return;
 const id=b.dataset.app;
 if(id==='wall'){setWall(wi+1);toast('壁纸已切换');return}
 if(id==='news'){openApp('browser',b);go('news.xiao.cn');if(Date.now()-(FEED.at||0)>600000)refreshFeed(false);return}
 openApp(id,b);
}
$('#grid').addEventListener('click',tapIcon);
$('#dock').addEventListener('click',tapIcon);

/* ---------- 底部面板 ---------- */
function openSheet(o){
 let bg=document.getElementById('mpSheet');
 if(!bg){
  bg=document.createElement('div');bg.id='mpSheet';bg.className='sheet-bg';
  bg.innerHTML='<div class="sheet"><b></b><input maxlength="60" enterkeyhint="done"><div class="sheet-row"><button type="button" class="ghost">取消</button><button type="button" class="pri">确定</button></div></div>';
  $('.screen').appendChild(bg);
 }
 const inp=bg.querySelector('input'),ok=bg.querySelector('.pri'),no=bg.querySelector('.ghost');
 bg.querySelector('b').textContent=o.title||'';
 inp.placeholder=o.placeholder||'';inp.value=o.value||'';ok.textContent=o.ok||'确定';
 bg.classList.add('on');setTimeout(()=>{try{inp.focus();inp.select()}catch(_){}},60);
 const close=()=>bg.classList.remove('on');
 ok.onclick=()=>{const v=inp.value.trim();if(!v){inp.focus();return}close();o.onOk&&o.onOk(v)};
 no.onclick=close;bg.onclick=e=>{if(e.target===bg)close()};
 inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok.click()}else if(e.key==='Escape')close()};
}

/* ---------- 资讯数据 ---------- */
const ARTICLES=[
{id:'a1',cat:'要闻',emoji:'🌅',g:'linear-gradient(150deg,#ffc37a,#e2543c 62%,#8f2f4a)',title:'凌晨四点的菜市场，是一座城市最早的心跳',dek:'当路灯还亮着，第一批青菜已经走完了它们的旅程。',src:'小新闻 · 城市观察',time:'2 小时前',read:'9 分钟',tags:['城市','纪实','生活'],body:[
'四点零七分，西关批发市场的铁门被推开，冷气混着泥土味涌出来。三轮车一辆接一辆，车灯在雾里排成一条断断续续的河。守夜的门卫老周把手电筒夹在腋下，用两根手指掀开登记本，写下当天的第一行字：晴，进货车三十七辆。',
'老陈在这里卖了二十六年菜。他说判断一座城市醒没醒，不用看钟，看菜叶上的水珠——水珠还立着，说明离开地里不超过六小时；水珠塌了、摊成一片，那就是前天夜里割的。这个标准他教过十几个学徒，最后留下的只有两个。',
'五点二十分，第一批早餐摊主来拿货。他们不太谈价钱，只用手按一按，像在确认某种只有同行才懂的手感。卖豆浆的刘姨每天只要两筐小青菜，她说不为别的，就为摊子后面那口锅旁边得有点绿。',
'天亮之前，这里完成了一天里最诚实的一笔交易：没有包装，没有滤镜，好坏都写在叶子正面。六点整，市场的声音忽然低下去。不是结束，是换班——夜里那批人回家睡觉，城市正式醒来。']},
{id:'a2',cat:'科技',emoji:'📚',g:'linear-gradient(150deg,#7fb4ff,#3a5ec9 60%,#1c2b58)',title:'把一整座图书馆装进口袋之后，我们反而不读书了',dek:'阅读的门槛从未如此低，注意力的门槛却从未如此高。',src:'小新闻 · 科技',time:'4 小时前',read:'8 分钟',tags:['科技','阅读','注意力'],body:[
'二〇一〇年，一部手机能装下三千本书，被当成奇迹。十五年后，我们的手机里平均躺着四十本没打开过的电子书，其中十七本是促销时一次买下的套装。',
'一位做了十年阅读应用的产品经理说，他们最有效的功能不是推荐算法，而是“只显示正在读的那一本”。上线之后，用户的七日留存提高了将近一倍——不是因为书变好看了，而是因为选择消失了。',
'研究者把这种现象叫选择的疲劳：选项越多，开始一件事的心理成本越高。有意思的是，纸质书的销量在最近三年连续回升。买书的人说，他们买的不是纸，是一个不会弹出通知的空间。']},
{id:'a3',cat:'自然',emoji:'🦆',g:'linear-gradient(150deg,#a8e0d8,#3f9e9a 60%,#16404a)',title:'今年第一只候鸟提前十一天到达',dek:'湖面比往年安静，观鸟的人却多了。',src:'小新闻 · 自然观察',time:'6 小时前',read:'5 分钟',tags:['自然','候鸟','记录'],body:[
'早上五点四十，第一批观鸟的人已经在堤坝上架好了三脚架。望远镜盖打开的声音很轻，但在安静的水面上还是传得很远。',
'记录员在表格上写下日期和物种名，然后在备注栏停了一下，写：比去年早十一天。这个数字后来被反复提起，像一个不需要解释的暗号。',
'傍晚六点，最后一群鸟落在水面，像有人往湖里撒了一把灰色的石子。站里的年度报告还没写完，但有一行已经定了：今年的第一只，比去年早了十一天。']},
{id:'a4',cat:'生活',emoji:'🌿',g:'linear-gradient(150deg,#cfe08a,#6f9a3c 60%,#2b3d18)',title:'城市把最后一块空地留给了野草',dek:'没有设计图，没有剪彩，只有一场雨之后的绿。',src:'小新闻 · 城市空间',time:'1 天前',read:'6 分钟',tags:['城市','空间','植物'],body:[
'这块地夹在高架和小区之间，围了八年，规划改过三次，最后谁也没建成。围挡上换过四轮广告，最旧的那张还留着“城市新中心”几个字。',
'今年春天，附近的居民发现里面长满了狗尾巴草和一年蓬，最高的已经过腰。有人在围挡上开了个口子，后来口子越来越大，变成了一扇没有门框的门。',
'城市规划师在采访里说了一句很实在的话：野草是免费的，而且它比我们更懂这块地。它知道哪里积水，哪里背阴，哪里土最薄——这些信息，图纸上都没有。']},
{id:'a5',cat:'科技',emoji:'📦',g:'linear-gradient(150deg,#b9c6de,#5c6f92 60%,#232d40)',title:'一家小公司造出了会自己回家的快递箱',dek:'它不会飞，但会坐电梯。',src:'小新闻 · 创业',time:'1 天前',read:'8 分钟',tags:['科技','物流','创业'],body:[
'箱体只有鞋盒大小，底部四个轮子，能识别楼层和门牌。顶盖上有一圈呼吸灯，送货时是蓝色，返程时是绿色。',
'团队一共九个人，做这件事做了四年。最难的不是导航，是“怎么让电梯等你”。他们最后跟两家电梯厂商谈下了接口协议，代价是把第一年的全部预算都投了进去。',
'试点在三个小区进行，目前成功送达率是百分之九十一。失败的原因里，排第一的是“被邻居顺手拿进自己家”，排第二的是“狗”。']},
{id:'a6',cat:'文化',emoji:'🏺',g:'linear-gradient(150deg,#e7c89a,#b07a3f 60%,#4d3218)',title:'一场只展出碎片的展览，排队排到了门口',dek:'不修复，只并置；缺口被保留下来。',src:'小新闻 · 文化',time:'2 天前',read:'7 分钟',tags:['文化','博物馆','修复'],body:[
'展厅里没有一件完整的器物。三百多块瓷片按出土地点分格摆放，灯光压得很低，观众需要弯下腰才看得清纹路。',
'修复师姓吴，做这行十九年。他说最难的不是拼，是“决定不拼”——有些缺口必须留着，否则就变成了另一件东西。这句话被观众记在本子上，后面画了三个感叹号。',
'展览延期了两次，最后一天，队伍从二楼排到了一楼门口。闭展那天，馆里把留言本全部扫描存档，纸质原件收进了库房，编号和那些瓷片放在一起。']},
{id:'a7',cat:'要闻',emoji:'🏃',g:'linear-gradient(150deg,#9ee6d2,#2f9b8c 58%,#123a3d)',title:'马拉松终点线之后，有人在捡塑料瓶',dek:'一场三万人跑过的比赛，留下四吨垃圾和一群不肯走的人。',src:'小新闻 · 赛场之外',time:'3 天前',read:'6 分钟',tags:['体育','环保','城市'],body:[
'收容车开走之后，赛道边还剩二十几个人，拿着夹子和蛇皮袋。他们的号码布还别在胸前，只是已经不再跑了。',
'他们大多是跑者本人，没跑完，或者跑完了还想再干点什么。有位大叔跑了三十公里抽筋退赛，索性留下来捡瓶子，说“总得给这趟路一个交代”。',
'三个小时，捡了六千多个瓶子。天黑之前，赛道干净了。有人说，这大概是这场比赛最好的一段配速。']},
{id:'a8',cat:'生活',emoji:'🪑',g:'linear-gradient(150deg,#ffd9a8,#c98a4b 60%,#5a3a20)',title:'便利店门口的两把椅子，改变了一条街的傍晚',dek:'没人记得是谁先坐下的，但所有人都记得之后发生了什么。',src:'小新闻 · 城市细节',time:'4 天前',read:'6 分钟',tags:['生活','社区','细节'],body:[
'两把塑料椅，一把蓝色一把白色，摆在便利店门口的台阶下面。店员说是老板从仓库里翻出来的，本来要扔。',
'第一个坐下的是个等公交的中学生。第二个是个拎着菜的阿姨。第三个是送外卖的小哥，他把头盔放在膝盖上，坐了七分钟，然后接单走了。',
'城市研究者对这种空间有个说法，叫“弱公共性”——不需要活动、不需要组织，只要有地方坐，人就会自己聚起来。它的成本极低，效果却比很多社区项目都好。']}
];

const FEEDS=[
 {name:'联合早报',cat:'要闻',url:'https://www.zaobao.com.sg/rss/realtime/china'},
 {name:'BBC 中文',cat:'要闻',url:'https://feeds.bbci.co.uk/zhongwen/simp/rss.xml'},
 {name:'纽约时报中文网',cat:'要闻',url:'https://cn.nytimes.com/rss/'},
 {name:'中国新闻网',cat:'要闻',url:'https://www.chinanews.com.cn/rss/scroll-news.xml'},
 {name:'36氪',cat:'科技',url:'https://36kr.com/feed'},
 {name:'少数派',cat:'科技',url:'https://sspai.com/feed'},
 {name:'界面新闻',cat:'生活',url:'https://a.jiemian.com/index.php?m=article&a=rss'},
 {name:'澎湃新闻',cat:'文化',url:'https://feedx.net/rss/thepaper.xml'}
];
const PROXIES=[
 u=>'https://api.allorigins.win/raw?url='+encodeURIComponent(u),
 u=>'https://api.codetabs.com/v1/proxy?quest='+encodeURIComponent(u),
 u=>'https://corsproxy.io/?'+encodeURIComponent(u)
];
const CATSTYLE={
 '要闻':{e:'📰',g:'linear-gradient(150deg,#ffc37a,#e2543c 62%,#8f2f4a)'},
 '科技':{e:'🔬',g:'linear-gradient(150deg,#7fb4ff,#3a5ec9 60%,#1c2b58)'},
 '生活':{e:'🌤',g:'linear-gradient(150deg,#ffd9a8,#c98a4b 60%,#5a3a20)'},
 '文化':{e:'📖',g:'linear-gradient(150deg,#e7c89a,#b07a3f 60%,#4d3218)'},
 '自然':{e:'🌿',g:'linear-gradient(150deg,#a8e0c8,#3f9e88 60%,#173f3c)'}
};
const stripHTML=s=>String(s||'').replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
function splitParas(t){
 const s=stripHTML(t);if(!s)return[];
 const sent=s.match(/[^。！？!?]+[。！？!?]?/g)||[s];const out=[];
 for(let i=0;i<sent.length;i+=2){const p=sent.slice(i,i+2).join('').trim();if(p.length>4)out.push(p)}
 return out.slice(0,12);
}
const hash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h.toString(36)};
function relTime(d){
 const t=Date.parse(d);if(!t||isNaN(t))return '刚刚';
 const m=Math.round((Date.now()-t)/60000);
 if(m<1)return '刚刚';if(m<60)return m+' 分钟前';
 const h=Math.round(m/60);if(h<24)return h+' 小时前';
 const dd=Math.round(h/24);if(dd<7)return dd+' 天前';
 return new Date(t).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'});
}
function parseRSS(txt,f){
 try{
  const doc=new DOMParser().parseFromString(txt,'text/xml');
  if(doc.querySelector('parsererror'))return[];
  const nodes=[...doc.querySelectorAll('item'),...doc.querySelectorAll('entry')];
  const out=[];
  nodes.slice(0,16).forEach(n=>{
   const g=t=>{const e=n.querySelector(t);return e?e.textContent.trim():''};
   const title=stripHTML(g('title'));if(!title)return;
   const desc=stripHTML(g('description')||g('summary')||g('content')||'');
   const date=g('pubDate')||g('published')||g('updated');
   let link=g('link');if(!link){const l=n.querySelector('link[href]');if(l)link=l.getAttribute('href')||''}
   const body=splitParas(desc);if(!body.length)return;
   const st=CATSTYLE[f.cat]||CATSTYLE['要闻'];
   out.push({id:'L'+hash(title+link),cat:f.cat,emoji:st.e,g:st.g,title:title.slice(0,90),dek:body[0].slice(0,72),src:'小新闻 · '+f.name,time:relTime(date),read:Math.max(3,Math.round(desc.length/260))+' 分钟',tags:[f.cat,f.name],body,link:link||'',live:true});
  });
  return out;
 }catch(_){return[]}
}
async function fetchFeed(f){
 for(const p of PROXIES){
  try{
   const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),9000);
   const r=await fetch(p(f.url),{signal:ctl.signal,cache:'no-store'});
   clearTimeout(tm);if(!r.ok)continue;
   const txt=await r.text();if(!txt||txt.length<200)continue;
   const items=parseRSS(txt,f);if(items.length)return items;
  }catch(_){}
 }
 return[];
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function offlinePick(n){
 let pool=ARTICLES.filter(a=>!SEEN.includes(a.id));
 if(pool.length<n)pool=ARTICLES.slice();
 shuffle(pool);return pool.slice(0,n);
}
const listNow=()=>FEED.items.length?FEED.items:ARTICLES;
function findArt(id){return FEED.items.find(a=>a.id===id)||ARTICLES.find(a=>a.id===id)}
const onNewsList=()=>cur==='browser'&&(hist[hi]==='news.xiao.cn'||hist[hi].startsWith('news.xiao.cn/c/'));
function syncTip(){
 const l=listNow();if(!l.length)return;
 tipId=l[0].id;
 const t=$('#wTip');if(t)t.textContent=l[0].title;
}
let tipId=null;

async function refreshFeed(manual){
 if(refreshing)return;
 if(air){if(manual)toast('飞行模式已开启，先关闭再更新');return}
 refreshing=true;
 try{
  let all=[];
  const res=await Promise.allSettled(FEEDS.map(fetchFeed));
  res.forEach(r=>{if(r.status==='fulfilled')all=all.concat(r.value)});
  const seen=new Set(),uniq=[];
  all.forEach(a=>{const k=a.title.slice(0,24);if(!seen.has(k)){seen.add(k);uniq.push(a)}});
  let items;
  if(uniq.length){
   let fresh=uniq.filter(a=>!SEEN.includes(a.id));
   if(fresh.length<6)fresh=uniq.slice();
   shuffle(fresh);items=fresh.slice(0,14);
  }else items=offlinePick(12);
  if(!items.length)items=offlinePick(12);
  FEED={items,at:Date.now(),round:(FEED.round||0)+1};
  SEEN=[...new Set(SEEN.concat(items.map(i=>i.id)))].slice(-260);
  store.set('mp-feed',FEED);store.set('mp-seen',SEEN);
  syncTip();drawSettings();
  if(manual)toast(uniq.length?'已更新 '+items.length+' 条':'网络不可用，已切换到内置长文');
 }catch(_){if(manual)toast('更新失败，请稍后再试')}
 finally{
  refreshing=false;
  if(onNewsList())show(hist[hi]);
 }
}
setInterval(()=>{if(!air&&Date.now()-(FEED.at||0)>600000)refreshFeed(false)},300000);

const mdToParas=md=>{
 const lines=md.split(/\n+/).map(l=>l.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/^#{1,6}\s*/,'').replace(/^[>*\-\+\s]+/,'').replace(/[*_`]/g,'').trim()).filter(l=>l.length>28&&!/^https?:/.test(l)&&!/^(Title|URL Source|Markdown Content)/i.test(l));
 const out=[],seen=new Set();
 lines.forEach(l=>{if(!seen.has(l.slice(0,20))){seen.add(l.slice(0,20));out.push(l)}});
 return out.slice(0,14);
};
async function expandLive(id){
 const a=findArt(id);if(!a||!a.live||a.full||!a.link)return;
 const box=document.getElementById('liveMore');if(!box)return;
 try{
  const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),14000);
  const r=await fetch('https://r.jina.ai/'+a.link,{signal:ctl.signal});
  clearTimeout(tm);if(!r.ok)throw 0;
  const md=await r.text();const paras=mdToParas(md);
  if(paras.length<2)throw 0;
  a.full=paras;
  const holder=document.getElementById('artBody');
  if(holder&&document.getElementById('liveMore')){
   const frag=document.createElement('div');frag.className='morebody';
   frag.innerHTML=paras.map(p=>`<p>${esc(p)}</p>`).join('');
   holder.appendChild(frag);
   document.getElementById('liveMore').remove();
  }
 }catch(_){
  const b=document.getElementById('liveMore');
  if(b){b.classList.add('fail');b.textContent='全文加载失败，可点上方“阅读原文”查看。'}
 }
}

/* ---------- 浏览器 ---------- */
const rnd=()=>1+Math.floor(Math.random()*100);
let hist=['xiaosou.cn'],hi=0,cart={n:0,t:0},target=rnd(),tries=0;
const SITES={
 'xiaosou.cn':{title:'小搜',icon:'🔎',kw:'搜索 小搜 首页 门户',desc:'小手机的门户页，新闻与站点都在这里。'},
 'news.xiao.cn':{title:'小新闻',icon:'📰',kw:'新闻 头条 资讯 news 报道 实时',desc:'实时抓取公开 RSS，每天更新。'},
 'shop.xiao.cn':{title:'小店',icon:'🛍️',kw:'购物 商店 商品 买 shop',desc:'加入购物车，下一个假订单。'},
 'game.xiao.cn':{title:'猜数字',icon:'🎯',kw:'游戏 猜数字 玩 game',desc:'猜一个 1 到 100 的数字。'}
};
const CHANNELS=['推荐','要闻','科技','生活','文化','自然'];
const norm=u=>String(u||'').trim().replace(/^https?:\/\//i,'').replace(/\/+$/,'');
function go(u,push=true){
 u=norm(u)||'xiaosou.cn';
 if(push){hist=hist.slice(0,hi+1);hist.push(u);hi=hist.length-1}
 show(u);
}
function show(u){
 $('#url').value=u;
 const p=$('#page');p.innerHTML=render(u);p.scrollTop=0;
 $('#prog').style.width='0%';
 $('#bBack').disabled=hi<=0;$('#bFwd').disabled=hi>=hist.length-1;
 if(u.startsWith('news.xiao.cn/a/')){const a=findArt(u.slice(15));if(a&&a.live)setTimeout(()=>expandLive(a.id),80)}
}
function render(u){
 if(air)return `<div class="empty"><span class="e">✈️</span><b>飞行模式已开启</b><p>关闭飞行模式之后，才能连上小手机的网络。</p></div>`;
 if(u==='xiaosou.cn/saved')return savedPage();
 if(u==='xiaosou.cn/sites')return sitesPage();
 if(u.startsWith('xiaosou.cn/c/'))return portal(dec(u.slice(13)));
 if(u.startsWith('xiaosou.cn/s?q='))return results(dec(u.slice(15)));
 const parts=u.split('/'),host=parts[0].toLowerCase(),path=parts.slice(1).join('/');
 if(host==='xiaosou.cn'&&!path)return portal('推荐');
 if(host==='news.xiao.cn')return news(path);
 if(host==='shop.xiao.cn'&&!path)return shop();
 if(host==='game.xiao.cn'&&!path)return game();
 return notfound(u);
}
const greeting=()=>{const h=new Date().getHours();return h<5?'夜深了':h<11?'早上好':h<14?'中午好':h<18?'下午好':'晚上好'};
const dateLine=()=>new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});
const head=(t,more)=>`<div class="shead"><b>${t}</b>${more?`<button data-go="${more}">全部 ›</button>`:''}</div>`;
const liHTML=a=>`<button class="li" data-go="news.xiao.cn/a/${a.id}"><div class="li-txt"><b>${esc(a.title)}</b><small>${esc(a.src)} · ${a.time}</small></div><span class="th" style="--g:${a.g}">${a.emoji}</span></button>`;
const cardHTML=a=>`<button class="ncard" data-go="news.xiao.cn/a/${a.id}"><div class="cover" style="--g:${a.g}"><i>${a.cat}</i>${a.emoji}${a.live?'<em>实时</em>':''}</div><div class="txt"><b>${esc(a.title)}</b><small>${esc(a.src)} · ${a.time} · ${a.read}</small></div></button>`;
const hotHTML=()=>{
 const l=listNow().slice(0,8);
 return `<ol class="hot">${l.map((a,i)=>`<li><button data-go="news.xiao.cn/a/${a.id}"><i>${i+1}</i><span>${esc(a.title)}</span></button></li>`).join('')}</ol>`;
};
const quickHTML=()=>`<div class="qt">${Object.entries(SITES).filter(([k])=>k!=='xiaosou.cn').map(([k,s])=>`<button data-go="${k}"><span>${s.icon}</span>${s.title}</button>`).join('')}</div>`;
const feedStatus=()=>FEED.at?('更新于 '+new Date(FEED.at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})+' · '+FEED.items.length+' 条 · 第 '+(FEED.round||1)+' 次'):'点刷新获取最新内容';
function portal(ch){
 ch=ch||'推荐';if(!CHANNELS.includes(ch))ch='推荐';
 const all=listNow();
 const list=ch==='推荐'?all:all.filter(a=>a.cat===ch);
 const hero=list[0],rest=list.slice(1,5);
 return `<div class="portal">
  <div class="greet"><div><b>${greeting()}</b><small>${dateLine()} · 临江 · 多云 24°</small></div><span class="weather">⛅ 24°</span></div>
  <div class="searchbar"><span class="si">🔍</span><input id="q" placeholder="搜索新闻、站点或关键词" enterkeyhint="search" autocomplete="off"><button data-act="search">搜索</button></div>
  <div class="chips">${CHANNELS.map(c=>`<button class="chip${c===ch?' on':''}" data-go="xiaosou.cn/c/${c}">${c}</button>`).join('')}</div>
  ${hero?`<button class="hero" data-go="news.xiao.cn/a/${hero.id}" style="--g:${hero.g}">
   <span class="hero-tag">${hero.cat} · 今日头条</span><b>${esc(hero.title)}</b><small>${esc(hero.dek)}</small>
   <span class="hero-meta">${esc(hero.src)} · ${hero.time} · ${hero.read}</span><i class="hero-emoji">${hero.emoji}</i></button>`:''}
  <div class="newsbar"><span>${feedStatus()}</span><button data-act="refresh" class="${refreshing?'spin':''}"><b>⟳</b>刷新</button></div>
  ${rest.length?head(ch==='推荐'?'最新报道':'更多'+ch,'news.xiao.cn/c/'+ch):''}
  ${rest.map(liHTML).join('')}
  ${ch==='推荐'?head('热榜')+hotHTML():''}
  ${ch==='推荐'?head('快捷入口')+quickHTML():''}
  <div class="foot">小搜 · 新闻来自公开 RSS，版权归原作者所有</div>
 </div>`;
}
function news(p){
 if(p.startsWith('a/')){const a=findArt(p.slice(2));return a?article(a):notfound('news.xiao.cn/'+p)}
 const ch=p.startsWith('c/')?dec(p.slice(2)):'全部';
 const all=listNow();
 const list=ch==='全部'?all:all.filter(a=>a.cat===ch);
 return `<div class="portal">
  <div class="pagehead"><b>小新闻</b><small>${feedStatus()}</small></div>
  <div class="chips">${['全部',...CHANNELS.slice(1)].map(c=>`<button class="chip${c===ch?' on':''}" data-go="news.xiao.cn/c/${c}">${c}</button>`).join('')}</div>
  <div class="newsbar"><span>共 ${list.length} 条 · 每次刷新内容不同</span><button data-act="refresh" class="${refreshing?'spin':''}"><b>⟳</b>刷新</button></div>
  ${refreshing?`<div class="loading"><i></i>正在抓取最新报道…</div>`:(list.length?list.map(cardHTML).join(''):`<div class="loading"><i></i>还没有内容，点刷新试试</div>`)}
  <div class="foot">来源：联合早报 / BBC 中文 / 纽时中文 / 中新网 / 36氪 / 少数派 / 界面 / 澎湃</div>
 </div>`;
}
function article(a){
 const u='news.xiao.cn/a/'+a.id,on=isSaved(u);
 const rel=listNow().filter(x=>x.id!==a.id&&x.cat===a.cat).slice(0,2);
 return `<div class="art">
  <div class="art-cover" style="--g:${a.g}"><span class="art-emoji">${a.emoji}</span><span class="art-cat">${a.cat}</span></div>
  <div class="art-body">
   <h1>${esc(a.title)}</h1>
   <p class="dek">${esc(a.dek)}</p>
   <div class="art-meta"><span>${esc(a.src)}</span><span>${a.time}</span><span>${a.read}</span></div>
   ${a.live?`<div class="srcbar"><b>来源</b><span class="sp">${esc(a.src.replace('小新闻 · ',''))}${a.link?' · 公开 RSS':''}</span>${a.link?`<button data-act="open" data-u="${esc(a.link)}">阅读原文</button>`:''}</div>`:''}
   <div id="artBody">${a.body.map(t=>`<p>${esc(t)}</p>`).join('')}</div>
   ${a.live?`<div class="livemore" id="liveMore">正在加载全文…</div>`:''}
   <div class="tags">${a.tags.map(t=>`<span>#${esc(t)}</span>`).join('')}</div>
   <div class="art-actions">
    <button class="${on?'on':''}" data-act="save" data-u="${u}" data-t="${esc(a.title)}">${on?'★ 已收藏':'☆ 收藏'}</button>
    <button data-act="share" data-u="${u}">⤴ 分享</button>
   </div>
   ${rel.length?head('相关阅读'):''}${rel.map(liHTML).join('')}
   <div class="foot">— 完 —</div>
  </div></div>`;
}
function results(q){
 const ql=q.trim().toLowerCase();
 const all=listNow().concat(ARTICLES.filter(a=>!listNow().some(x=>x.id===a.id)));
 const arts=ql?all.filter(a=>(a.title+a.dek+a.cat+a.tags.join('')).toLowerCase().includes(ql)):[];
 const sites=ql?Object.entries(SITES).filter(([k,s])=>(s.title+s.kw+s.desc+k).toLowerCase().includes(ql)):[];
 const total=arts.length+sites.length;
 return `<div class="portal">
  <div class="searchbar"><span class="si">🔍</span><input id="q" value="${esc(q)}" placeholder="搜索新闻、站点或关键词" enterkeyhint="search"><button data-act="search">搜索</button></div>
  <div class="count">${ql?`“${esc(q)}” · 找到 ${total} 条结果`:'输入关键词开始搜索'}</div>
  ${sites.length?head('站点')+sites.map(([k,s])=>`<button class="res" data-go="${k}"><b>${s.icon} ${s.title}</b><i>${k}</i><span>${s.desc}</span></button>`).join(''):''}
  ${arts.length?head('新闻')+arts.slice(0,20).map(a=>`<button class="res" data-go="news.xiao.cn/a/${a.id}"><b>${esc(a.title)}</b><i>${esc(a.src)} · ${a.cat} · ${a.time}</i><span>${esc(a.dek)}</span></button>`).join(''):''}
  ${!total?`<div class="empty"><span class="e">🔍</span><b>没有找到结果</b><p>换个关键词试试，比如“科技”“城市”“阅读”。</p><button data-go="news.xiao.cn">去看看新闻</button></div>`:''}
 </div>`;
}
function sitesPage(){
 return `<div class="portal">
  <div class="pagehead"><b>频道</b><small>小手机里的全部站点</small></div>
  ${Object.entries(SITES).map(([k,s])=>`<button class="res" data-go="${k}"><b>${s.icon} ${s.title}</b><i>${k}</i><span>${s.desc}</span></button>`).join('')}
  ${head('我的收藏','xiaosou.cn/saved')}
  <div class="foot">共 ${Object.keys(SITES).length} 个站点 · 当前 ${FEED.items.length} 条实时新闻</div>
 </div>`;
}
function savedPage(){
 if(!saved.length)return `<div class="empty"><span class="e">★</span><b>收藏夹还是空的</b><p>打开一篇文章，点一下“收藏”，它就会出现在这里。</p><button data-go="news.xiao.cn">去读新闻</button></div>`;
 return `<div class="portal"><div class="pagehead"><b>收藏</b><small>${saved.length} 条内容</small></div>
  ${saved.map(s=>`<button class="res" data-go="${s.u}"><b>★ ${esc(s.t)}</b><i>${s.u}</i><span>点击继续阅读</span></button>`).join('')}
  <div class="foot">保存在本机浏览器中</div></div>`;
}
function shop(){
 const P=[
  {e:'🍎',n:'苹果',d:'本地果园 · 脆',price:5,g:'linear-gradient(150deg,#ffd3a8,#e2543c)'},
  {e:'🧸',n:'小熊',d:'手工缝制 · 棕',price:39,g:'linear-gradient(150deg,#e6c9a4,#8a5a34)'},
  {e:'🎧',n:'耳机',d:'降噪 · 米白',price:129,g:'linear-gradient(150deg,#c9d4e6,#4a5b78)'},
  {e:'☕',n:'咖啡',d:'中深烘 · 250g',price:18,g:'linear-gradient(150deg,#d6b28f,#5b3a22)'}
 ];
 const items=P.map((p,i)=>`<div class="pcard"><div class="pthumb" style="--g:${p.g}">${p.e}</div><b>${p.n}</b><small>${p.d}</small><div class="prow"><span>¥${p.price}</span><button class="btn sm" data-act="add" data-i="${i}">加入</button></div></div>`).join('');
 return `<div class="portal"><div class="pagehead"><b>小店</b><small>今天也只卖四样东西</small></div>
  <div class="cartbar"><span>🛒 <b id="cn">${cart.n}</b> 件 · ¥<b id="ct">${cart.t}</b></span><button data-act="pay">结算</button></div>
  <div class="pgrid">${items}</div><div class="foot">小店 · 演示用，不会真的发货</div></div>`;
}
function game(){
 return `<div class="gwrap"><div class="pagehead"><b>猜数字</b><small>1 到 100 之间</small></div>
  <div class="gcard"><div class="gico">🎯</div><p>我想了一个 1 到 100 之间的数字。<br>你猜，我会告诉你大了还是小了。</p>
  <div class="grow"><input id="g" type="number" inputmode="numeric" placeholder="输入数字"><button data-act="guess">猜</button></div>
  <div class="gm" id="gm"></div></div><div class="foot">小游戏 · 答对后会重新出题</div></div>`;
}
function notfound(u){
 return `<div class="empty"><span class="e">🛸</span><b>找不到这个网页</b><p>“${esc(u)}”不存在。<br>小手机里只有四个站点，换一个试试。</p><button data-go="xiaosou.cn">回到小搜</button></div>`;
}
function doSearch(){
 const el=$('#q');if(!el)return;
 const q=(el.value||'').trim();
 if(!q){go('xiaosou.cn');return}
 go('xiaosou.cn/s?q='+q);
}
function doGuess(){
 const v=+$('#g').value,m=$('#gm');
 if(!v||v<1||v>100){m.textContent='请输入 1 到 100 的数字';return}
 tries++;
 if(v===target){m.textContent=`🎉 猜对了！答案是 ${target}，用了 ${tries} 次。`;target=rnd();tries=0;$('#g').value=''}
 else m.textContent=v<target?'太小了，再大一点':'太大了，再小一点';
}
function share(u){
 const txt='mini://'+u;
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(txt).then(()=>toast('链接已复制：'+u)).catch(()=>toast('已分享：'+u));
 }else toast('已分享：'+u);
}
const isSaved=u=>saved.some(s=>s.u===u);
function toggleSave(u,t){
 const i=saved.findIndex(s=>s.u===u);
 if(i>=0){saved.splice(i,1);toast('已取消收藏')}
 else{saved.unshift({u,t});toast('已加入收藏')}
 store.set('mp-saved',saved);
}
$('#page').addEventListener('click',e=>{
 const t=e.target.closest('[data-go],[data-act]');if(!t)return;
 if(t.dataset.go)return go(t.dataset.go);
 const a=t.dataset.act;
 if(a==='search')doSearch();
 else if(a==='guess')doGuess();
 else if(a==='refresh')refreshFeed(true);
 else if(a==='open'){try{window.open(t.dataset.u,'_blank','noopener')}catch(_){}toast('已在新窗口打开原文')}
 else if(a==='add'){
  const prices=[5,39,129,18];cart.n++;cart.t+=prices[+t.dataset.i]||0;
  const cn=$('#cn'),ct=$('#ct');if(cn)cn.textContent=cart.n;if(ct)ct.textContent=cart.t;
  toast('已加入购物车');
 }else if(a==='pay'){
  if(!cart.n)return toast('购物车还是空的');
  toast('下单成功（这是假的）🎉');cart={n:0,t:0};
  const cn=$('#cn'),ct=$('#ct');if(cn)cn.textContent=0;if(ct)ct.textContent=0;
 }else if(a==='save'){
  toggleSave(t.dataset.u,t.dataset.t);
  const on=isSaved(t.dataset.u);
  t.classList.toggle('on',on);t.textContent=on?'★ 已收藏':'☆ 收藏';drawSettings();
 }else if(a==='share')share(t.dataset.u||hist[hi]);
});
$('#page').addEventListener('keydown',e=>{
 if(e.key!=='Enter')return;
 if(e.target.id==='q')doSearch();
 if(e.target.id==='g')doGuess();
});
$('#page').addEventListener('scroll',()=>{
 const p=$('#page'),max=p.scrollHeight-p.clientHeight;
 $('#prog').style.width=(max>0?Math.min(100,p.scrollTop/max*100):0)+'%';
});
$('#url').addEventListener('focus',e=>e.target.select());
$('#url').addEventListener('keydown',e=>{
 if(e.key!=='Enter')return;
 const v=e.target.value.trim();e.target.blur();if(!v)return;
 go(/\./.test(v)&&!/\s/.test(v)?v:'xiaosou.cn/s?q='+v);
});
$('#bBack').onclick=()=>{if(hi>0){hi--;show(hist[hi])}};
$('#bFwd').onclick=()=>{if(hi<hist.length-1){hi++;show(hist[hi])}};
$('#bReload').onclick=()=>{show(hist[hi]);toast('已刷新')};
$('#tHome').onclick=()=>go('xiaosou.cn');
$('#tSites').onclick=()=>go('xiaosou.cn/sites');
$('#tSaved').onclick=()=>go('xiaosou.cn/saved');
$('#tShare').onclick=()=>share(hist[hi]);
show('xiaosou.cn');

/* ---------- 日历 ---------- */
const now0=new Date();
const CAL={y:now0.getFullYear(),m:now0.getMonth(),sel:''};
const dkey=(y,m,d)=>y+'-'+(m+1)+'-'+d;
CAL.sel=dkey(CAL.y,CAL.m,now0.getDate());
function drawCal(){
 const y=CAL.y,m=CAL.m;
 $('#calTitle').textContent=(m+1)+'月';
 $('#calSub').textContent=y;
 const first=new Date(y,m,1).getDay();
 const days=new Date(y,m+1,0).getDate();
 const prevDays=new Date(y,m,0).getDate();
 const today=new Date();
 let html='';
 for(let i=first-1;i>=0;i--){
  const d=prevDays-i,pm=m-1<0?11:m-1,py=m-1<0?y-1:y;
  html+=`<button class="calday mut" data-day="${dkey(py,pm,d)}" data-jump="-1">${d}</button>`;
 }
 for(let d=1;d<=days;d++){
  const k=dkey(y,m,d);
  const isT=(y===today.getFullYear()&&m===today.getMonth()&&d===today.getDate());
  const has=(events[k]||[]).length;
  html+=`<button class="calday${isT?' today':''}${CAL.sel===k?' sel':''}" data-day="${k}">${d}${has?'<i></i>':''}</button>`;
 }
 const tail=(7-(first+days)%7)%7;
 for(let i=1;i<=tail;i++){
  const nm=m+1>11?0:m+1,ny=m+1>11?y+1:y;
  html+=`<button class="calday mut" data-day="${dkey(ny,nm,i)}" data-jump="1">${i}</button>`;
 }
 $('#calGrid').innerHTML=html;
 drawCalList();
}
function drawCalList(){
 const k=CAL.sel,arr=events[k]||[];
 const [yy,mm,dd]=k.split('-').map(Number);
 const dt=new Date(yy,mm-1,dd);
 const today=new Date();
 const label=(yy===today.getFullYear()&&mm-1===today.getMonth()&&dd===today.getDate())
  ?'今天 · '+dt.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})
  :dt.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});
 $('#calDayLabel').textContent=label;
 $('#calList').innerHTML=arr.length
  ?arr.map((t,i)=>`<div class="evi"><span></span><div>${esc(t)}<small>${label.split(' · ').pop()}</small></div><button data-del="${i}">✕</button></div>`).join('')
  :`<div class="evnone">这一天还没有安排。<br>点右上角“添加日程”，写一条就好。</div>`;
}
$('#calGrid').addEventListener('click',e=>{
 const b=e.target.closest('[data-day]');if(!b)return;
 CAL.sel=b.dataset.day;drawCal();
 if(b.dataset.jump){
  CAL.m+=Number(b.dataset.jump);
  if(CAL.m<0){CAL.m=11;CAL.y--}else if(CAL.m>11){CAL.m=0;CAL.y++}
  drawCal();
 }
});
$('#calPrev').onclick=()=>{CAL.m--;if(CAL.m<0){CAL.m=11;CAL.y--}drawCal()};
$('#calNext').onclick=()=>{CAL.m++;if(CAL.m>11){CAL.m=0;CAL.y++}drawCal()};
$('#calAdd').onclick=()=>{
 const k=CAL.sel;
 openSheet({title:'添加日程 · '+k,placeholder:'例如：下午三点，图书馆',ok:'添加',onOk:v=>{
  (events[k]=events[k]||[]).push(v.slice(0,40));
  store.set('mp-events',events);drawCal();toast('已添加日程');
 }});
};
$('#calList').addEventListener('click',e=>{
 const b=e.target.closest('[data-del]');if(!b)return;
 const arr=events[CAL.sel]||[];
 arr.splice(+b.dataset.del,1);
 if(!arr.length)delete events[CAL.sel];
 store.set('mp-events',events);drawCal();toast('已删除');
});

/* ---------- 时钟 ---------- */
let swT=0,swOn=false,swLast=0,swTimer=null;
function buildTicks(){
 const g=$('#ticks');if(!g||g.dataset.done)return;
 let s='';
 for(let i=0;i<60;i++){
  const a=i*6*Math.PI/180,r1=i%5===0?78:83,r2=88;
  s+=`<line class="${i%5===0?'tickb':'tick'}" x1="${(100+Math.sin(a)*r1).toFixed(1)}" y1="${(100-Math.cos(a)*r1).toFixed(1)}" x2="${(100+Math.sin(a)*r2).toFixed(1)}" y2="${(100-Math.cos(a)*r2).toFixed(1)}"/>`;
 }
 g.innerHTML=s;g.dataset.done='1';
}
function tickClock(){
 const d=new Date(),s=d.getSeconds(),mi=d.getMinutes(),h=d.getHours();
 $('#hH').setAttribute('transform',`rotate(${(h%12)*30+mi*0.5} 100 100)`);
 $('#mH').setAttribute('transform',`rotate(${mi*6+s*0.1} 100 100)`);
 $('#sH').setAttribute('transform',`rotate(${s*6} 100 100)`);
 $('#clockDig').textContent=[h,mi,s].map(v=>String(v).padStart(2,'0')).join(':');
 $('#clockDate').textContent=d.toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
}
function worldTimes(){
 const d=new Date();
 const off=u=>new Date(d.getTime()+u*3600*1000).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
 const box=$('#worlds');if(!box)return;
 box.innerHTML=[['临江',0],['东京',1],['伦敦',-8],['纽约',-13]].map(([n,u])=>`<div class="wrow2"><span>${n}</span><b>${off(u)}</b></div>`).join('');
}
setInterval(()=>{if(cur==='clock'){tickClock();worldTimes()}},1000);
$('#swGo').onclick=()=>{
 swOn=!swOn;
 $('#swGo').textContent=swOn?'暂停':'继续';
 if(swOn){swLast=performance.now();swTimer=requestAnimationFrame(swStep)}
 else cancelAnimationFrame(swTimer);
};
$('#swRst').onclick=()=>{swT=0;swOn=false;cancelAnimationFrame(swTimer);$('#swGo').textContent='开始';paintSw()};
function swStep(t){
 if(!swOn)return;
 swT+=t-swLast;swLast=t;paintSw();swTimer=requestAnimationFrame(swStep);
}
function paintSw(){
 const ms=swT%1000,m=Math.floor(swT/60000)%60,s=Math.floor(swT/1000)%60;
 $('#swTime').textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+String(Math.floor(ms/10)).padStart(2,'0');
}

/* ---------- 天气 ---------- */
function buildWeather(){
 const now=new Date(),h0=now.getHours();
 const tempAt=hh=>Math.round(22+5*Math.cos((hh-14)/24*Math.PI*2));
 const iconAt=hh=>(hh>=6&&hh<18)?(hh>=10&&hh<16?'☀️':'🌤'):'🌙';
 const hours=[];
 for(let i=0;i<9;i++){
  const hh=(h0+i)%24,t=tempAt(hh);
  hours.push([i===0?'现在':hh+'时',t+'°',30+(t-16)*8,iconAt(hh)]);
 }
 const maxH=Math.max(...hours.map(x=>x[2]));
 $('#hours').innerHTML=hours.map(([h,t,v,ic])=>`<div class="hr"><div>${h}</div><div class="b"><i style="height:${Math.round(v/maxH*64)}px"></i></div><div>${ic}</div><b>${t}</b></div>`).join('');
 const week=['周日','周一','周二','周三','周四','周五','周六'],days=[];
 for(let i=0;i<5;i++){
  const d=new Date(now.getTime()+i*86400000);
  const hi=tempAt(14)+3,lo=hi-9;
  const ic=i===2?'🌧️':i===1?'⛅':i===0?'☀️':'🌤';
  days.push([i===0?'今天':i===1?'明天':week[d.getDay()],ic,i===2?'小雨':i===1?'多云':'晴间多云',hi+'°',lo+'°']);
 }
 $('#days').innerHTML=days.map(([n,i2,t,hi,lo])=>`<div class="drow"><span>${n}</span><span class="di">${i2}</span><span class="dd">${t}</span><span class="dbar"></span><span class="dt">${lo} / ${hi}</span></div>`).join('');
 const t0=tempAt(h0),top=$('#app-weather .wtop');
 if(top){
  const small=top.querySelector('small'),big=top.querySelector('.wt'),p=top.querySelector('p');
  const phase=h0<6?'深夜':h0<11?'清晨':h0<18?'午后':'入夜';
  if(small)small.textContent='临江市 · '+phase;
  if(big)big.textContent=t0+'°';
  if(p)p.textContent='最高 '+(t0+3)+'° · 最低 '+(t0-9)+'° · 体感 '+(t0+1)+'°';
 }
 const lw=$('#lWeather');if(lw)lw.textContent='临江 · 多云 '+t0+'° · 空气良';
}

/* ---------- 电话 ---------- */
const PKEYS=[['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['*',''],['0','+'],['#','']];
let pnum='';
$('#pkeys').innerHTML=PKEYS.map(([k,s])=>`<button class="pk" data-k="${k}">${k}${s?`<small>${s}</small>`:''}</button>`).join('');
function paintNum(){
 const el=$('#pnum');
 el.textContent=pnum||'输入号码';
 el.classList.toggle('ph',!pnum);
}
$('#pkeys').addEventListener('click',e=>{
 const b=e.target.closest('[data-k]');if(!b)return;
 if(pnum.length>=13)return;
 pnum+=b.dataset.k;paintNum();
});
$('#pDel').onclick=()=>{pnum=pnum.slice(0,-1);paintNum()};
$('#pClr').onclick=()=>{pnum='';paintNum()};
let callTimer=null,callSec=0;
$('#pCall').onclick=()=>{
 if(!pnum){toast('先输入号码');return}
 $('#pWho').textContent=pnum;
 $('#pState').textContent='正在呼叫…';
 $('#pOverlay').classList.add('on');
 callSec=0;clearInterval(callTimer);
 callTimer=setInterval(()=>{
  callSec++;
  if(callSec<=2)return;
  const s=callSec-2;
  $('#pState').textContent='通话中 '+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 },1000);
};
$('#pHang').onclick=()=>{clearInterval(callTimer);$('#pOverlay').classList.remove('on');toast('通话已结束')};
paintNum();

/* ---------- 相机 ---------- */
let camStream=null,camFacing='environment';
async function startCam(){
 const v=$('#cam'),fb=$('#camFallback');
 fb.classList.remove('on');
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){v.classList.remove('on');fb.classList.add('on');return}
 try{
  camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:camFacing},audio:false});
  v.srcObject=camStream;v.classList.add('on');
 }catch(_){v.classList.remove('on');fb.classList.add('on')}
}
function stopCam(){
 if(camStream){camStream.getTracks().forEach(t=>t.stop());camStream=null}
 const v=$('#cam');if(v)v.srcObject=null;
}
$('#camFlip').onclick=async()=>{
 camFacing=camFacing==='environment'?'user':'environment';
 stopCam();await startCam();
 if(!camStream)toast('切换失败，当前无可用摄像头');
};
$('#camClose').onclick=()=>closeApp();
function pushPhoto(data){
 photos.unshift({d:data,t:Date.now()});
 if(photos.length>18)photos.length=18;
 if(!store.set('mp-photos',photos)){photos.shift();store.set('mp-photos',photos)}
 if($('#app-photo').classList.contains('open'))drawPhotos();
}
$('#camShoot').onclick=()=>{
 const v=$('#cam'),c=$('#camCanvas');
 if(camStream&&v.videoWidth){
  const w=520,h=Math.round(v.videoHeight/v.videoWidth*520)||390;
  c.width=w;c.height=h;c.getContext('2d').drawImage(v,0,0,w,h);
  pushPhoto(c.toDataURL('image/jpeg',.72));toast('已保存到相册');
 }else{
  const g=document.createElement('canvas');g.width=520;g.height=390;
  const x=g.getContext('2d'),grd=x.createLinearGradient(0,0,520,390);
  grd.addColorStop(0,'#1d3550');grd.addColorStop(1,'#7b4a3a');
  x.fillStyle=grd;x.fillRect(0,0,520,390);
  x.fillStyle='rgba(255,255,255,.85)';x.font='600 20px -apple-system,sans-serif';
  x.fillText('MINI CAM · 示意照片',24,330);
  x.font='13px -apple-system,sans-serif';x.fillStyle='rgba(255,255,255,.6)';
  x.fillText(new Date().toLocaleString('zh-CN'),24,356);
  pushPhoto(g.toDataURL('image/jpeg',.8));toast('已保存一张示意照片');
 }
};

/* ---------- 相册 ---------- */
function drawPhotos(){
 const box=$('#phGrid');if(!box)return;
 $('#phCount').textContent=photos.length?photos.length+' 张照片 · 最近保存':'还没有照片';
 if(!photos.length){box.innerHTML=`<div class="phnone">相册是空的。<br>打开相机，按下快门，照片会出现在这里。</div>`;return}
 box.innerHTML=photos.map((p,i)=>`<button class="phitem" data-ph="${i}"><img src="${p.d}" alt="照片 ${i+1}"><i>${new Date(p.t).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})}</i></button>`).join('');
}
let phPress=null,lp=false,lpT=null;
$('#phGrid').addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-ph]');if(!b)return;
 lp=false;clearTimeout(lpT);lpT=setTimeout(()=>{lp=true},560);
 phPress=setTimeout(()=>{
  photos.splice(+b.dataset.ph,1);store.set('mp-photos',photos);drawPhotos();drawSettings();toast('已删除照片');
 },650);
},true);
['pointerup','pointercancel','pointerleave'].forEach(ev=>$('#phGrid').addEventListener(ev,()=>{clearTimeout(phPress);clearTimeout(lpT)},true));
$('#phGrid').addEventListener('click',e=>{
 if(lp){lp=false;return}
 const b=e.target.closest('[data-ph]');if(!b)return;
 e.preventDefault();e.stopPropagation();openViewer(+b.dataset.ph);
},true);
function openViewer(i){
 let v=document.getElementById('mpViewer');
 if(!v){
  v=document.createElement('div');v.id='mpViewer';v.className='viewer';
  v.innerHTML='<img alt="照片"><div class="viewer-bar"><button type="button" class="del">删除</button><button type="button" class="close">关闭</button></div>';
  $('.screen').appendChild(v);
  v.querySelector('.close').onclick=()=>v.classList.remove('on');
  v.onclick=e=>{if(e.target===v)v.classList.remove('on')};
 }
 const p=photos[i];if(!p)return;
 v.querySelector('img').src=p.d;
 v.querySelector('.del').onclick=()=>{
  photos.splice(i,1);store.set('mp-photos',photos);drawPhotos();drawSettings();
  v.classList.remove('on');toast('已删除照片');
 };
 v.classList.add('on');
}

/* ---------- 地图 ---------- */
const PLACES=[
 {n:'锈川街区 · 七号楼',d:'距离 1.2 公里 · 步行约 16 分钟 · 老式居民楼与菜市场之间。'},
 {n:'西关批发市场',d:'距离 2.8 公里 · 骑行约 11 分钟 · 凌晨四点开市，六点换班。'},
 {n:'小新闻编辑部',d:'距离 900 米 · 步行约 12 分钟 · 四号线地铁口往东第二个路口。'}
];
let mapI=0;
function drawMapCard(i){
 const p=PLACES[i]||PLACES[0];
 $('#mapCard').innerHTML=`<b>${p.n}</b><p>${p.d}</p><div class="mrow"><button class="pri" data-mapt="go">开始导航</button><button data-mapt="info">详情</button></div>`;
}
$$('.pin').forEach((p,i)=>p.onclick=()=>{mapI=i;drawMapCard(i);$$('.pin').forEach((x,j)=>x.classList.toggle('on',j===i))});
$('#mapCard').addEventListener('click',e=>{
 const b=e.target.closest('[data-mapt]');if(!b)return;
 toast(b.dataset.mapt==='go'?'已开始导航（演示）':'地点详情已展开（演示）');
});
const ms=$('.mapsearch');
if(ms){
 ms.style.cursor='pointer';
 ms.onclick=()=>{
  mapI=(mapI+1)%PLACES.length;drawMapCard(mapI);
  $$('.pin').forEach((p,i)=>p.classList.toggle('on',i===mapI));
  toast('地点：'+PLACES[mapI].n);
 };
}

/* ---------- 音乐 ---------- */
const TRACKS=[
 {t:'夜航',a:'小林靖 · 城市夜曲',d:212,g:'linear-gradient(150deg,#7fa8ff,#3b4fa8)'},
 {t:'四号线的雨',a:'回声计划 · 通勤',d:248,g:'linear-gradient(150deg,#8fd8d0,#2b6f7e)'},
 {t:'野草',a:'南岸 · 单曲',d:196,g:'linear-gradient(150deg,#cfe08a,#4f7a2c)'},
 {t:'旧账本',a:'周老师傅 · 民谣',d:231,g:'linear-gradient(150deg,#e7c89a,#7a5230)'},
 {t:'凌晨四点',a:'无名 · 现场',d:274,g:'linear-gradient(150deg,#ffb08a,#8a3a44)'}
];
let mi=0,playing=false,mpos=0,mtimer=null;
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function drawMusic(){
 const t=TRACKS[mi];
 $('#mTitle').textContent=t.t;$('#mArtist').textContent=t.a;
 const art=$('#mArt');art.style.setProperty('--g',t.g);
 art.textContent=playing?'🎵':'🎧';art.classList.toggle('playing',playing);
 $('#mDur').textContent=fmt(t.d);
 $('#mPlay').textContent=playing?'❚❚':'▶';
 $('#mProg').style.width=(mpos/t.d*100)+'%';
 $('#mCur').textContent=fmt(mpos);
 $('#mList').innerHTML=TRACKS.map((x,i)=>`<button class="mtr${i===mi?' on':''}" data-tr="${i}"><span class="n">${i+1}</span><span class="t">${x.t}<small>${x.a}</small></span><span class="d">${fmt(x.d)}</span></button>`).join('');
}
function mStart(){
 clearInterval(mtimer);
 mtimer=setInterval(()=>{
  if(!playing)return;
  mpos++;
  if(mpos>=TRACKS[mi].d){mpos=0;mi=(mi+1)%TRACKS.length;drawMusic()}
  $('#mProg').style.width=(mpos/TRACKS[mi].d*100)+'%';
  $('#mCur').textContent=fmt(mpos);
 },1000);
}
$('#mPlay').onclick=()=>{playing=!playing;drawMusic();mStart()};
$('#mNext').onclick=()=>{mi=(mi+1)%TRACKS.length;mpos=0;drawMusic()};
$('#mPrev').onclick=()=>{mi=(mi-1+TRACKS.length)%TRACKS.length;mpos=0;drawMusic()};
$('#mList').addEventListener('click',e=>{
 const b=e.target.closest('[data-tr]');if(!b)return;
 mi=+b.dataset.tr;mpos=0;playing=true;drawMusic();mStart();
});
const mbar=$('.mbar');
if(mbar){
 mbar.onclick=e=>{
  const r=mbar.getBoundingClientRect();
  const k=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
  mpos=Math.round(TRACKS[mi].d*k);
  $('#mProg').style.width=(k*100)+'%';
  $('#mCur').textContent=fmt(mpos);
 };
}

/* ---------- 文件 ---------- */
function drawFiles(){
 const F=[
  ['📁','下载','12 项','1.2 GB'],['📁','照片',photos.length+' 项','840 MB'],['📁','备忘录','3 项','12 KB'],
  ['📄','小新闻备份.json','—','36 KB'],['🖼️','菜市场.jpg','—','2.4 MB'],['🎵','夜航.mp3','—','8.1 MB'],
  ['📦','MINI OS 2.0.pkg','—','132 MB'],['📝','随手记.txt','—','4 KB']
 ];
 $('#fileList').innerHTML=F.map(([i,n,sub,sz],k)=>
  `<button class="frow" data-file="${k}"><span class="fi">${i}</span><span class="fn">${n}${sub!=='—'?`<small>${sub}</small>`:''}</span><span class="fs">${sz}</span></button>`
 ).join('');
}
$('#fileList').addEventListener('click',e=>{
 const b=e.target.closest('[data-file]');if(!b)return;
 toast(b.querySelector('.fn').childNodes[0].textContent+' · '+b.querySelector('.fs').textContent+' · 演示文件');
});

/* ---------- 设置 ---------- */
const applyBri=v=>{
 v=Math.max(.3,Math.min(1,+v||1));
 $('#dim').style.opacity=(1-v)*.62;
 store.set('mp-bri',v);
 const a=$('#setBri'),b=$('#bri');
 if(a&&+a.value!==v)a.value=v;
 if(b&&+b.value!==v)b.value=v;
};
applyBri(store.get('mp-bri',1));
$('#setBri').oninput=e=>applyBri(e.target.value);
$('#bri').oninput=e=>applyBri(e.target.value);
function syncSettings(){
 $$('[data-sw]').forEach(el=>{
  const k=el.dataset.sw;
  if(k==='wifi')el.classList.toggle('on',!phone.classList.contains('nowifi'));
  if(k==='air')el.classList.toggle('on',air);
 });
}
function drawSettings(){
 const n=$('#setSavedN'),p=$('#setPhotoN'),f=$('#setFeedN');
 if(n)n.textContent=saved.length+' 条内容';
 if(p)p.textContent=photos.length+' 张照片';
 if(f)f.textContent=FEED.at?('共 '+FEED.items.length+' 条 · '+new Date(FEED.at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})):'尚未获取';
 const wn=$('#setWallN');if(wn)wn.textContent=(wi+1)+' / '+WPS.length;
 syncSettings();
}
$('#setWall').onclick=()=>{setWall(wi+1);toast('壁纸已切换')};
$$('[data-sw]').forEach(el=>{
 el.onclick=()=>{
  const k=el.dataset.sw;
  if(k==='wifi'){phone.classList.toggle('nowifi');el.classList.toggle('on',!phone.classList.contains('nowifi'));toast(phone.classList.contains('nowifi')?'Wi-Fi 已关闭':'Wi-Fi 已连接')}
  if(k==='air'){air=!air;phone.classList.toggle('air',air);el.classList.toggle('on',air);toast(air?'飞行模式已开启':'飞行模式已关闭')}
  if(k==='mute'){const on=el.classList.toggle('on');toast(on?'静音':'响铃')}
 };
});
$('#setRefresh').onclick=()=>refreshFeed(true);
$('#setFeedClear').onclick=()=>{SEEN=[];store.set('mp-seen',[]);toast('已清除已读记录，旧新闻会重新出现')};
$('#setClearSaved').onclick=()=>{saved=[];store.set('mp-saved',saved);drawSettings();toast('收藏夹已清空')};
$('#setClearPhotos').onclick=()=>{photos=[];store.set('mp-photos',photos);drawPhotos();drawSettings();toast('相册已清空')};
$('#setClearAll').onclick=()=>{
 if(!confirm('清除全部本地数据并恢复初始状态？'))return;
 try{['mp-saved','mp-events','mp-photos','mp-note','mp-cfg','mp-contacts','mp-conversations','mp-active-contact','mp-feed','mp-seen','mp-wall','mp-bri'].forEach(k=>localStorage.removeItem(k))}catch(_){}
 toast('已恢复初始状态，正在重启…');
 setTimeout(()=>location.reload(),650);
};
$('#setAbout').onclick=()=>toast('MINI OS 2.0 · 钛金版 · 资讯引擎：公开 RSS + 全文展开');

/* ---------- 计算器 ---------- */
const KEYS=['C','⌫','÷','×','7','8','9','−','4','5','6','+','1','2','3','=','0','.'];
let ex='';
$('#keys').innerHTML=KEYS.map(k=>{
 const c=k==='='?'eq':k==='0'?'z':'C⌫'.includes(k)?'f':'÷×−+'.includes(k)?'o':'';
 return `<button class="k ${c}">${k}</button>`;
}).join('');
$('#keys').addEventListener('click',e=>{
 const b=e.target.closest('.k');if(!b)return;
 const k=b.textContent;
 if(k==='C')ex='';
 else if(k==='⌫')ex=ex.slice(0,-1);
 else if(k==='='){
  try{
   const s=ex.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
   if(!/^[0-9+\-*/.]+$/.test(s))throw 0;
   const r=Function('"use strict";return ('+s+')')();
   ex=Number.isFinite(r)?String(Math.round(r*1e10)/1e10):'错误';
  }catch(_){ex='错误'}
 }else{if(ex==='错误')ex='';ex+=k}
 $('#cd').textContent=ex||'0';
 $('#cd').style.fontSize=ex.length>9?'30px':'54px';
});
document.addEventListener('keydown',e=>{
 if(cur!=='calc'||e.ctrlKey||e.metaKey||e.altKey)return;
 const map={Enter:'=',Backspace:'⌫',Escape:'C','*':'×','/':'÷','-':'−','+':'+','.':'.','=':'='};
 const k=map[e.key]||(/^[0-9]$/.test(e.key)?e.key:'');
 if(!k)return;
 const btn=$$('#keys .k').find(b=>b.textContent===k);
 if(btn){e.preventDefault();btn.click()}
});

/* ---------- 备忘录 ---------- */
try{$('#note').value=localStorage.getItem('mp-note')||''}catch(_){}
$('#note').addEventListener('input',e=>{try{localStorage.setItem('mp-note',e.target.value)}catch(_){}});

/* ---------- 聊天 ---------- */
const DEFS={
 anthropic:{url:'https://api.anthropic.com/v1/messages',model:'claude-3-5-haiku-latest'},
 openai:{url:'https://api.openai.com/v1/chat/completions',model:'gpt-4o-mini'},
 deepseek:{url:'https://api.deepseek.com/chat/completions',model:'deepseek-chat'},
 gemini:{url:'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',model:'gemini-2.0-flash'}
};
let cfg={prov:'deepseek',url:DEFS.deepseek.url,model:DEFS.deepseek.model,key:''};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('mp-cfg')||'{}'))}catch(_){}
const defaultContacts=[
 {id:'ds',name:'DeepSeek AI',avatar:'🤖',kind:'ai',intro:'你好！我是 DeepSeek AI 助手，有什么想聊或想问的？'},
 {id:'lin',name:'林同学',avatar:'🧑🏻',kind:'friend',intro:'嗨！很高兴认识你。'},
 {id:'mia',name:'Mia',avatar:'👩🏻',kind:'friend',intro:'你好呀，今天过得怎么样？'},
 {id:'cat',name:'猫猫',avatar:'🐱',kind:'friend',intro:'喵～欢迎来聊天！'}
];
let contacts=[];
try{contacts=JSON.parse(localStorage.getItem('mp-contacts')||'[]')}catch(_){}
if(!Array.isArray(contacts)||!contacts.length)contacts=defaultContacts.map(x=>({...x}));
let activeId='ds';try{activeId=localStorage.getItem('mp-active-contact')||'ds'}catch(_){}
if(!contacts.some(c=>c.id===activeId))activeId='ds';
let conversations={};
try{conversations=JSON.parse(localStorage.getItem('mp-conversations')||'{}')}catch(_){}
let busy=false;
const activeContact=()=>contacts.find(c=>c.id===activeId)||contacts[0];
const saveContacts=()=>{try{localStorage.setItem('mp-contacts',JSON.stringify(contacts));localStorage.setItem('mp-active-contact',activeId)}catch(_){}};
const saveConversations=()=>{try{localStorage.setItem('mp-conversations',JSON.stringify(conversations))}catch(_){}};
const currentMessages=()=>conversations[activeId]||(conversations[activeId]=[]);
function makeAvatar(contact,className){
 const node=document.createElement('div');node.className=className;
 if(contact.avatarImage){const img=document.createElement('img');img.src=contact.avatarImage;img.alt=contact.name+'头像';node.appendChild(img)}
 else node.textContent=contact.avatar||'🙂';
 return node;
}
function drawContacts(){
 const bar=$('#contactbar');bar.innerHTML='';
 contacts.forEach(c=>{
  const b=document.createElement('button');b.className='contact-chip'+(c.id===activeId?' active':'');
  b.append(makeAvatar(c,'mini-av'));
  const nm=document.createElement('span');nm.textContent=c.name;
  b.appendChild(nm);b.onclick=()=>switchContact(c.id);bar.appendChild(b);
 });
 const add=document.createElement('button');add.className='contact-add';add.id='addContact';add.textContent='＋ 新联系人';
 add.onclick=addNewContact;bar.appendChild(add);
}
function drawHeader(){
 const c=activeContact(),slot=$('#activeAvatar');
 slot.innerHTML='';
 if(c.avatarImage){const img=document.createElement('img');img.src=c.avatarImage;img.alt=c.name+'头像';slot.appendChild(img)}
 else slot.textContent=c.avatar||'🙂';
 $('#activeName').textContent=c.name;
 $('#cst').textContent=c.kind==='ai'?'AI 助手':'联系人';
 $('#cin').placeholder='发送给 '+c.name+'…';
}
const fmtMsg=t=>esc(t).replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
function bub(m){
 const d=document.createElement('div');
 d.className='b '+(m.r==='u'?'me':'gr');
 d.innerHTML=fmtMsg(m.t);
 $('#msgs').appendChild(d);return d;
}
function endScroll(){const m=$('#msgs');m.scrollTop=m.scrollHeight}
function renderMessages(){
 const box=$('#msgs');box.innerHTML='';
 currentMessages().forEach(m=>bub(m));
 endScroll();
}
function switchContact(id){
 if(busy)return;
 activeId=id;saveContacts();drawContacts();drawHeader();renderMessages();
 $('#app-chat').classList.remove('cfgmode');
}
function addNewContact(){
 if(busy)return;
 openSheet({title:'新联系人',placeholder:'输入名字',ok:'创建',onOk:v=>{
  const id='c'+Date.now();
  contacts.push({id,name:v.slice(0,24),avatar:'🙂',kind:'friend',intro:'你好！我们现在可以聊天啦。'});
  conversations[id]=[{r:'g',t:'你好！我们现在可以聊天啦。'}];
  saveContacts();saveConversations();switchContact(id);
 }});
}
function buildPrompt(){
 const c=activeContact();
 const log=currentMessages().slice(-18).map(m=>(m.r==='u'?'用户：':'助手：')+m.t).join('\n');
 return '你是一个友好、可靠的中文 AI 助手，名字叫 '+c.name+'。请自然、清晰地回答用户的问题。聊天记录：\n'+log+'\n请回复最后一条用户消息。';
}
function hintFor(m){
 if(/Failed to fetch|Load failed|NetworkError/i.test(m))return '网络连接失败。请检查网络、接口地址和浏览器跨域限制。';
 if(/HTTP 402/.test(m))return '账户余额不足，请检查服务商账户。';
 if(/HTTP (500|502|503)/.test(m))return '服务暂时繁忙，请稍后再试。';
 if(/HTTP (401|403)/.test(m))return 'API 密钥无效或没有调用权限。';
 if(/HTTP 404/.test(m))return '接口地址或模型名称可能不正确。';
 if(/HTTP 429/.test(m))return '请求过于频繁或额度不足。';
 if(/HTTP 400/.test(m))return '请求参数有误，请检查模型名称和接口设置。';
 return '';
}
async function askAI(prompt){
 if(!cfg.key)throw new Error('nokey');
 const p=cfg.prov;let url=cfg.url.trim().replace(/\/+$/,''),body;
 if(p==='openai'||p==='deepseek'){if(!/\/chat\/completions$/.test(url))url+='/chat/completions'}
 else if(p==='anthropic'){if(!/\/messages$/.test(url))url+=/\/v1$/.test(url)?'/messages':'/v1/messages'}
 const headers={'content-type':'application/json'};
 if(p==='anthropic'){
  headers['x-api-key']=cfg.key;headers['anthropic-version']='2023-06-01';headers['anthropic-dangerous-direct-browser-access']='true';
  body={model:cfg.model,max_tokens:700,messages:[{role:'user',content:prompt}]};
 }else if(p==='gemini'){
  url=url.replace('{model}',encodeURIComponent(cfg.model));headers['x-goog-api-key']=cfg.key;
  body={contents:[{role:'user',parts:[{text:prompt}]}]};
 }else{
  headers.authorization='Bearer '+cfg.key;
  body={model:cfg.model,max_tokens:700,messages:[{role:'user',content:prompt}]};
 }
 const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body)});
 if(!r.ok){let m='';try{const e=await r.json();m=(e.error&&(e.error.message||e.error))||e.message||''}catch(_){}
  throw new Error('HTTP '+r.status+(m?'：'+(typeof m==='string'?m:JSON.stringify(m)).slice(0,180):''));}
 const j=await r.json();let t='';
 if(p==='anthropic')t=(j.content||[]).map(b=>b.text||'').join('');
 else if(p==='gemini')t=((j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[]).map(x=>x.text||'').join('');
 else t=(j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||'';
 return t.trim();
}
let draftAvatarImage='';
function paintAvatarPreview(){
 const box=$('#profilePreview');box.innerHTML='';
 if(draftAvatarImage){const img=document.createElement('img');img.src=draftAvatarImage;img.alt='头像预览';box.appendChild(img)}
 else box.textContent=$('#profileAvatar').value.trim()||'🙂';
}
function fillCfg(){
 const c=activeContact();
 $('#fp').value=cfg.prov;$('#fu').value=cfg.url;$('#fm').value=cfg.model;$('#fk').value=cfg.key;
 $('#profileName').value=c.name;$('#profileAvatar').value=c.avatar||'🙂';
 $('#profileKind').value=c.kind;draftAvatarImage=c.avatarImage||'';paintAvatarPreview();$('#profileImage').value='';
}
$('#fp').onchange=e=>{const d=DEFS[e.target.value];$('#fu').value=d.url;$('#fm').value=d.model};
$('#cset').onclick=()=>{fillCfg();$('#app-chat').classList.toggle('cfgmode')};
$('#profileAvatar').addEventListener('input',paintAvatarPreview);
$('#profileImage').addEventListener('change',e=>{
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(!file.type.startsWith('image/')){toast('请选择图片文件');e.target.value='';return}
 if(file.size>8*1024*1024){toast('图片请控制在 8MB 以内');e.target.value='';return}
 const reader=new FileReader();
 reader.onerror=()=>toast('读取图片失败，请重试');
 reader.onload=()=>{
  const img=new Image();img.onerror=()=>toast('图片格式无法读取');
  img.onload=()=>{
   const max=320,scale=Math.min(1,max/Math.max(img.width,img.height));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(img,0,0,canvas.width,canvas.height);
   draftAvatarImage=canvas.toDataURL('image/jpeg',.82);paintAvatarPreview();toast('头像图片已载入，记得保存');
  };img.src=reader.result;
 };reader.readAsDataURL(file);
});
$('#removeAvatar').onclick=()=>{draftAvatarImage='';$('#profileImage').value='';paintAvatarPreview();toast('已移除图片，保存后生效')};
$('#fs').onclick=()=>{
 cfg={prov:$('#fp').value,url:$('#fu').value.trim(),model:$('#fm').value.trim(),key:$('#fk').value.trim()};
 try{localStorage.setItem('mp-cfg',JSON.stringify(cfg))}catch(_){}
 const c=activeContact();
 c.name=$('#profileName').value.trim()||c.name;
 c.avatar=$('#profileAvatar').value.trim()||'🙂';c.avatarImage=draftAvatarImage;c.kind=$('#profileKind').value;
 saveContacts();drawContacts();drawHeader();
 $('#app-chat').classList.remove('cfgmode');toast('资料和 AI 设置已保存');
};
async function send(){
 const inp=$('#cin'),t=inp.value.trim();if(!t||busy)return;
 inp.value='';busy=true;$('#csend').disabled=true;
 const c=activeContact(),list=currentMessages();
 const userMsg={r:'u',t};list.push(userMsg);bub(userMsg);
 const d=bub({r:'g',t:'正在输入…'});d.classList.add('typing');
 $('#cst').textContent='正在输入…';endScroll();
 let out='';
 try{
  if(c.kind==='ai')out=await askAI(buildPrompt());
  else{
   await new Promise(r=>setTimeout(r,450+Math.random()*500));
   const replies=['收到！你接着说，我在听。','哈哈，有意思！后来呢？','我明白你的意思了。','今天也要记得照顾好自己呀。','这个话题不错，我们可以多聊聊。'];
   out=replies[Math.floor(Math.random()*replies.length)];
  }
  if(!out)throw new Error('AI 返回内容为空');
  d.classList.remove('typing');d.innerHTML=fmtMsg(out);
  list.push({r:'g',t:out});saveConversations();
 }catch(err){
  const m=(err&&err.message)||'网络错误';
  d.remove();
  const eb=document.createElement('div');eb.className='b err';
  eb.textContent=m==='nokey'?'还没有设置 API 密钥。点顶部“编辑”，填写 API Key 后保存。':'AI 调用失败：'+m+(hintFor(m)?'。'+hintFor(m):'');
  $('#msgs').appendChild(eb);
 }
 $('#cst').textContent=c.kind==='ai'?'AI 助手':'联系人';
 busy=false;$('#csend').disabled=false;endScroll();
}
$('#csend').onclick=send;
$('#cin').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)send()});
$('#cclr').onclick=()=>{
 if(busy)return;
 conversations[activeId]=[];renderMessages();saveConversations();toast('当前聊天记录已清空');
};
drawContacts();drawHeader();
if(!currentMessages().length)currentMessages().push({r:'g',t:activeContact().intro||'你好！'});
renderMessages();

/* ---------- 锁屏 / 控制中心 ---------- */
const lock=$('#lock'),cc=$('#cc'),ccbg=$('#ccbg');
$('#power').onclick=()=>{
 if(lock.classList.contains('off')){ccOpen(false);if(cur)closeApp();lock.classList.remove('off')}
 else lock.classList.add('off');
};
(()=>{
 let y0=null,dy=0;
 lock.addEventListener('pointerdown',e=>{y0=e.clientY;dy=0;lock.style.transition='none';try{lock.setPointerCapture(e.pointerId)}catch(_){}});
 lock.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.min(0,e.clientY-y0);lock.style.transform='translateY('+dy+'px)'});
 lock.addEventListener('pointerup',()=>{if(y0===null)return;y0=null;lock.style.transition='';lock.style.transform='';if(dy<-90||dy>-8)lock.classList.add('off')});
})();
const ccOpen=o=>{cc.classList.toggle('open',o);ccbg.classList.toggle('open',o)};
$('.status').addEventListener('click',()=>ccOpen(true));
ccbg.onclick=()=>ccOpen(false);
cc.addEventListener('click',e=>{
 const b=e.target.closest('[data-t]');if(!b)return;
 const t=b.dataset.t;
 if(t==='lock'){ccOpen(false);if(cur)closeApp();lock.classList.remove('off');return}
 if(t==='wall'){setWall(wi+1);return}
 if(t==='home'){ccOpen(false);if(cur)closeApp();return}
 const on=b.classList.toggle('on');
 if(t==='wifi')phone.classList.toggle('nowifi',!on);
 if(t==='air'){air=on;phone.classList.toggle('air',on);toast(on?'飞行模式已开启':'飞行模式已关闭')}
 if(t==='mute')toast(on?'静音':'响铃');
 if(t==='torch')toast(on?'手电筒已开启':'手电筒已关闭');
 syncSettings();
});
$('#nt').onclick=()=>{
 $('#nt').classList.remove('on');
 if(!lock.classList.contains('off')){toast('解锁后可阅读这条资讯');return}
 openApp('browser',$('#nt'));go('news.xiao.cn');
};
$('#tip').onclick=()=>{
 const l=listNow();const a=(tipId&&findArt(tipId))||l[0];
 openApp('browser',$('#tip'));go('news.xiao.cn/a/'+a.id);
};

/* ---------- 电量 ---------- */
if(navigator.getBattery){
 navigator.getBattery().then(b=>{
  const bar=document.querySelector('.bat i');if(!bar)return;
  const paint=()=>{bar.style.width=Math.max(8,Math.round(b.level*100))+'%';bar.style.background=b.charging?'#a9e6c6':'currentColor'};
  paint();b.addEventListener('levelchange',paint);b.addEventListener('chargingchange',paint);
 }).catch(()=>{});
}

/* ---------- 初始化 ---------- */
drawCal();buildTicks();tickClock();worldTimes();buildWeather();drawPhotos();drawFiles();drawSettings();drawMusic();
syncTip();

setTimeout(()=>{
 if(cur||!lock.classList.contains('off'))return;
 const l=listNow();
 $('#ntp').textContent=l[Math.floor(Math.random()*l.length)].title;
 $('#nt').classList.add('on');
 setTimeout(()=>$('#nt').classList.remove('on'),4500);
},24000);

if(!FEED.items.length||Date.now()-(FEED.at||0)>1200000){
 setTimeout(()=>refreshFeed(false),900);
}

(()=>{
 const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d');
 x.fillStyle='#0b0d10';x.fillRect(0,0,180,180);
 const grd=x.createLinearGradient(30,20,150,160);grd.addColorStop(0,'#f7e8c6');grd.addColorStop(.5,'#c9a55f');grd.addColorStop(1,'#8f6f36');
 x.fillStyle=grd;x.beginPath();x.moveTo(90,32);x.lineTo(146,140);x.lineTo(34,140);x.closePath();x.fill();
 x.fillStyle='#0b0d10';x.beginPath();x.moveTo(90,66);x.lineTo(120,128);x.lineTo(60,128);x.closePath();x.fill();
 const l=document.createElement('link');l.rel='apple-touch-icon';l.href=c.toDataURL('image/png');document.head.appendChild(l);
})();