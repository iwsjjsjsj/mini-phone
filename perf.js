/* 小手机性能优化插件：不改动原页面，只在运行时追加样式。
   用法：和 index.html 放在同一目录，在 index.html 的 </body> 前加一行
   <script src="perf.js"></script> */
(function () {
  if (document.getElementById('perf-plugin')) return;
  var css = [
    /* 1. 去掉毛玻璃模糊（手机上最耗性能） */
    '*{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
    '.cc{background:rgba(28,34,42,.96)!important}',
    /* 2. 打开应用时不再给主屏幕做 filter 模糊，应用盖住后直接不渲染 */
    '.home{transition:transform .3s,opacity .3s!important}',
    '.phone.inapp .home{transform:scale(.94)!important;filter:none!important;opacity:.3!important;visibility:hidden!important;transition:transform .3s,opacity .3s,visibility 0s .34s!important}',
    /* 3. 没打开的应用、控制中心、已解锁的锁屏不参与绘制 */
    '.app{visibility:hidden;contain:layout paint;transition:transform .34s cubic-bezier(.22,.8,.24,1),opacity .22s,visibility 0s .34s!important}',
    '.app.open{visibility:visible;transition-delay:0s!important}',
    '.cc{visibility:hidden;transition:transform .32s cubic-bezier(.22,.8,.24,1),visibility 0s .32s!important}',
    '.cc.open{visibility:visible;transition-delay:0s!important}',
    '.lock.off{visibility:hidden;transition:transform .35s ease,visibility 0s .35s!important}',
    /* 4. 去掉全屏反光层、壁纸过渡、过重阴影 */
    '.screen::after{display:none!important}',
    '.wp{transition:none!important}',
    '.phone{box-shadow:0 12px 30px rgba(0,0,0,.25)!important}',
    '.ico span{box-shadow:0 2px 5px rgba(0,0,0,.2)!important}',
    /* 5. 触控优化：去掉点击延迟、禁止橡皮筋回弹，屏幕单独成层 */
    'button,input,textarea{touch-action:manipulation}',
    'html,body{overscroll-behavior:none}',
    '.screen{transform:translateZ(0)}',
    '@media (prefers-reduced-motion:reduce){.app,.home,.cc,.nt,.lock{transition:none!important}}'
  ].join('\n');
  var s = document.createElement('style');
  s.id = 'perf-plugin';
  s.textContent = css;
  document.head.appendChild(s);
})();
