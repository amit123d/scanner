(function(){
var old=document.getElementById('myVipScanner');
if(old){old.remove();return;}
var wrap=document.createElement('div');
wrap.id='myVipScanner';
wrap.innerHTML=
'<div style="position:fixed;inset:0;z-index:999997;pointer-events:none;border:3px solid transparent;border-image:linear-gradient(45deg,red,orange,yellow,green,cyan,blue,magenta) 1;box-shadow:inset 0 0 25px cyan"></div>'+
'<div id="msPanel" style="position:fixed;top:80px;left:10px;z-index:999999;background:linear-gradient(#0b2a5b,#061a3a);color:#fff;padding:10px;border-radius:14px;font-family:Arial;width:215px;border:1px solid #33ccff;box-shadow:0 0 20px #0099ff">'+
'<div id="msHead" style="cursor:move;text-align:center"><b>VIP PRO 💲</b> <span id="msMin" style="float:right;cursor:pointer;padding:0 6px">—</span><span id="msClose" style="float:right;cursor:pointer;padding:0 6px">✕</span><div style="font-size:10px;color:#9fd8ff">QUOTEX BINARY SCANNER</div></div>'+
'<div id="msBody" style="margin-top:8px;line-height:1.6;font-size:13px">শুরু হচ্ছে...</div>'+
'</div>';
document.body.appendChild(wrap);
var timer,min=false,ticks=[],lastPair='';
var panel=document.getElementById('msPanel'),body=document.getElementById('msBody');
document.getElementById('msClose').onclick=function(){clearInterval(timer);wrap.remove();};
document.getElementById('msMin').onclick=function(e){e.stopPropagation();min=!min;body.style.display=min?'none':'block';this.innerText=min?'+':'—';};
var drag=false,dx=0,dy=0,head=document.getElementById('msHead');
head.addEventListener('touchstart',function(e){drag=true;dx=e.touches[0].clientX-panel.offsetLeft;dy=e.touches[0].clientY-panel.offsetTop;});
document.addEventListener('touchmove',function(e){if(drag){panel.style.left=(e.touches[0].clientX-dx)+'px';panel.style.top=(e.touches[0].clientY-dy)+'px';}});
document.addEventListener('touchend',function(){drag=false;});
var cur='BTC|ETH|SOL|XRP|DOGE|BNB|LTC|ADA|EUR|GBP|AUD|USD|JPY|CAD|CHF|NZD|BRL|INR|PKR|BDT|TRY|ZAR|MXN|ARS|COP|PHP|IDR|NGN|EGP|DZD|MAD|KES';
var pairRe=new RegExp('\\b('+cur+')\\s*\\/\\s*('+cur+'|USDT)\\b');
function detectPair(){
var best=null,bestScore=-1,els=document.querySelectorAll('div,span,a,button');
for(var i=0;i<els.length;i++){
var el=els[i];
if(el.children.length>3)continue;
var t=(el.innerText||'').trim();
if(t.length>30)continue;
var m=t.match(pairRe);
if(!m)continue;
var r=el.getBoundingClientRect();
if(r.width<30||r.height<10||r.bottom<0||r.top>innerHeight)continue;
var st=getComputedStyle(el);
if(st.display==='none'||st.visibility==='hidden')continue;
var score=(r.top>innerHeight*0.55?50:0)+(parseFloat(st.fontSize)||0);
if(score>bestScore){bestScore=score;best=m[1]+'/'+m[2];}
}
return best;
}
function detectPrice(){
var best=null,bestScore=-1,els=document.querySelectorAll('div,span');
for(var i=0;i<els.length;i++){
var el=els[i];
if(el.children.length>0)continue;
var t=(el.innerText||'').trim();
if(!/^\d{1,6}\.\d{2,6}$/.test(t))continue;
var r=el.getBoundingClientRect();
if(r.left<innerWidth*0.65||r.top<80||r.top>innerHeight*0.72)continue;
var st=getComputedStyle(el);
var score=0;
if(st.backgroundColor&&st.backgroundColor!=='rgba(0, 0, 0, 0)'&&st.backgroundColor!=='transparent')score+=50;
score+=parseFloat(st.fontSize)||0;
if(score>bestScore){bestScore=score;best=parseFloat(t);}
}
return best;
}
function scan(){
var pair=detectPair()||'Pair';
if(pair!==lastPair){lastPair=pair;ticks=[];}
var price=detectPrice();
if(price==null){body.innerHTML='<b>'+pair+'</b><br>চার্টের দাম পাচ্ছি না...';return;}
var now=Date.now();
ticks.push({t:now,p:price});
ticks=ticks.filter(function(x){return now-x.t<300000;});
var age=(now-ticks[0].t)/1000;
if(age<30){
body.innerHTML='<b style="font-size:16px">'+pair+'</b><br>Price: '+price+'<br>Data জমাচ্ছি... '+Math.ceil(30-age)+'s<br><span style="font-size:11px;color:#9fd8ff">তারপর সিগন্যাল আসবে</span>';
return;
}
var prices=ticks.map(function(x){return x.p;});
var res=Math.max.apply(null,prices),sup=Math.min.apply(null,prices);
var recent=ticks.filter(function(x){return now-x.t<30000;});
var before=ticks.filter(function(x){return now-x.t>=30000&&now-x.t<90000;});
var avg=function(a){return a.reduce(function(s,x){return s+x.p;},0)/a.length;};
var score=0,trend='Sideways';
if(before.length>5){
var diff=(avg(recent)-avg(before))/price*100;
if(diff>0.005){score+=30;trend='Uptrend ⬆';}
else if(diff<-0.005){score-=30;trend='Downtrend ⬇';}
}
var range=res-sup;
if(range>0){
var pos=(price-sup)/range;
if(pos<0.15)score+=25;
else if(pos>0.85)score-=25;
}
var last5=recent.slice(-5),up=0,down=0;
for(var i=1;i<last5.length;i++){if(last5[i].p>last5[i-1].p)up++;else if(last5[i].p<last5[i-1].p)down++;}
if(up>=3)score+=15;
else if(down>=3)score-=15;
var sig=score>=25?'<span style="color:#00ff88;font-size:22px">BUY 🟢⬆</span>':score<=-25?'<span style="color:#ff5555;font-size:22px">SELL 🔴⬇</span>':'<span style="font-size:22px">WAIT ⚪</span>';
body.innerHTML='<b style="font-size:16px">'+pair+'</b><br>'+sig+'<br>Score: '+score+' | Time: 1 min<br>Price: '+price+'<br><span style="color:#f66">Resistance: '+res+'</span><br><span style="color:#6f9">Support: '+sup+'</span><br>Trend: '+trend;
}
scan();timer=setInterval(scan,1000);
})();
