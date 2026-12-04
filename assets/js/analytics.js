/* アクセス解析（Google アナリティクス 4）
   - config.js の gaId が空のとき、またはこの端末で停止されているときは読み込まない
   - Google シグナルと広告のパーソナライズは使わない
   - 記録機能の内容や個人を識別できる情報は送らない（送るのはページの表示だけ） */
(function(){
  'use strict';
  var ID=(window.SITE&&window.SITE.gaId)||'';
  var OFF_KEY='petitpla-ga-off';
  var loaded=false;
  window.dataLayer=window.dataLayer||[];
  function gtag(){window.dataLayer.push(arguments);}

  function isOff(){try{return localStorage.getItem(OFF_KEY)==='true';}catch(e){return false;}}

  function load(){
    if(loaded||!ID)return;
    loaded=true;
    window['ga-disable-'+ID]=false;
    var s=document.createElement('script');
    s.async=true;
    s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ID);
    document.head.appendChild(s);
    gtag('js',new Date());
    gtag('config',ID,{
      send_page_view:false,
      allow_google_signals:false,
      allow_ad_personalization_signals:false
    });
  }

  /* 停止したときに、この端末に残っている Google アナリティクスの Cookie（_ga で始まるもの）を消す */
  function clearCookies(){
    var parts=location.hostname.split('.');
    document.cookie.split(';').forEach(function(c){
      var name=c.split('=')[0].trim();
      if(!/^_ga/.test(name))return;
      document.cookie=name+'=; Max-Age=0; path=/';
      for(var i=0;i<parts.length;i++){
        var d=parts.slice(i).join('.');
        document.cookie=name+'=; Max-Age=0; path=/; domain='+d;
        document.cookie=name+'=; Max-Age=0; path=/; domain=.'+d;
      }
    });
  }

  window.PPAnalytics={
    /* この端末でアクセス解析が有効か */
    enabled:function(){return !isOff();},
    setEnabled:function(on){
      try{on?localStorage.removeItem(OFF_KEY):localStorage.setItem(OFF_KEY,'true');}catch(e){}
      if(!ID)return;
      if(on){window['ga-disable-'+ID]=false;load();}
      else{window['ga-disable-'+ID]=true;clearCookies();}
    },
    /* ページの表示を1回送る */
    page:function(title){
      if(!loaded||isOff())return;
      gtag('event','page_view',{page_title:title,page_location:location.href});
    }
  };

  if(ID&&!isOff())load();
})();
