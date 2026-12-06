/* ===== MINI OS 增强包 v4：微信版聊天 + 朋友圈 ===== */
(function(){
'use strict';
var chatEl=document.getElementById('app-chat');
if(!chatEl)return;
var E=function(id){return document.getElementById(id)};
var S=function(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(_){return d}};
var SS=function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
var TMP=1;

/* ---------- 0. 隐藏旧界面，去掉浅色状态栏冲突 ---------- */
if(typeof DARK!=='undefined'&&DARK.delete)DARK.delete('chat');

/* ---------- 1. 角色设定表单 ---------- */
var saveBtn=E('fs');
if(saveBtn&&!E('cPersona')){
 var wrap=document.createElement('div');
 wrap.innerHTML='<div class="cfg-title">接口</div>'
 +'<label>服务商<select id="fp"><option value="deepseek">DeepSeek</option><option value="openai">OpenAI 兼容</option><option value="anthropic">Anthropic</option><option value="gemini">Gemini</option></select></label>'
 +'<label>接口地址<input id="fu"></label>'
 +'<label>模型<input id="fm"></label>'
 +'<label>API Key<input id="fk" type="password"></label>'
 +'<div class="cfg-title">角色</div>'
 +'<label>名字<input id="profileName"></label>'
 +'<label>头像 emoji<input id="profileAvatar" maxlength="4"></label>'
 +'<label>角色设定<textarea id="cPersona" placeholder="外貌 / 身份 / 背景"></textarea></label>'
 +'<label>性格与说话方式<textarea id="cPersonality"></textarea></label>'
 +'<label>当前场景<textarea id="cScene"></textarea></label>'
 +'<label>开场白<textarea id="cFirst"></textarea></label>'
 +'<label>世界书（每行：关键词=设定）<textarea id="cLore"></textarea></label>'
 +'<div class="cfg-title">你</div>'
 +'<label>你的名字<input id="cUser" maxlength="16"></label>'
 +'<label>你的人设<textarea id="cUserP"></textarea></label>'
 +'<label>补充要求<textarea id="cNote"></textarea></label>'
 +'<div class="cfg-title">主动消息</div>'
 +'<label class="chkrow"><input type="checkbox" id="cPro"> 开启（静默后主动找你）</label>'
 +'<label>静默分钟数<input id="cProMin" type="number" min="1" max="1440" value="45"></label>'
 +'<label>主动消息指令<textarea id="cProMsg" placeholder="（已静默 {min} 分钟，主动给{user}发一条）"></textarea></label>'
 +'<div class="cfg-title">参数</div>'
 +'<label class="chkrow"><input type="checkbox" id="cAutoSum"> 自动记忆摘要</label>'
 +'<label>上下文条数<input id="cCtx" type="number" min="4" max="80" value="24"></label>'
 +'<label>温度<input id="cTemp" type="number" min="0" max="2" step="0.05" value="1"></label>';
 saveBtn.parentNode.insertBefore(wrap,saveBtn);
}
var elP=E('cPersona'),elPer=E('cPersonality'),elSc=E('cScene'),elFm=E('cFirst'),
 elLo=E('cLore'),elUn=E('cUser'),elUp=E('cUserP'),elNo=E('cNote'),
 elPro=E('cPro'),elProMin=E('cProMin'),elProMsg=E('cProMsg'),elAS=E('cAutoSum'),
 elCtx=E('cCtx'),elTp=E('cTemp');

if(E('fp'))E('fp').onchange=function(){
 var D={deepseek:{u:'https://api.deepseek.com/chat/completions',m:'deepseek-chat'},
  openai:{u:'https://api.openai.com/v1/chat/completions',m:'gpt-4o-mini'},
  anthropic:{u:'https://api.anthropic.com/v1/messages',m:'claude-3-5-haiku-latest'},
  gemini:{u:'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',m:'gemini-2.0-flash'}};
 var d=D[this.value];if(!d)return;
 E('fu').value=d.u;E('fm').value=d.m;
};

fillCfg=function(){
 var c=activeContact();
 if(E('fp'))E('fp').value=cfg.prov;
 if(E('fu'))E('fu').value=cfg.url;
 if(E('fm'))E('fm').value=cfg.model;
 if(E('fk'))E('fk').value=cfg.key;
 if(E('profileName'))E('profileName').value=c.name;
 if(E('profileAvatar'))E('profileAvatar').value=c.avatar||'🙂';
 if(E('profileKind'))E('profileKind').value=(c.kind==='group'?'ai':c.kind);
 elP.value=c.persona||'';elPer.value=c.personality||'';elSc.value=c.scenario||'';
 elFm.value=c.firstMes||'';elLo.value=c.lore||'';
 elUn.value=c.userName||'';elUp.value=c.userPersona||'';elNo.value=c.authorNote||'';
 elPro.checked=!!c.proactiveOn;elProMin.value=c.proactiveEvery||45;
 elProMsg.value=c.proactivePrompt||'';elAS.checked=c.autoSum!==false;
 elCtx.value=c.ctx||24;elTp.value=(c.temp==null?1:c.temp);
};

saveBtn.onclick=function(){
 cfg={prov:E('fp').value,url:E('fu').value.trim(),model:E('fm').value.trim(),key:E('fk').value.trim(),maxTokens:1200};
 try{localStorage.setItem('mp-cfg',JSON.stringify(cfg))}catch(_){}
 var c=activeContact();
 c.name=(E('profileName').value.trim()||c.name);
 c.avatar=(E('profileAvatar').value.trim()||'🙂');
 c.persona=elP.value.trim();c.personality=elPer.value.trim();c.scenario=elSc.value.trim();
 c.firstMes=elFm.value.trim();c.lore=elLo.value.trim();
 c.userName=elUn.value.trim();c.userPersona=elUp.value.trim();c.authorNote=elNo.value.trim();
 c.proactiveOn=elPro.checked;c.proactiveEvery=parseInt(elProMin.value)||45;
 c.proactivePrompt=elProMsg.value.trim();c.autoSum=elAS.checked;
 c.ctx=parseInt(elCtx.value)||24;c.temp=parseFloat(elTp.value);
 TMP=isNaN(c.temp)?1:c.temp;
 saveContacts();
 E('cfg').classList.remove('wxshow');
 renderList();renderContactsPage();renderMe();
 if(activeId)openConv(activeId);
 toast('设定已保存');
};

/* ---------- 2. 提示词 ---------- */
var DEFAULT_PRO='（系统提示：已经静默 {min} 分钟。你主动给{user}发一条消息，可以是想念、吐槽、日常分享或追问，不要客套开场。）';

function loreFor(c){
 if(!c.lore)return '';
 var ctx=(conversations[c.id]||[]).slice(-10).map(function(m){return m.t}).join('\n');
 return c.lore.split('\n').map(function(line){
  var i=line.indexOf('=');if(i<0)return line.trim();
  var keys=line.slice(0,i).split(/[,，]/).map(function(s){return s.trim()}).filter(Boolean);
  var body=line.slice(i+1).trim();if(!body)return '';
  return(!keys.length||keys.some(function(k){return ctx.indexOf(k)>=0}))?body:'';
 }).filter(Boolean).join('\n');
}

function buildMessagesFor(c,extra){
 if(c.kind==='group'){
  var mems=(c.members||[]).map(function(id){return contacts.find(function(x){return x.id===id})}).filter(Boolean);
  var u0=c.userName||'用户';
  var sys='你在一个群聊里，群成员：'+mems.map(function(m){return m.name}).join('、')+'，以及'+u0+'。\n';
  mems.forEach(function(m){sys+='\n【'+m.name+'】'+(m.persona||'')+' '+(m.personality||'')+'\n'});
  sys+='\n规则：每次只让一个人说话，输出格式必须是「【名字】内容」，不要两个人同时说，不要旁白。';
  var g=[{role:'system',content:sys}];
  (conversations[c.id]||[]).slice(-(c.ctx||24)).forEach(function(m){
   g.push({role:m.r==='u'?'user':'assistant',content:(m.r==='g'&&m.name?'【'+m.name+'】':'')+m.t});
  });
  if(extra)g.push({role:'user',content:extra});
  return g;
 }
 var u=c.userName||'用户';
 var p=[];
 if(c.kind!=='ai'||(!c.persona&&!c.personality&&!c.scenario)){
  p.push('你是「'+c.name+'」，一个友好、可靠的中文助手，请自然清晰地回答。');
 }else{
  p.push('你现在扮演「'+c.name+'」，与「'+u+'」进行第一人称对话。你就是这个角色，不跳出设定。');
  if(c.persona)p.push('【角色设定】\n'+c.persona);
  if(c.personality)p.push('【性格与说话方式】\n'+c.personality);
  if(c.scenario)p.push('【场景】\n'+c.scenario);
  var lore=loreFor(c);if(lore)p.push('【世界设定】\n'+lore);
  if(c.userPersona)p.push('【'+u+'的设定】\n'+c.userPersona);
  if(c.summary)p.push('【前情摘要】\n'+c.summary);
  p.push('【写作规则】只输出'+c.name+'的言行、神态与心理；不替'+u+'说话或决定；不用旁白总结；保持口吻。');
  if(c.authorNote)p.push('【补充要求】\n'+c.authorNote);
 }
 var msgs=[{role:'system',content:p.join('\n\n')}];
 (conversations[c.id]||[]).filter(function(m){return m.t}).slice(-(c.ctx||24)).forEach(function(m){
  msgs.push({role:m.r==='u'?'user':'assistant',content:m.t});
 });
 if(extra)msgs.push({role:'user',content:extra});
 return msgs;
}

/* ---------- 3. 调用 ---------- */
async function callAI(msgs,onDelta){
 if(!cfg.key)throw new Error('nokey');
 var prov=cfg.prov,url=(cfg.url||'').trim().replace(/\/+$/,'');
 var headers={'content-type':'application/json'};
 var body,mode='openai',stream=!!onDelta;
 if(prov==='anthropic'){
  if(!/\/messages$/.test(url))url+=/\/v1$/.test(url)?'/messages':'/v1/messages';
  headers['x-api-key']=cfg.key;headers['anthropic-version']='2023-06-01';
  headers['anthropic-dangerous-direct-browser-access']='true';
  var sys=msgs.filter(function(m){return m.role==='system'}).map(function(m){return m.content}).join('\n\n');
  var rest=msgs.filter(function(m){return m.role!=='system'}).map(function(m){
   return {role:m.role==='assistant'?'assistant':'user',content:m.content};
  });
  body={model:cfg.model,max_tokens:1200,system:sys||undefined,messages:rest,stream:stream};
  mode='anthropic';
 }else if(prov==='gemini'){
  url=url.replace('{model}',encodeURIComponent(cfg.model));
  headers['x-goog-api-key']=cfg.key;
  var sys2=msgs.filter(function(m){return m.role==='system'}).map(function(m){return m.content}).join('\n\n');
  var contents=msgs.filter(function(m){return m.role!=='system'}).map(function(m){
   return {role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]};
  });
  body={contents:contents,systemInstruction:sys2?{parts:[{text:sys2}]}:undefined};
  mode='gemini';stream=false;
 }else{
  if(!/\/chat\/completions$/.test(url))url+='/chat/completions';
  headers.authorization='Bearer '+cfg.key;
  body={model:cfg.model,messages:msgs,max_tokens:+cfg.maxTokens||800,stream:stream,temperature:TMP};
 }
 var r=await fetch(url,{method:'POST',headers:headers,body:JSON.stringify(body)});
 if(!r.ok){
  var em='';try{var ej=await r.json();em=(ej.error&&(ej.error.message||ej.error))||ej.message||''}catch(_){}
  throw new Error('HTTP '+r.status+(em?'：'+(typeof em==='string'?em:JSON.stringify(em)).slice(0,160):''));
 }
 if(mode==='gemini'||!stream){
  var j=await r.json(),t='';
  if(mode==='anthropic')t=(j.content||[]).map(function(b){return b.text||''}).join('');
  else if(mode==='gemini')t=((j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[]).map(function(x){return x.text||''}).join('');
  else t=(j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||'';
  if(onDelta)onDelta(t);
  return t.trim();
 }
 var rd=r.body.getReader(),dec=new TextDecoder(),buf='',full='';
 while(true){
  var step=await rd.read();if(step.done)break;
  buf+=dec.decode(step.value,{stream:true});
  var lines=buf.split('\n');buf=lines.pop();
  for(var i=0;i<lines.length;i++){
   var s=lines[i].trim();if(s.indexOf('data:')!==0)continue;
   var d=s.slice(5).trim();if(!d||d==='[DONE]')continue;
   var jj;try{jj=JSON.parse(d)}catch(_){continue}
   var piece='';
   if(mode==='anthropic'){if(jj.type==='content_block_delta'&&jj.delta)piece=jj.delta.text||''}
   else{var dl=jj.choices&&jj.choices[0]&&jj.choices[0].delta;if(dl)piece=dl.content||''}
   if(piece){full+=piece;onDelta(full)}
  }
 }
 return full.trim();
}

/* ---------- 4. 打字节奏 ---------- */
function typeInto(node,buf){
 return new Promise(function(res){
  var shown=0;
  function step(){
   var full=buf.text||'';
   if(shown>=full.length){
    if(buf.done){node.innerHTML=fmtMsg(full);res();return}
    setTimeout(step,70);return;
   }
   var ch=full.charAt(shown);shown+=2;
   node.innerHTML=fmtMsg(full.slice(0,shown))+'<span class="cur"></span>';
   scrollMsgs();
   var d=7+Math.random()*6;
   if('。！？…\n'.indexOf(ch)>=0)d=200+Math.random()*130;
   else if('，、；：'.indexOf(ch)>=0)d=90+Math.random()*65;
   setTimeout(step,d);
  }
  step();
 });
}

/* ---------- 5. 视图构建 ---------- */
var wxBuilt=false;
function buildWX(){
 if(wxBuilt)return;wxBuilt=true;
 var w=document.createElement('div');
 w.className='wx';
 w.innerHTML=
  '<div class="wx-pages">'
  +'<section class="wx-page on" id="wxList"><div class="wx-nav"><b>微信</b><button class="wx-nav-btn" id="wxNew">＋</button></div><div class="wx-body" id="wxListBody"></div></section>'
  +'<section class="wx-page" id="wxContacts"><div class="wx-nav"><b>通讯录</b><button class="wx-nav-btn" id="wxNew2">＋</button></div><div class="wx-body" id="wxContactBody"></div></section>'
  +'<section class="wx-page" id="wxDiscover"><div class="wx-nav"><b>发现</b></div><div class="wx-body">'
   +'<div class="wx-group"><button class="wx-row" id="wxMoments"><span class="wx-ico">🌗</span><span class="wx-row-t">朋友圈</span><span class="wx-arrow">›</span></button></div>'
   +'</div></section>'
  +'<section class="wx-page" id="wxMe"><div class="wx-nav"><b>我</b></div><div class="wx-body" id="wxMeBody"></div></section>'
  +'<section class="wx-page" id="wxChat"><div class="wx-nav"><button class="wx-back" id="wxBack">‹</button><b id="wxTitle"></b><button class="wx-nav-btn" id="wxMore">⋯</button></div>'
   +'<div class="wx-msgs" id="wxMsgs"></div>'
   +'<div class="wx-input"><button class="wx-mic" id="wxMic">🎙</button><input id="wxIn"><button class="wx-send" id="wxSend">发送</button></div></section>'
  +'<section class="wx-page" id="wxMom"><div class="wx-nav"><button class="wx-back" id="wxMomBack">‹</button><b>朋友圈</b><button class="wx-nav-btn" id="wxMomRefresh">✨</button></div>'
   +'<div class="wx-body wx-mom" id="wxMomBody"></div></section>'
  +'</div>'
  +'<nav class="wx-tabs">'
  +'<button data-tab="list" class="on"><i>💬</i><span>微信</span></button>'
  +'<button data-tab="contacts"><i>👥</i><span>通讯录</span></button>'
  +'<button data-tab="discover"><i>🧭</i><span>发现</span></button>'
  +'<button data-tab="me"><i>🙂</i><span>我</span></button></nav>';
 chatEl.appendChild(w);

 E('wxBack').onclick=function(){showPage('list');renderList()};
 E('wxMomBack').onclick=function(){showPage('discover')};
 E('wxMoments').onclick=function(){showPage('mom');renderMoments()};
 E('wxMomRefresh').onclick=refreshMoments;
 E('wxNew').onclick=function(){newContactOrGroup()};
 E('wxNew2').onclick=function(){newContactOrGroup()};
 E('wxMore').onclick=openConvMenu;
 E('wxSend').onclick=sendMsg;
 E('wxIn').addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();sendMsg()}});
 E('wxIn').addEventListener('input',function(){E('wxSend').disabled=!E('wxIn').value.trim()});
 E('wxSend').disabled=true;

 Array.prototype.forEach.call(w.querySelectorAll('.wx-tabs button'),function(b){
  b.onclick=function(){
   var t=b.dataset.tab;
   Array.prototype.forEach.call(w.querySelectorAll('.wx-tabs button'),function(x){x.classList.remove('on')});
   b.classList.add('on');
   showPage(t);
   if(t==='list')renderList();
   if(t==='contacts')renderContactsPage();
   if(t==='me')renderMe();
  };
 });

 setupMic();
}

