(function(){
var old=document.getElementById('myVipScanner');
if(old){old.remove();return;}
var box=document.createElement('div');
box.id='myVipScanner';
box.style='position:fixed;top:60px;right:10px;z-index:999999;background:#0d1117;color:#fff;padding:14px;border-radius:14px;font-family:Arial;width:250px;border:1px solid gold;box-shadow:0 4px 25px #000';
box.innerHTML='<b style="color:gold">MY VIP Scanner</b> <span id="msClose" style="float:right;cursor:pointer">✕</span><div id="msBody" style="margin:10px 0;line-height:1.6">Loading...</div>';
document.body.appendChild(box);
var timer;
document.getElementById('msClose').onclick=function(){clearInterval(timer);box.remove();};
async function scan(){
try{
var r=await fetch('https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=100');
var d=await r.json();
var h=d.map(c=>+c[2]),l=d.map(c=>+c[3]),cl=d.map(c=>+c[4]),o=d.map(c=>+c[1]);
var price=cl[cl.length-1];
var highs=[],lows=[];
for(var i=2;i<d.length-2;i++){
if(h[i]>h[i-1]&&h[i]>h[i+1])highs.push(h[i]);
if(l[i]<l[i-1]&&l[i]<l[i+1])lows.push(l[i]);
}
var res=Math.min(...highs.filter(v=>v>price));
var sup=Math.max(...lows.filter(v=>v<price));
var i2=cl.length-2;
var body=Math.abs(cl[i2]-o[i2]);
var upper=h[i2]-Math.max(cl[i2],o[i2]);
var lower=Math.min(cl[i2],o[i2])-l[i2];
var pattern='None',score=0;
if(lower>body*2&&upper<body){pattern='Bullish Pin Bar';score+=30;}
else if(upper>body*2&&lower<body){pattern='Bearish Pin Bar';score-=30;}
else if(cl[i2]>o[i2]){pattern='Bullish Candle';score+=15;}
else if(cl[i2]<o[i2]){pattern='Bearish Candle';score-=15;}
if((price-sup)/price*100<0.15)score+=25;
if((res-price)/price*100<0.15)score-=25;
var sig=score>=25?'UP 🟢':score<=-25?'DOWN 🔴':'WAIT ⚪';
document.getElementById('msBody').innerHTML='Price: <b>'+price+'</b><br><span style="color:#f66">Resistance: '+res.toFixed(2)+'</span><br><span style="color:#6f9">Support: '+sup.toFixed(2)+'</span><br>Pattern: '+pattern+'<br><b style="font-size:22px">'+sig+'</b> Score: '+score;
}catch(e){document.getElementById('msBody').innerText='Error: '+e.message;}
}
scan();
timer=setInterval(scan,3000);
})();
