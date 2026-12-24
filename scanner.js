(function(){
var old=document.getElementById('myVipScanner');
if(old){old.remove();return;}
var wrap=document.createElement('div');
wrap.id='myVipScanner';
wrap.innerHTML=
'<div style="position:fixed;inset:0;z-index:999997;pointer-events:none;border:3px solid transparent;border-image:linear-gradient(45deg,red,orange,yellow,green,cyan,blue,magenta) 1;box-shadow:inset 0 0 25px cyan"></div>'+
'<div id="msPanel" style="position:fixed;top:80px;left:10px;z-index:999999;background:linear-gradient(#0b2a5b,#061a3a);color:#fff;padding:10px;border-radius:14px;font-family:Arial;width:215px;border:1px solid #33ccff;box-shadow:0 0 20px #0099ff">'+
'<div id="msHead" style="cursor:move;text-align:center"><b>VIP PRO 💲</b> <span id="msMin" style="float:right;cursor:pointer;padding:0 6px">—</span><span id="msClose" style="float:right;cursor:pointer;padding:0 6px">✕</span><div style="font-size:10px;color:#9fd8ff">QUOTEX BINARY SCANNER</div></div>'+
'<div id="msBody" style="margin-top:8px;line-height:1.6;font-size:13px">Pair খুঁজছি...</div>'+
'</div>';
document.body.appendChild(wrap);
var timer,min=false,busy=false;
var panel=document.getElementById('msPanel'),body=document.getElementById('msBody');
document.getElementById('msClose').onclick=function(){clearInterval(timer);wrap.remove();};
document.getElementById('msMin').onclick=function(e){e.stopPropagation();min=!min;body.style.display=min?'none':'block';this.innerText=min?'+':'—';};
var drag=false,dx=0,dy=0,head=document.getElementById('msHead');
head.addEventListener('touchstart',function(e){drag=true;dx=e.touches[0].clientX-panel.offsetLeft;dy=e.touches[0].clientY-panel.offsetTop;});
document.addEventListener('touchmove',function(e){if(drag){panel.style.left=(e.touches[0].clientX-dx)+'px';panel.style.top=(e.touches[0].clientY-dy)+'px';}});
document.addEventListener('touchend',function(){drag=false;});
var crypto={BTC:'BTCUSDT',ETH:'ETHUSDT',SOL:'SOLUSDT',XRP:'XRPUSDT',DOGE:'DOGEUSDT',BNB:'BNBUSDT',LTC:'LTCUSDT',ADA:'ADAUSDT'};
var cur='BTC|ETH|SOL|XRP|DOGE|BNB|LTC|ADA|EUR|GBP|AUD|USD|JPY|CAD|CHF|NZD|BRL|INR|PKR|BDT|TRY|ZAR|MXN|ARS|COP|PHP|IDR|NGN|EGP|DZD|MAD|KES';
var pairRe=new RegExp('\\b('+cur+')\\s*\\/\\s*('+cur+'|USDT)\\b');
function detectPair(){
var best=null,bestScore=-1;
var els=document.querySelectorAll('div,span,a,button');
for(var i=0;i<els.length;i++){
var el=els[i];
if(el.children.length>3)continue;
var t=(el.innerText||'').trim();
if(t.length>30)continue;
var m=t.match(pairRe);
if(!m)continue;
var r=el.getBoundingClientRect();
if(r.width<30||r.height<10)continue;
if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)continue;
var st=getComputedStyle(el);
if(st.display==='none'||st.visibility==='hidden'||+st.opacity===0)continue;
var score=0;
if(r.top>innerHeight*0.55)score+=50;
score+=parseFloat(st.fontSize)||0;
if(score>bestScore){bestScore=score;best={base:m[1],quote:m[2],name:m[1]+'/'+m[2],otc:/OTC/i.test(t)};}
}
return best;
}
function fetchT(url,ms){
var c=new AbortController();
var id=setTimeout(function(){c.abort();},ms);
return fetch(url,{signal:c.signal}).then(function(r){clearTimeout(id);return r;});
}
async function getCandles(p){
if(crypto[p.base]&&(p.quote==='USD'||p.quote==='USDT')){
var r=await fetchT('https://api.binance.com/api/v3/klines?symbol='+crypto[p.base]+'&interval=1m&limit=100',6000);
var d=await r.json();
return d.map(function(c){return{o:+c[1],h:+c[2],l:+c[3],c:+c[4]};});
}
var sym=p.base+p.quote+'=X';
var url='https://query1.finance.yahoo.com/v8/finance/chart/'+sym+'?interval=1m&range=1d';
var proxies=[
'https://api.allorigins.win/raw?url='+encodeURIComponent(url),
'https://api.codetabs.com/v1/proxy?quest='+encodeURIComponent(url)
];
var lastErr=null;
for(var k=0;k<proxies.length;k++){
try{
var r2=await fetchT(proxies[k],6000);
var j=await r2.json();
var q=j.chart.result[0].indicators.quote[0],out=[];
for(var i=0;i<q.close.length;i++){
if(q.close[i]!=null)out.push({o:q.open[i],h:q.high[i],l:q.low[i],c:q.close[i]});
}
if(out.length>10)return out;
}catch(e){lastErr=e;}
}
throw lastErr||new Error('data nai');
}
async function scan(){
if(busy)return;
var p=detectPair();
if(!p){body.innerHTML='চার্টের পেয়ার পাইনি।';return;}
busy=true;
body.innerHTML='<b style="font-size:16px">'+p.name+'</b><br>Scanning...';
try{
var d=await getCandles(p);
var h=d.map(x=>x.h),l=d.map(x=>x.l),cl=d.map(x=>x.c),o=d.map(x=>x.o);
var price=cl[cl.length-1],highs=[],lows=[];
for(var i=2;i<d.length-2;i++){
if(h[i]>h[i-1]&&h[i]>h[i+1])highs.push(h[i]);
if(l[i]<l[i-1]&&l[i]<l[i+1])lows.push(l[i]);
}
var above=highs.filter(v=>v>price),below=lows.filter(v=>v<price);
var res=above.length?Math.min(...above):Math.max(...h);
var sup=below.length?Math.max(...below):Math.min(...l);
var i2=cl.length-2,bd=Math.abs(cl[i2]-o[i2]);
var upper=h[i2]-Math.max(cl[i2],o[i2]),lower=Math.min(cl[i2],o[i2])-l[i2];
var pattern='None',score=0;
if(lower>bd*2&&upper<bd){pattern='Bullish Pin Bar';score+=30;}
else if(upper>bd*2&&lower<bd){pattern='Bearish Pin Bar';score-=30;}
else if(cl[i2]>o[i2]){pattern='Bullish Candle';score+=15;}
else if(cl[i2]<o[i2]){pattern='Bearish Candle';score-=15;}
if((price-sup)/price*100<0.05)score+=25;
if((res-price)/price*100<0.05)score-=25;
var sig=score>=25?'<span style="color:#00ff88;font-size:22px">BUY 🟢⬆</span>':score<=-25?'<span style="color:#ff5555;font-size:22px">SELL 🔴⬇</span>':'<span style="font-size:22px">WAIT ⚪</span>';
body.innerHTML='<b style="font-size:16px">'+p.name+(p.otc?' OTC':'')+'</b><br>'+sig+'<br>Score: '+score+' | Time: 1 min<br>Price: '+price.toFixed(5)+'<br><span style="color:#f66">Resistance: '+res.toFixed(5)+'</span><br><span style="color:#6f9">Support: '+sup.toFixed(5)+'</span><br>Pattern: '+pattern;
}catch(e){
body.innerHTML='<b>'+p.name+'</b><br>Data আসছে না, আবার চেষ্টা করছি...<br><span style="font-size:11px">'+e.message+'</span>';
}
busy=false;
}
scan();timer=setInterval(scan,10000);
})();