function showPage(name){
 ['wxList','wxContacts','wxDiscover','wxMe','wxChat','wxMom'].forEach(function(id){
  var el=E(id);if(el)el.classList.toggle('on',id===('wx'+name.charAt(0).toUpperCase()+name.slice(1)));
 });
}

function scrollMsgs(){var b=E('wxMsgs');if(b)b.scrollTop=b.scrollHeight}

/* ---------- 6. 会话列表 ---------- */
function renderList(){
 buildWX();
 var body=E('wxListBody');if(!body)return;
 var arr=contacts.map(function(c){
  var list=conversations[c.id]||[];
  var last=list[list.length-1];
  return {c:c,last:last,ts:(last&&last.ts)||0};
 }).sort(function(a,b){return b.ts-a.ts});
 body.innerHTML=arr.map(function(o){
  var prev=o.last?((o.last.r==='g'&&o.last.name?o.last.name+'：':'')+o.last.t):'';
  return '<button class="wx-cell" data-id="'+o.c.id+'">'
   +'<span class="wx-cell-av">'+esc(o.c.avatar||'🙂')+'</span>'
   +'<span class="wx-cell-main"><b>'+esc(o.c.name)+'</b><small>'+esc(String(prev).slice(0,24))+'</small></span>'
   +'<span class="wx-cell-side">'+(o.ts?timeAgo(o.ts):'')+(o.c.unread?'<i class="wx-badge">'+(o.c.unread>99?'99+':o.c.unread)+'</i>':'')+'</span>'
   +'</button>';
 }).join('');
 Array.prototype.forEach.call(body.querySelectorAll('.wx-cell'),function(el){
  el.onclick=function(){openConv(el.dataset.id)};
 });
}

