(function(){
var old=document.getElementById('myVipScanner');
if(old){old.remove();return;}
var wrap=document.createElement('div');
wrap.id='myVipScanner';
wrap.innerHTML=
'<div style="position:fixed;inset:0;z-index:999997;pointer-events:none;border:3px solid transparent;border-image:linear-gradient(45deg,red,orange,yellow,green,cyan,blue,magenta) 1;box-shadow:inset 0 0 25px cyan"></div>'+
'<div id="msLine" style="position:fixed;left:5%;right:5%;top:68%;z-index:999998;pointer-events:none;border-top:2px solid #00ff88;color:#00ff88;font-family:Arial;font-size:12px"><span style="letter-spacing:6px">●●●●●●●●</span> <span id="msSup"></span></div>'+
'<div style="position:fixed;top:90px;left:50%;transform:translateX(-50%);z-index:999999;background:linear-gradient(#0b2a5b,#061a3a);color:#fff;padding:14px;border-radius:16px;font-family:Arial;width:260px;border:1px solid #33ccff;box-shadow:0 0 25px #0099ff;text-align:center">'+
'<b>MY VIP PRO</b> <span id="msClose" style="float:right;cursor:pointer">✕</span>'+
'<div style="font-size:11px;color:#9fd8ff">SECURE CONNECT</div>'+
'<div id="msBody" style="margin:10px 0;line-height:1.7;text-align:left">Loading...</div>'+
'<button style="width:100%;padding:10px;border:0;border-radius:10px;background:#1188ff;color:#fff;font-weight:bold">CONNECTING</button>'+
'<button style="width:100%;padding:10px;margin-top:8px;border:0;border-radius:10px;background:#0a5c36;color:#fff;font-weight:bold">VERIFY</button>'+
'</div>';
document.body.appendChild(wrap);
var timer;
document.getElementById('msClose').onclick=function(){clearInterval(timer);wrap.remove();};
async function scan(){
try{
var r=await fetch('https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=100');
var d=await r.json();
var h=d.map(c=>+c[2]),l=d.map(c=>+c[3]),cl=d.map(c=>+c[4]),o=d.map(c=>+c[1]);
var price=cl[cl.length-1],highs=[],lows=[];
for(var i=2;i<d.length-2;i++){
if(h[i]>h[i-1]&&h[i]>h[i+1])highs.push(h[i]);
if(l[i]<l[i-1]&&l[i]<l[i+1])lows.push(l[i]);
}
var above=highs.filter(v=>v>price),below=lows.filter(v=>v<price);
var res=above.length?Math.min(...above):Math.max(...h);
var sup=below.length?Math.max(...below):Math.min(...l);
var i2=cl.length-2,body=Math.abs(cl[i2]-o[i2]);
var upper=h[i2]-Math.max(cl[i2],o[i2]),lower=Math.min(cl[i2],o[i2])-l[i2];
var pattern='None',score=0;
if(lower>body*2&&upper<body){pattern='Bullish Pin Bar';score+=30;}
else if(upper>body*2&&lower<body){pattern='Bearish Pin Bar';score-=30;}
else if(cl[i2]>o[i2]){pattern='Bullish Candle';score+=15;}
else if(cl[i2]<o[i2]){pattern='Bearish Candle';score-=15;}
if((price-sup)/price*100<0.15)score+=25;
if((res-price)/price*100<0.15)score-=25;
var sig=score>=25?'UP 🟢':score<=-25?'DOWN 🔴':'WAIT ⚪';
document.getElementById('msSup').innerText='Support '+sup.toFixed(2);
document.getElementById('msBody').innerHTML='Price: <b>'+price+'</b><br><span style="color:#f66">Resistance: '+res.toFixed(2)+'</span><br><span style="color:#6f9">Support: '+sup.toFixed(2)+'</span><br>Pattern: '+pattern+'<br><b style="font-size:22px">'+sig+'</b> Score: '+score;
}catch(e){document.getElementById('msBody').innerText='Error: '+e.message;}
}
scan();timer=setInterval(scan,3000);
})();
