(function(){
var old=document.getElementById('myVipScanner');
if(old){old.remove();return;}
var wrap=document.createElement('div');
wrap.id='myVipScanner';
wrap.innerHTML=
'<div style="position:fixed;inset:0;z-index:999997;pointer-events:none;border:3px solid transparent;border-image:linear-gradient(45deg,red,orange,yellow,green,cyan,blue,magenta) 1;box-shadow:inset 0 0 25px cyan"></div>'+
'<div style="position:fixed;left:4%;right:4%;top:66%;z-index:999998;pointer-events:none;border-top:2px solid #00ff88;color:#00ff88;font-family:Arial;font-size:12px"><span style="letter-spacing:5px">●●●●●●●●</span> <span id="msSup"></span></div>'+
'<div id="msPanel" style="position:fixed;top:80px;left:10px;z-index:999999;background:linear-gradient(#0b2a5b,#061a3a);color:#fff;padding:10px;border-radius:14px;font-family:Arial;width:220px;border:1px solid #33ccff;box-shadow:0 0 20px #0099ff">'+
'<div id="msHead" style="cursor:move;text-align:center"><b>VIP PRO 💲</b> <span id="msMin" style="float:right;cursor:pointer;padding:0 6px">—</span><span id="msClose" style="float:right;cursor:pointer;padding:0 6px">✕</span><div style="font-size:10px;color:#9fd8ff">AI SIGNAL • NEXT CANDLE</div></div>'+
'<div id="msBody" style="margin-top:8px;line-height:1.6;font-size:13px">Scanning market...</div>'+
'</div>';
document.body.appendChild(wrap);
var timer,min=false,busy=false,locked=null,lockedMinute=-1,lastData=null;
var panel=document.getElementById('msPanel'),body=document.getElementById('msBody');
document.getElementById('msClose').onclick=function(){clearInterval(timer);wrap.remove();};
document.getElementById('msMin').onclick=function(e){e.stopPropagation();min=!min;body.style.display=min?'none':'block';this.innerText=min?'+':'—';};
var drag=false,dx=0,dy=0,head=document.getElementById('msHead');
head.addEventListener('touchstart',function(e){drag=true;dx=e.touches[0].clientX-panel.offsetLeft;dy=e.touches[0].clientY-panel.offsetTop;});
document.addEventListener('touchmove',function(e){if(drag){panel.style.left=(e.touches[0].clientX-dx)+'px';panel.style.top=(e.touches[0].clientY-dy)+'px';}});
document.addEventListener('touchend',function(){drag=false;});
var cur='BTC|ETH|SOL|XRP|DOGE|BNB|LTC|ADA|EUR|GBP|AUD|USD|JPY|CAD|CHF|NZD|BRL|INR|PKR|BDT|TRY|ZAR|MXN|PHP';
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
if(score>bestScore){bestScore=score;best={base:m[1],quote:m[2],name:m[1]+'/'+m[2]};}
}
return best;
}
var crypto={BTC:'BTCUSDT',ETH:'ETHUSDT',SOL:'SOLUSDT',XRP:'XRPUSDT',DOGE:'DOGEUSDT',BNB:'BNBUSDT',LTC:'LTCUSDT',ADA:'ADAUSDT'};
var leg={EUR:'EURUSD',GBP:'GBPUSD',AUD:'AUDUSD',CAD:'USDCAD',CHF:'USDCHF',JPY:'USDJPY'};
async function kraken(pair){
var r=await fetch('https://api.kraken.com/0/public/OHLC?pair='+pair+'&interval=1');
var j=await r.json();
if(j.error&&j.error.length)throw new Error(j.error[0]);
var k=Object.keys(j.result).filter(function(x){return x!=='last';})[0];
return j.result[k].slice(-100).map(function(c){return{o:+c[1],h:+c[2],l:+c[3],c:+c[4]};});
}
function invert(d){return d.map(function(c){return{o:1/c.o,h:1/c.l,l:1/c.h,c:1/c.c};});}
async function usdLeg(code){
if(code==='USD')return null;
var d=await kraken(leg[code]);
if(code==='CAD'||code==='CHF'||code==='JPY')return invert(d);
return d;
}
async function getCandles(p){
if(crypto[p.base]){
var r=await fetch('https://api.binance.com/api/v3/klines?symbol='+crypto[p.base]+'&interval=1m&limit=100');
var d=await r.json();
return d.map(function(c){return{o:+c[1],h:+c[2],l:+c[3],c:+c[4]};});
}
if((!leg[p.base]&&p.base!=='USD')||(!leg[p.quote]&&p.quote!=='USD'))
throw new Error('Ei pair-e data nai. EUR/USD, GBP/USD, AUD/USD, USD/JPY, EUR/JPY, GBP/JPY, BTC/USD kholo');
var legs=await Promise.all([usdLeg(p.base),usdLeg(p.quote)]);
var b=legs[0],q=legs[1];
var n=Math.min(b?b.length:999,q?q.length:999),out=[];
for(var i=0;i<n;i++){
var bc=b?b[b.length-n+i]:{o:1,h:1,l:1,c:1};
var qc=q?q[q.length-n+i]:{o:1,h:1,l:1,c:1};
out.push({o:bc.o/qc.o,h:bc.h/qc.l,l:bc.l/qc.h,c:bc.c/qc.c});
}
return out;
}
function analyze(p,d){
var h=d.map(x=>x.h),l=d.map(x=>x.l),cl=d.map(x=>x.c),o=d.map(x=>x.o);
var price=cl[cl.length-1];
var upF=null,downF=null;
for(var i=2;i<d.length-2;i++){
if(h[i]>h[i-1]&&h[i]>h[i-2]&&h[i]>h[i+1]&&h[i]>h[i+2])upF=h[i];
if(l[i]<l[i-1]&&l[i]<l[i-2]&&l[i]<l[i+1]&&l[i]<l[i+2])downF=l[i];
}
var res=upF||Math.max(...h),sup=downF||Math.min(...l);
var score=0;
var ema=function(a,n){var k=2/(n+1),e=a[0];for(var i=1;i<a.length;i++)e=a[i]*k+e*(1-k);return e;};
var trendUp=ema(cl,9)>ema(cl,21);
score+=trendUp?20:-20;
var i2=cl.length-2,bd=Math.abs(cl[i2]-o[i2]);
var upper=h[i2]-Math.max(cl[i2],o[i2]),lower=Math.min(cl[i2],o[i2])-l[i2];
var pattern='None';
if(lower>bd*2&&upper<bd){pattern='Bullish Pin Bar';score+=30;}
else if(upper>bd*2&&lower<bd){pattern='Bearish Pin Bar';score-=30;}
else if(cl[i2]>o[i2]){pattern='Bullish Candle';score+=15;}
else if(cl[i2]<o[i2]){pattern='Bearish Candle';score-=15;}
if(downF&&price>downF&&(price-downF)/price*100<0.05)score+=25;
if(upF&&price<upF&&(upF-price)/price*100<0.05)score-=25;
if(upF&&price>upF)score+=20;
if(downF&&price<downF)score-=20;
return{pair:p.name,price:price,res:res,sup:sup,upF:upF,downF:downF,pattern:pattern,trend:trendUp?'Uptrend ⬆':'Downtrend ⬇',score:score,conf:Math.min(95,50+Math.abs(score))};
}
function render(){
if(!lastData)return;
var a=lastData,now=new Date(),sec=now.getSeconds();
var remain=60-sec;
if(sec>=50&&lockedMinute!==now.getMinutes()){locked=a;lockedMinute=now.getMinutes();}
var show=(sec>=50&&locked)?locked:a;
var sig=show.score>=0?'<span style="color:#00ff88;font-size:22px">BUY 🟢⬆</span>':'<span style="color:#ff5555;font-size:22px">SELL 🔴⬇</span>';
var phase=sec>=50?'🔒 NEXT CANDLE SIGNAL LOCK':'🔍 Scanning... next candle in '+remain+'s';
document.getElementById('msSup').innerText='Support '+a.sup.toFixed(5);
body.innerHTML='<b style="font-size:16px">'+a.pair+'</b><br><span style="font-size:11px;color:#ffcc00">'+phase+'</span><br>AI SIGNAL<br>'+sig+'<br>Confidence: '+show.conf+'% | 1 min<br>Price: '+a.price.toFixed(5)+'<br><span style="color:#f66">▲ Fractal Resistance: '+a.res.toFixed(5)+'</span><br><span style="color:#6f9">▼ Fractal Support: '+a.sup.toFixed(5)+'</span><br>Pattern: '+a.pattern+'<br>Trend: '+a.trend;
}
async function scan(){
if(busy)return;
var p=detectPair();
if(!p){body.innerHTML='চার্টের পেয়ার পাইনি।';return;}
busy=true;
try{lastData=analyze(p,await getCandles(p));render();}
catch(e){body.innerHTML='<b>'+p.name+'</b><br><span style="font-size:12px">'+e.message+'</span>';}
busy=false;
}
scan();timer=setInterval(function(){scan();render();},1000);
})();