function renderContactsPage(){
 buildWX();
 var body=E('wxContactBody');if(!body)return;
 body.innerHTML=contacts.map(function(c){
  return '<button class="wx-cell" data-id="'+c.id+'">'
   +'<span class="wx-cell-av">'+esc(c.avatar||'🙂')+'</span>'
   +'<span class="wx-cell-main"><b>'+esc(c.name)+'</b><small>'+esc(c.kind==='group'?'群聊':(c.kind==='ai'?'AI 角色':'联系人'))+'</small></span>'
   +'<span class="wx-cell-side">'+(c.unread?'<i class="wx-badge">'+c.unread+'</i>':'')+'</span></button>';
 }).join('')
 +'<button class="wx-cell" id="wxAddC"><span class="wx-cell-av">＋</span><span class="wx-cell-main"><b>新建联系人</b></span></button>'
 +'<button class="wx-cell" id="wxAddG"><span class="wx-cell-av">👥</span><span class="wx-cell-main"><b>新建群聊</b></span></button>';
 Array.prototype.forEach.call(body.querySelectorAll('[data-id]'),function(el){
  el.onclick=function(){openConv(el.dataset.id)};
 });
 E('wxAddC').onclick=function(){
  openSheet({title:'新联系人名字',placeholder:'输入名字',ok:'创建',onOk:function(v){
   var id='c'+Date.now();
   contacts.push({id:id,name:v.slice(0,20),avatar:'🙂',kind:'friend',intro:'你好呀。'});
   conversations[id]=[{r:'g',t:'你好呀。',ts:Date.now()}];
   saveContacts();saveConversations();renderContactsPage();renderList();
   openConv(id);
  }});
 };
 E('wxAddG').onclick=openGroupPicker;
}

