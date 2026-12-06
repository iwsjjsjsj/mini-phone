
(function(){
  if(window.__MINIOS_FIX_V5__)return;
  window.__MINIOS_FIX_V5__=true;

  function E(id){return document.getElementById(id);}
  function $(s,r){return (r||document).querySelector(s);}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}

  /* ---------- 1. 样式注入 ---------- */
  if(!E('minios-fix-css')){
    var st=document.createElement('style');
    st.id='minios-fix-css';
    st.textContent=[
      '.wx.chatmode .wx-tabbar,.wx.chatmode .wx-tabs{display:none!important}',
      '.wx.chatmode .wx-pages{bottom:0!important}',
      '.wx.mommode .wx-tabbar,.wx.mommode .wx-tabs{display:none!important}',
      '.wx.mommode .wx-pages{bottom:0!important}',
      '.wx-av img{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}',
      '#cfgX{position:absolute;top:8px;right:10px;width:30px;height:30px;line-height:29px;text-align:center;border-radius:50%;background:rgba(0,0,0,.42);color:#fff;font-size:17px;z-index:99;cursor:pointer;display:none;-webkit-tap-highlight-color:transparent}',
      '#cfg.wxshow #cfgX{display:block}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- 2. 清理 #cfg 内重复表单字段 ---------- */
  (function(){
    var box=E('cfg');
    if(!box)return;
    var ids=['fp','fu','fm','fk','profileName','profileAvatar'];
    for(var i=0;i<ids.length;i++){
      var els=$$('#'+ids[i],box);
      for(var j=1;j<els.length;j++){
        if(els[j].parentNode)els[j].parentNode.removeChild(els[j]);
      }
    }
  })();

  /* ---------- 3. 保存角色时补回 kind / avatarImage ---------- */
  (function(){
    var fs=E('fs');
    if(!fs||fs.__fix5)return;
    fs.__fix5=true;
    fs.addEventListener('click',function(){
      var c=null;
      try{ c=(typeof activeContact==='function')?activeContact():null; }catch(e){}
      if(!c)return;
      var k=c.kind, a=c.avatarImage;
      setTimeout(function(){
        var c2=null;
        try{ c2=(typeof activeContact==='function')?activeContact():null; }catch(e){}
        if(!c2)return;
        if(!c2.kind)c2.kind=k||'ai';
        if(c2.avatarImage==null)c2.avatarImage=a||'';
        try{ if(typeof saveContacts==='function')saveContacts(); }catch(e){}
        try{ if(typeof drawContacts==='function')drawContacts(); }catch(e){}
      },0);
    },true);
  })();

  /* ---------- 4. 旧数据字段补全 ---------- */
  try{
    if(typeof contacts!=='undefined'&&contacts&&contacts.length){
      var ch=false;
      for(var i=0;i<contacts.length;i++){
        var c=contacts[i];
        if(!c.kind){c.kind='ai';ch=true;}
        if(c.avatarImage==null){c.avatarImage='';ch=true;}
      }
      if(ch&&typeof saveContacts==='function')saveContacts();
    }
  }catch(e){}

  /* ---------- 5. 状态栏下滑不连带打开控制中心 ---------- */
  (function(){
    var bar=$('.status');
    if(!bar||bar.__fix5)return;
    bar.__fix5=true;
    var y0=0,moved=0;
    bar.addEventListener('touchstart',function(e){
      if(e.touches&&e.touches[0])y0=e.touches[0].clientY;
      moved=0;
    },{passive:true});
    bar.addEventListener('touchmove',function(e){
      if(e.touches&&e.touches[0]){
        var d=Math.abs(e.touches[0].clientY-y0);
        if(d>moved)moved=d;
      }
    },{passive:true});
    bar.addEventListener('click',function(e){
      if(moved>12){
        e.stopPropagation();
        e.stopImmediatePropagation();
        moved=0;
      }
    },true);
  })();

  /* ---------- 6. 进会话/朋友圈时给 .wx 切模式类 ---------- */
  (function(){
    var wx=$('.wx');
    if(!wx||wx.__fix5)return;
    wx.__fix5=true;
    function sync(){
      var chat=E('wxChat'),mom=E('wxMom');
      wx.classList.toggle('chatmode',!!(chat&&chat.classList.contains('on')));
      wx.classList.toggle('mommode',!!(mom&&mom.classList.contains('on')));
    }
    try{
      var mo=new MutationObserver(sync);
      var a=E('wxChat'),b=E('wxMom');
      if(a)mo.observe(a,{attributes:true,attributeFilter:['class']});
      if(b)mo.observe(b,{attributes:true,attributeFilter:['class']});
    }catch(e){}
    sync();
  })();

  /* ---------- 7. 头像图片渲染 ---------- */
  (function(){
    var AV={};
    function norm(s){return String(s==null?'':s).replace(/\uFE0F/g,'').trim();}
    function paint(){
      try{
        if(typeof contacts==='undefined'||!contacts)return;
        var map={};
        for(var i=0;i<contacts.length;i++){
          var c=contacts[i];
          map[norm(c.name)]=c;
          if(c.id)map[norm(c.id)]=c;
        }
        var nodes=$$('.wx-av');
        for(var k=0;k<nodes.length;k++){
          var el=nodes[k];
          if(el.__fix5)continue;
          var host=el.parentNode,name='';
          if(host){
            var sib=host.querySelector('.wx-name,.wx-nm,.wx-nick');
            if(sib)name=norm(sib.textContent);
            if(!name&&host.textContent)name=norm(host.textContent).slice(0,12);
          }
          var c=map[name];
          var src='';
          if(c)src=c.avatarImage||AV[norm(c.avatar)]||'';
          if(!src)continue;
          el.__fix5=true;
          el.textContent='';
          var im=document.createElement('img');
          im.src=src; im.alt='';
          el.appendChild(im);
        }
      }catch(e){}
    }
    var t=null;
    try{
      var mo=new MutationObserver(function(){
        if(t)return;
        t=setTimeout(function(){t=null;paint();},120);
      });
      mo.observe(document.body,{childList:true,subtree:true});
    }catch(e){}
    setTimeout(paint,300);
  })();

  /* ---------- 8. #cfg 关闭键 ---------- */
  (function(){
    var box=E('cfg');
    if(!box||E('cfgX'))return;
    try{
      if(getComputedStyle(box).position==='static')box.style.position='relative';
    }catch(e){}
    var x=document.createElement('div');
    x.id='cfgX';
    x.textContent='\u2715';
    x.onclick=function(ev){
      if(ev)ev.stopPropagation();
      box.classList.remove('wxshow');
    };
    box.appendChild(x);
  })();

})();
