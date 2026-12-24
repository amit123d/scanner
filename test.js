(function(){
if(document.getElementById('qtest'))return;
const box=document.createElement('div');box.id='qtest';
box.style.cssText='position:fixed;top:60px;left:8px;width:250px;z-index:999999;background:rgba(0,0,20,.95);color:#d7ffe0;border:2px solid #00ccff;border-radius:12px;font:12px Arial;padding:8px;box-shadow:0 0 15px #00ccff;touch-action:none';
box.innerHTML='<div id="qtHead" style="display:flex;justify-content:space-between;cursor:move"><b style="color:#ffe600">DISPLAY SCAN TEST 👁️</b><button id="qtX">✕</button></div><div id="qtBody" style="line-height:1.5;word-break:break-all"></div>';
document.body.appendChild(box);
const $=id=>document.getElementById(id);
$('qtX').onclick=()=>{box.remove();clearInterval(t);};
let drag=null;
$('qtHead').addEventListener('pointerdown',e=>{drag={x:e.clientX-box.offsetLeft,y:e.clientY-box.offsetTop};});
addEventListener('pointermove',e=>{if(drag){box.style.left=(e.clientX-drag.x)+'px';box.style.top=(e.clientY-drag.y)+'px';}});
addEventListener('pointerup',()=>drag=null);
function scan(){
let text=document.body.innerText||'';
let pairs=[...new Set(text.toUpperCase().match(/[A-Z]{3}\/[A-Z]{3}/g)||[])];
let times=[...new Set(text.match(/\b\d{1,2}:\d{2}(:\d{2})?\b/g)||[])];
let prices=text.match(/\b\d+\.\d{3,5}\b/g)||[];
let freq={};prices.forEach(p=>freq[p]=(freq[p]||0)+1);
let topPrices=Object.keys(freq).sort((a,b)=>freq[b]-freq[a]).slice(0,8);
let percents=[...new Set(text.match(/\d+(\.\d+)?%/g)||[])].slice(0,6);
$('qtBody').innerHTML=
'Title: '+document.title+'<br>'+
'Pair পেলো: <b style="color:#7df9ff">'+(pairs.join(', ')||'নাই')+'</b><br>'+
'Time পেলো: <b style="color:#ffe600">'+(times.join(', ')||'নাই')+'</b><br>'+
'Price পেলো: <b style="color:#00ff88">'+(topPrices.join(', ')||'নাই')+'</b><br>'+
'Payout %: '+(percents.join(', ')||'নাই')+'<br>'+
'মোট লেখা: '+text.length+' অক্ষর';
}
scan();let t=setInterval(scan,500);
})();