function renderMe(){
 buildWX();
 var body=E('wxMeBody');if(!body)return;
 var c=activeContact();
 var name=(c&&c.userName)||'我';
 body.innerHTML='<div class="wx-me"><span class="wx-cell-av">😎</span>'
  +'<div><b>'+esc(name)+'</b><small>微信号：mini_os_'+String(name).length+'8</small></div></div>'
  +'<div class="wx-group">'
  +'<button class="wx-row" id="meSet"><span class="wx-ico">⚙️</span><span class="wx-row-t">角色设定 / API</span><span class="wx-arrow">›</span></button>'
  +'<button class="wx-row" id="meNotif"><span class="wx-ico">🔔</span><span class="wx-row-t">通知中心</span><span class="wx-arrow">›</span></button>'
  +'<button class="wx-row" id="meClear"><span class="wx-ico">🧹</span><span class="wx-row-t">清空当前对话</span><span class="wx-arrow">›</span></button>'
  +'</div>';
 E('meSet').onclick=function(){fillCfg();E('cfg').classList.add('wxshow')};
 E('meNotif').onclick=openNC;
 E('meClear').onclick=function(){
  var c2=activeContact();
  if(!c2)return;
  if(!confirm('清空与「'+c2.name+'」的对话？'))return;
  conversations[c2.id]=[];delete c2.summary;c2.unread=0;
  saveConversations();saveContacts();renderList();
  toast('已清空');
 };
}

