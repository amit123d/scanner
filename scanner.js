(function(){
var old=document.getElementById('myVipScanner');
if(old){old.remove();return;}
var wrap=document.createElement('div');
wrap.id='myVipScanner';
wrap.innerHTML=
'<div style="position:fixed;inset:0;z-index:999997;pointer-events:none;border:3px solid transparent;border-image:linear-gradient(45deg,red,orange,yellow,green,cyan,blue,magenta) 1;box-shadow:inset 0 0 25px #00ff88"></div>'+
'<div id="msPanel" style="position:fixed;top:70px;right:8px;z-index:999999;background:linear-gradient(#0a2e1a,#051a0e);color:#eafff2;padding:12px;border-radius:18px;font-family:Arial;width:250px;border:1px solid #00ff88;box-shadow:0 0 25px #00aa55">'+
'<div id="msHead" style="cursor:move"><b>VIP PRO 💲 AI</b> <span style="color:#00ff88;font-size:10px">● LIVE</span> <span id="msMin" style="float:right;cursor:pointer;padding:0 5px">—</span><span id="msClose" style="float:right;cursor:pointer;padding:0 5px">✕</span></div>'+
'<div id="msBody" style="margin-top:10px;line-height:1.5;font-size:13px">AI Scanning...</div>'+
'</div>';
document.body.appendChild(wrap);
var timer,min=false,busy=false,lastData=null,locked=null,lockedMinute=-1,pending=null;
var wins=+localStorage.getItem('vipWins')||0;
var losses=+localStorage.getItem('vipLosses')||0;
var history=[];
var panel=document.getElementById('msPanel'),body=document.getElementById('msBody');
document.getElementById('msClose').onclick=function(){clearInterval(timer);wrap.remove();};
document.getElementById('msMin').onclick=function(e){e.stopPropagation();min=!min;body.style.display=min?'none':'block';this.innerText=min?'+':'—';};
var drag=false,dx=0,dy=0,head=document.getElementById('msHead');
head.addEventListener('touchstart',function(e){drag=true;dx=e.touches[0].clientX-panel.offsetLeft;dy=e.touches[0].clientY-panel.offsetTop;});
document.addEventListener('touchmove',function(e){if(drag){panel.style.left=(e.touches[0].clientX-dx)+'px';panel.style.top=(e.touches[0].clientY-dy)+'px';panel.style.right='auto';}});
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
function ema(a,n){var k=2/(n+1),e=a[0];for(var i=1;i<a.length;i++)e=a[i]*k+e*(1-k);return e;}
function analyze(p,d){
var h=d.map(x=>x.h),l=d.map(x=>x.l),cl=d.map(x=>x.c),o=d.map(x=>x.o);
var price=cl[cl.length-1],upF=null,downF=null,score=0,reasons=[];
for(var i=2;i<d.length-2;i++){
if(h[i]>h[i-1]&&h[i]>h[i-2]&&h[i]>h[i+1]&&h[i]>h[i+2])upF=h[i];
if(l[i]<l[i-1]&&l[i]<l[i-2]&&l[i]<l[i+1]&&l[i]<l[i+2])downF=l[i];
}
var res=upF||Math.max(...h),sup=downF||Math.min(...l);
var trendUp=ema(cl,9)>ema(cl,21);
score+=trendUp?20:-20;reasons.push(trendUp?'Trend Up':'Trend Down');
var gain=0,loss=0;
for(var i=cl.length-14;i<cl.length;i++){var df=cl[i]-cl[i-1];if(df>0)gain+=df;else loss-=df;}
var rsi=loss===0?100:100-100/(1+gain/loss);
if(rsi<30){score+=20;reasons.push('RSI Oversold');}
else if(rsi>70){score-=20;reasons.push('RSI Overbought');}
else if(rsi>55)score+=8;
else if(rsi<45)score-=8;
var last20=cl.slice(-20),mean=last20.reduce(function(s,v){return s+v;},0)/20;
var sd=Math.sqrt(last20.reduce(function(s,v){return s+(v-mean)*(v-mean);},0)/20);
if(price<mean-2*sd){score+=15;reasons.push('BB Lower');}
else if(price>mean+2*sd){score-=15;reasons.push('BB Upper');}
var i2=cl.length-2,bd=Math.abs(cl[i2]-o[i2]);
var upper=h[i2]-Math.max(cl[i2],o[i2]),lower=Math.min(cl[i2],o[i2])-l[i2];
var pattern='No pattern';
if(lower>bd*2&&upper<bd){pattern='Bullish Pin Bar';score+=25;reasons.push(pattern);}
else if(upper>bd*2&&lower<bd){pattern='Bearish Pin Bar';score-=25;reasons.push(pattern);}
else if(bd>0&&upper<bd*0.3&&lower<bd*0.3){pattern=cl[i2]>o[i2]?'Momentum ↑':'Momentum ↓';score+=cl[i2]>o[i2]?18:-18;reasons.push(pattern);}
else if(cl[i2]>o[i2])score+=10;
else if(cl[i2]<o[i2])score-=10;
if(downF&&price>downF&&(price-downF)/price*100<0.05){score+=20;reasons.push('Fractal Support');}
if(upF&&price<upF&&(upF-price)/price*100<0.05){score-=20;reasons.push('Fractal Resistance');}
if(upF&&price>upF)score+=15;
if(downF&&price<downF)score-=15;
var buyPct=Math.max(5,Math.min(95,50+score/2));
return{pair:p.name,price:price,res:res,sup:sup,pattern:pattern,trend:trendUp?'Up':'Down',last:cl[i2]>=o[i2]?'Bullish':'Bearish',rsi:rsi,score:score,buyPct:Math.round(buyPct),reasons:reasons};
}
function box(label,value,color){
return '<div style="display:inline-block;width:47%;background:#0d3d22;border:1px solid #1d6b3d;border-radius:10px;padding:6px;margin:2px;box-sizing:border-box;vertical-align:top"><div style="font-size:10px;color:#9fe8bb">'+label+'</div><b style="color:'+(color||'#fff')+'">'+value+'</b></div>';
}
function pad(n){return(n<10?'0':'')+n;}
function render(){
if(!lastData)return;
var a=lastData,now=new Date(),sec=now.getSeconds(),remain=60-sec;
if(pending&&now.getTime()>pending.until){
var won=(pending.dir>0&&a.price>pending.price)||(pending.dir<0&&a.price<pending.price);
if(won)wins++;else losses++;
localStorage.setItem('vipWins',wins);localStorage.setItem('vipLosses',losses);
history.unshift((pending.dir>0?'BUY':'SELL')+(won?' ✓':' ✗'));
history=history.slice(0,6);
pending=null;
}
if(sec>=50&&lockedMinute!==now.getMinutes()){
locked=a;lockedMinute=now.getMinutes();
pending={dir:a.buyPct>=50?1:-1,price:a.price,until:now.getTime()+(remain+55)*1000};
}
var show=(sec>=50&&locked)?locked:a;
var buy=show.buyPct>=50;
var sig=buy?'<span style="color:#00ff88">BUY 🟢⬆</span>':'<span style="color:#ff6666">SELL 🔴⬇</span>';
var head2=sec>=50?'NEXT CANDLE<br>'+sig:'🔍 AI SCANNING';
var clock=pad(now.getHours())+':'+pad(now.getMinutes())+':'+pad(sec);
var total=wins+losses,rate=total?Math.round(wins/total*100):0;
body.innerHTML=
'<div style="text-align:center;background:#0d3d22;border-radius:12px;padding:6px"><span style="font-size:10px;color:#9fe8bb">WINS</span> <b style="color:#00ff88;font-size:20px">'+wins+'</b> | <span style="font-size:10px;color:#9fe8bb">LOSSES</span> <b style="color:#ff6666;font-size:20px">'+losses+'</b><div style="font-size:10px;color:#9fe8bb">Win Rate '+rate+'%</div></div>'+
'<div style="margin:6px 0"><b>'+a.pair+'</b> <span style="float:right;font-size:12px;color:#ffcc00">🕐 '+clock+'</span><br><span style="font-size:11px;color:#9fe8bb">Next candle in '+remain+'s</span></div>'+
'<div style="text-align:center;background:#0a3520;border:1px solid #00aa55;border-radius:14px;padding:10px;font-size:20px;font-weight:bold">'+head2+'</div>'+
'<div style="font-size:12px;margin-top:6px">Prediction: <b style="color:#00ff88">BUY '+show.buyPct+'%</b> | <b style="color:#ff6666">SELL '+(100-show.buyPct)+'%</b></div>'+
'<div style="background:#123d24;border-radius:8px;height:8px;margin:4px 0"><div style="background:#00ff88;height:8px;border-radius:8px;width:'+show.buyPct+'%"></div></div>'+
box('Trend',a.trend,a.trend==='Up'?'#00ff88':'#ff6666')+
box('Last candle',a.last,a.last==='Bullish'?'#00ff88':'#ff6666')+
box('Pattern',a.pattern)+
box('RSI',a.rsi.toFixed(0))+
'<div style="font-size:11px;color:#9fe8bb">AI: '+a.reasons.join(' • ')+'</div>'+
'<div style="font-size:12px;margin-top:4px">Price: '+a.price.toFixed(5)+'<br><span style="color:#f99">▲ Resistance: '+a.res.toFixed(5)+'</span><br><span style="color:#9f9">▼ Support: '+a.sup.toFixed(5)+'</span></div>'+
(history.length?'<div style="font-size:11px;margin-top:4px">History: '+history.join(' | ')+'</div>':'')+
'<div style="text-align:center;font-size:9px;color:#7fb894;margin-top:6px">Not a trading recommendation</div>';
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