function newContactOrGroup(){
 openSheet({title:'新建',placeholder:'输入名字',ok:'创建',onOk:function(v){
  var id='c'+Date.now();
  contacts.push({id:id,name:v.slice(0,20),avatar:'🙂',kind:'friend',intro:'你好呀。'});
  conversations[id]=[{r:'g',t:'你好呀。',ts:Date.now()}];
  saveContacts();saveConversations();renderList();openConv(id);
 }});
}

/* ---------- 7. 对话页 ---------- */
function openConv(id){
 buildWX();
 activeId=id;var _c0=contacts.find(function(x){return x.id===id});TMP=(_c0&&_c0.temp!=null)?_c0.temp:1;
 var c=contacts.find(function(x){return x.id===id});
 if(c){c.unread=0;c._lastSeen=Date.now()}
 saveContacts();
 E('wxTitle').textContent=c?c.name:'';
 E('wxIn').placeholder='发送给 '+(c?c.name:'')+'…';
 showPage('chat');
 renderChatView();
}

function renderChatView(){
 var c=activeContact(),box=E('wxMsgs');
 if(!c||!box)return;
 box.innerHTML='';
 var list=conversations[c.id]||[];
 var lastTs=0;
 list.forEach(function(m){
  if(m.ts&&m.ts-lastTs>5*60000){appendTime(box,m.ts);lastTs=m.ts}
  appendBubble(box,m,c);
 });
 scrollMsgs();
}

function appendTime(box,ts){
 var d=new Date(ts);
 var hh=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');
 var dd=(new Date().toDateString()===d.toDateString())?hh:(d.getMonth()+1)+'月'+d.getDate()+'日 '+hh;
 var t=document.createElement('div');t.className='wx-time';t.textContent=dd;
 box.appendChild(t);
}

function appendBubble(box,m,c){
 var me=(m.r==='u');
 var row=document.createElement('div');
 row.className='wx-m '+(me?'me':'you');
 var av=document.createElement('div');av.className='wx-av';
 if(me)av.textContent='😎';
 else{
  var who=m.s?contacts.find(function(x){return x.id===m.s}):null;
  av.textContent=(who&&who.avatar)||c.avatar||'🙂';
 }
 var col=document.createElement('div');col.className='wx-col';
 if(!me&&m.name){var nm=document.createElement('div');nm.className='wx-name';nm.textContent=m.name;col.appendChild(nm)}
 var b=document.createElement('div');b.className='wx-b'+(m.typing?' typing':'');
 if(m.typing)b.innerHTML='<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
 else b.innerHTML=fmtMsg(m.t);
 col.appendChild(b);
 if(me){row.appendChild(col);row.appendChild(av)}else{row.appendChild(av);row.appendChild(col)}
 box.appendChild(row);
 box.scrollTop=box.scrollHeight;
 return row;
}

function makeRec(c,out){
 if(c.kind==='group'){
  var mm=/^【(.+?)】\s*([\s\S]*)$/.exec(out);
  if(mm){
   var mems=(c.members||[]).map(function(id){return contacts.find(function(x){return x.id===id})}).filter(Boolean);
   var who=mems.find(function(x){return x.name===mm[1].trim()});
   return {r:'g',t:mm[2].trim(),s:who?who.id:'',name:mm[1].trim(),ts:Date.now()};
  }
 }
 return {r:'g',t:out,ts:Date.now()};
}

async function respondAI(c,extra){
 var list=conversations[c.id]||(conversations[c.id]=[]);
 var box=E('wxMsgs');
 var row=appendBubble(box,{r:'g',t:'',typing:true},c);
 var b=row.querySelector('.wx-b');
 var buf={text:'',done:false};
 var out='';
 try{
  if(c.kind==='ai'||c.kind==='group'){
   var typing=typeInto(b,buf);
   try{out=await callAI(buildMessagesFor(c,extra),function(p){buf.text=p})}
   catch(err){buf.done=true;buf.text='';await typing;throw err}
   buf.done=true;
   if(!out)buf.text='（空回复）';
   await typing;
   if(!out)throw new Error('返回内容为空');
   list.push(makeRec(c,out));
   saveConversations();
   autoSummary(c);
   renderChatView();
  }else{
   await new Promise(function(r){setTimeout(r,500+Math.random()*400)});
   out=['收到，你接着说。','哈哈，有意思。','嗯，我在听。'][Math.floor(Math.random()*3)];
   row.remove();
   list.push({r:'g',t:out,ts:Date.now()});
   saveConversations();renderChatView();
  }
 }catch(err){
  var m=(err&&err.message)||'网络错误';
  if(row.parentNode)row.remove();
  var eb=document.createElement('div');eb.className='wx-time';
  eb.textContent=m==='nokey'?'还没有设置 API Key：我 → 角色设定 / API'
   :'调用失败：'+m+(hintFor(m)?'。'+hintFor(m):'');
  box.appendChild(eb);
 }
 scrollMsgs();
}

async function sendMsg(){
 var inp=E('wxIn'),t=inp.value.trim();
 if(!t||busy)return;
 var c=activeContact();if(!c)return;
 inp.value='';E('wxSend').disabled=true;busy=true;
 var list=conversations[c.id]||(conversations[c.id]=[]);
 list.push({r:'u',t:t,ts:Date.now()});
 saveConversations();
 renderChatView();
 await respondAI(c);
 busy=false;
 if(E('wxIn').value.trim())E('wxSend').disabled=false;
}

/* 让旧调用也能工作 */
send=sendMsg;

function openConvMenu(){
 var c=activeContact();if(!c)return;
 var act=prompt('输入：1 重写最后一条 / 2 清空对话 / 3 角色设定','1');
 if(act===null)return;
 if(act.trim()==='1'){
  var list=conversations[c.id]||[];
  if(!list.length)return;
  if(list[list.length-1].r==='g'){list.pop();saveConversations();renderChatView();}
  busy=true;respondAI(c).then(function(){busy=false});
 }
 if(act.trim()==='2'){
  if(confirm('清空当前对话？')){conversations[c.id]=[];saveConversations();renderChatView()}
 }
 if(act.trim()==='3'){fillCfg();E('cfg').classList.add('wxshow')}
}

/* ---------- 8. 记忆摘要 ---------- */
async function autoSummary(c){
 if(c.autoSum===false)return;
 var list=conversations[c.id]||[];
 if(list.length<12||list.length%20!==0)return;
 try{
  var body=list.slice(0,-8).map(function(m){
   return (m.r==='u'?(c.userName||'用户'):c.name)+'：'+m.t;
  }).join('\n');
  var t=await callAI([
   {role:'system',content:'你是对话摘要器，只输出摘要正文。'},
   {role:'user',content:'把下面聊天压缩成 300 字内摘要，保留人物关系、事件、承诺、情绪变化、未解决线索。\n已有摘要：'+(c.summary||'无')+'\n\n'+body}
  ],null);
  if(t){c.summary=t;saveContacts()}
 }catch(_){}
}

/* ---------- 9. 主动消息 / 通知中心 ---------- */
function pushNotif(c,text){
 var N=S('mp-notif',[]);
 N.unshift({id:'n'+Date.now(),cid:c.id,name:c.name,avatar:c.avatar||'💬',
  text:String(text||'').slice(0,120),ts:Date.now(),read:false});
 if(N.length>80)N.length=80;
 SS('mp-notif',N);
 if(E('ncList'))renderNC();
}
function timeAgo(ts){
 var m=Math.round((Date.now()-ts)/60000);
 if(m<1)return '刚刚';
 if(m<60)return m+'分钟前';
 var h=Math.round(m/60);
 if(h<24)return h+'小时前';
 return Math.round(h/24)+'天前';
}
function notify(title,text,emoji){
 var nt=E('nt');if(!nt)return;
 var sp=nt.querySelector('span');if(sp)sp.textContent=emoji||'💬';
 var b=nt.querySelector('b');if(b)b.textContent=title;
 var p=E('ntp');if(p)p.textContent=text;
 nt.classList.add('on');
 clearTimeout(notify.h);
 notify.h=setTimeout(function(){nt.classList.remove('on')},5200);
 var ln=document.querySelector('.lock .notif');
 if(ln)ln.innerHTML='<span>'+esc(emoji||'💬')+'</span><div><b>'+esc(title)+'</b><p>'+esc(text)+'</p></div><small>现在</small>';
}
if(E('nt'))E('nt').onclick=function(){
 E('nt').classList.remove('on');
 if(notify.target)goChat(notify.target);
};

function goChat(id){
 openApp('chat');
 openConv(id);
}

async function fireProactive(c,idle,manual){
 if(c._firing)return;
 c._firing=true;
 try{
  var prompt=(c.proactivePrompt||DEFAULT_PRO)
   .replace(/\{min\}/g,Math.round(idle||0)).replace(/\{user\}/g,c.userName||'你');
  var text=await callAI(buildMessagesFor(c,prompt),null);
  if(!text)throw new Error('empty');
  var list=conversations[c.id]||(conversations[c.id]=[]);
  list.push({r:'g',t:text,ts:Date.now()});
  saveConversations();
  var viewing=(activeId===c.id)&&(cur==='chat')&&E('wxChat')&&E('wxChat').classList.contains('on');
  if(viewing){renderChatView()}
  else{
   c.unread=(c.unread||0)+1;
   saveContacts();
   if(E('wxListBody'))renderList();
   pushNotif(c,text);
   notify.target=c.id;
   notify(c.name,text,c.avatar&&!/[a-z]/i.test(c.avatar)?c.avatar:'💬');
  }
 }catch(err){
  if(manual)toast('主动消息失败：'+((err&&err.message)||''));
 }
 c._firing=false;
}
function checkProactive(){
 if(busy)return;
 var now=Date.now();
 contacts.forEach(function(c){
  if(c.kind!=='ai'||!c.proactiveOn||c._firing)return;
  var list=conversations[c.id]||[];
  var last=list[list.length-1];
  var base=(last&&last.ts)||c._lastSeen||now;
  var idle=(now-base)/60000;
  if(idle>=(+c.proactiveEvery||45))fireProactive(c,idle,false);
 });
}
contacts.forEach(function(c){if(!c._lastSeen)c._lastSeen=Date.now()});
setInterval(checkProactive,20000);

function ensureNC(){
 if(E('nc'))return;
 var d=document.createElement('div');d.id='nc';d.className='nc';
 d.innerHTML='<div class="nc-head"><b>通知中心</b><span id="ncCount"></span>'
  +'<button id="ncClear">清空</button><button id="ncClose">✕</button></div>'
  +'<div class="nc-list" id="ncList"></div>';
 document.querySelector('.screen').appendChild(d);
 E('ncClose').onclick=closeNC;
 E('ncClear').onclick=function(){SS('mp-notif',[]);renderNC()};
}
function openNC(){ensureNC();renderNC();E('nc').classList.add('on')}
function closeNC(){var n=E('nc');if(n)n.classList.remove('on')}
function renderNC(){
 if(!E('ncList'))return;
 var N=S('mp-notif',[]);
 var un=N.filter(function(n){return !n.read}).length;
 if(E('ncCount'))E('ncCount').textContent=un?un+' 条未读':'';
 if(!N.length){E('ncList').innerHTML='<div class="nc-empty">暂无通知</div>';return}
 E('ncList').innerHTML=N.map(function(n,i){
  return '<button class="nc-item'+(n.read?'':' unread')+'" data-i="'+i+'">'
   +'<span class="nc-av">'+esc(n.avatar||'💬')+'</span>'
   +'<span class="nc-body"><b>'+esc(n.name)+'</b><small>'+esc(n.text)+'</small></span>'
   +'<span class="nc-time">'+timeAgo(n.ts)+'</span></button>';
 }).join('');
 Array.prototype.forEach.call(E('ncList').children,function(el){
  el.onclick=function(){
   var i=+el.dataset.i;var L=S('mp-notif',[]);var n=L[i];if(!n)return;
   n.read=true;SS('mp-notif',L);renderNC();closeNC();goChat(n.cid);
  };
 });
}
(function(){
 var st=document.querySelector('.status');if(!st)return;
 st.style.pointerEvents='auto';
 var sy=null,sx=0,moved=false;
 st.addEventListener('pointerdown',function(e){sy=e.clientY;sx=e.clientX;moved=false});
 st.addEventListener('pointermove',function(e){
  if(sy===null)return;
  if(e.clientY-sy>30&&Math.abs(e.clientX-sx)<70)moved=true;
 });
 st.addEventListener('pointerup',function(e){
  if(sy===null)return;
  var dy=e.clientY-sy;sy=null;
  if(dy>45||moved)openNC();
  else if(typeof ccOpen==='function')ccOpen(true);
 });
})();

/* ---------- 10. 朋友圈 ---------- */
var MOM_POOL=[
 '今天路过那家旧书店，老板还是坐在同一个位置，连姿势都没变。',
 '下雨了。窗户上的水珠一颗追着一颗往下跑，我看了十分钟。',
 '便利店新出的那款咖啡，难喝得很有个性。',
 '把手机调成静音，世界突然安静下来，还不错。',
 '楼下的猫今天终于肯让我摸一下了，只一下。'
];
function seedMoments(){
 var M=S('mp-moments',null);
 if(M&&M.length)return M;
 M=[];
 var pool=contacts.filter(function(c){return c.kind!=='group'});
 pool.slice(0,3).forEach(function(c,i){
  M.push({id:'m'+(Date.now()+i),cid:c.id,name:c.name,avatar:c.avatar||'🙂',
   text:MOM_POOL[i%MOM_POOL.length],ts:Date.now()-i*3600000,likes:[],comments:[]});
 });
 SS('mp-moments',M);
 return M;
}
function renderMoments(){
 buildWX();
 var box=E('wxMomBody');if(!box)return;
 var M=seedMoments();
 if(!M.length){box.innerHTML='<div class="nc-empty">还没有动态</div>';return}
 box.innerHTML=M.map(function(m,i){
  var cms=(m.comments||[]).map(function(cm){
   return '<div class="wx-cm"><b>'+esc(cm.by)+'</b>：'+esc(cm.text)+'</div>';
  }).join('');
  var liked=(m.likes||[]).indexOf('我')>=0;
  return '<div class="wx-post" data-i="'+i+'">'
   +'<div class="wx-post-av">'+esc(m.avatar||'🙂')+'</div>'
   +'<div class="wx-post-main"><div class="wx-post-name">'+esc(m.name)+'</div>'
   +'<div class="wx-post-text">'+esc(m.text)+'</div>'
   +'<div class="wx-post-time">'+timeAgo(m.ts)+'</div>'
   +'<div class="wx-post-acts"><button data-act="like">'+(liked?'♥ 取消':'♡ 赞')+'</button>'
   +'<button data-act="cmt">评论</button></div>'
   +cms
   +'<div class="wx-post-input"><input placeholder="评论…" data-cm="'+i+'"><button data-act="send" data-i="'+i+'">发送</button></div>'
   +'</div></div>';
 }).join('');
 box.onclick=function(e){
  var b=e.target.closest('[data-act]');if(!b)return;
  var a=b.dataset.act,card=b.closest('.wx-post');
  var i=+(b.dataset.i!=null?b.dataset.i:card.dataset.i);
  var L=S('mp-moments',[]);var m=L[i];if(!m)return;
  if(a==='like'){
   m.likes=m.likes||[];
   var k=m.likes.indexOf('我');
   if(k>=0)m.likes.splice(k,1);else m.likes.push('我');
   SS('mp-moments',L);renderMoments();
  }
  if(a==='cmt'){var inp=card.querySelector('[data-cm]');if(inp)inp.focus()}
  if(a==='send'){
   var inp2=card.querySelector('[data-cm]');
   var txt=inp2?inp2.value.trim():'';
   if(!txt)return;
   m.comments=m.comments||[];
   m.comments.push({by:'我',text:txt,ts:Date.now()});
   SS('mp-moments',L);
   var c=contacts.find(function(x){return x.id===m.cid});
   if(c){
    var list=conversations[c.id]||(conversations[c.id]=[]);
    list.push({r:'u',t:'（你在朋友圈评论：'+txt+'）',ts:Date.now()});
    saveConversations();
    quietReply(c,'（你看到我的朋友圈评论，私聊回一句，不要提朋友圈三个字。）');
   }
   renderMoments();
   toast('已评论，她可能会私聊你');
  }
 };
}
async function quietReply(c,extra){
 try{
  var text=await callAI(buildMessagesFor(c,extra),null);
  if(!text)return;
  var list=conversations[c.id]||(conversations[c.id]=[]);
  list.push({r:'g',t:text,ts:Date.now()});
  saveConversations();
  c.unread=(c.unread||0)+1;saveContacts();
  if(E('wxListBody'))renderList();
  pushNotif(c,text);
  if(activeId===c.id&&E('wxChat')&&E('wxChat').classList.contains('on'))renderChatView();
 }catch(_){}
}
async function refreshMoments(){
 var pool=contacts.filter(function(c){return c.kind!=='group'});
 if(!pool.length)return;
 var c=pool[Math.floor(Math.random()*pool.length)];
 var txt='';
 try{
  if(cfg.key){
   txt=await callAI([{role:'system',content:'你扮演「'+(c.persona||c.name)+'」，写一条朋友圈，25 字以内，口语化，不加引号，不加解释。'}],null);
  }
 }catch(_){}
 if(!txt)txt=MOM_POOL[Math.floor(Math.random()*MOM_POOL.length)];
 var L=S('mp-moments',[]);
 L.unshift({id:'m'+Date.now(),cid:c.id,name:c.name,avatar:c.avatar||'🙂',text:txt,ts:Date.now(),likes:[],comments:[]});
 SS('mp-moments',L);
 renderMoments();
 toast('刷新了一条动态');
}

/* ---------- 11. 群聊 ---------- */
function ensureGP(){
 if(E('gp'))return;
 var d=document.createElement('div');d.id='gp';
 d.innerHTML='<div class="gp-box"><h3>选择群成员</h3><div class="gp-list" id="gpList"></div>'
  +'<button class="gp-ok" id="gpOk">创建群聊</button></div>';
 document.querySelector('.screen').appendChild(d);
 E('gpOk').onclick=function(){
  var ids=Array.prototype.slice.call(E('gpList').querySelectorAll('input:checked')).map(function(x){return x.value});
  if(ids.length<2){toast('至少选两个人');return}
  var id='g'+Date.now();
  var mems=ids.map(function(i){return contacts.find(function(c){return c.id===i})}).filter(Boolean);
  contacts.push({id:id,name:'群聊 · '+mems.map(function(m){return m.name}).join('、').slice(0,14),
   avatar:'👥',kind:'group',members:ids,ctx:24,autoSum:true});
  conversations[id]=[];
  saveContacts();saveConversations();
  E('gp').classList.remove('on');
  renderList();renderContactsPage();openConv(id);
  toast('群聊已创建');
 };
 d.onclick=function(e){if(e.target===d)d.classList.remove('on')};
}
function openGroupPicker(){
 ensureGP();
 var box=E('gpList');box.innerHTML='';
 contacts.filter(function(c){return c.kind!=='group'}).forEach(function(c){
  var l=document.createElement('label');l.className='gp-item';
  l.innerHTML='<input type="checkbox" value="'+c.id+'"><span>'+esc(c.avatar||'🙂')+'</span>'+esc(c.name);
  box.appendChild(l);
 });
 E('gp').classList.add('on');
}

/* ---------- 12. 语音输入 ---------- */
function setupMic(){
 var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 var mic=E('wxMic');if(!mic)return;
 if(!SR){mic.onclick=function(){toast('这个浏览器不支持语音输入')};return}
 var rec=new SR();rec.lang='zh-CN';rec.interimResults=true;rec.continuous=false;
 var on=false,base='';
 rec.onresult=function(e){
  var txt='';
  for(var i=e.resultIndex;i<e.results.length;i++)txt+=e.results[i][0].transcript;
  var inp=E('wxIn');inp.value=base+txt;E('wxSend').disabled=!inp.value.trim();
 };
 rec.onerror=function(e){toast(e.error==='not-allowed'?'麦克风权限被拒绝':'语音识别失败')};
 rec.onend=function(){on=false;mic.classList.remove('on')};
 mic.onclick=function(){
  if(on){try{rec.stop()}catch(_){}return}
  base=E('wxIn').value;
  try{rec.start();on=true;mic.classList.add('on');toast('请说话…')}catch(_){toast('启动失败')}
 };
}

/* ---------- 13. 初始化 ---------- */
contacts.forEach(function(c){
 if(!conversations[c.id])conversations[c.id]=[];
 if(!conversations[c.id].length&&c.firstMes)
  conversations[c.id].push({r:'g',t:c.firstMes,ts:Date.now()});
});
if(!conversations[activeId]||!conversations[activeId].length){
 var c0=activeContact();
 conversations[c0.id]=[{r:'g',t:c0.firstMes||c0.intro||'你好！',ts:Date.now()}];
}
saveConversations();
buildWX();
renderList();renderContactsPage();renderMe();
setTimeout(function(){toast('微信版已就绪')},600);
})();