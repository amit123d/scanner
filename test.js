(function(){
if(document.getElementById('qtest'))return;
const box=document.createElement('div');box.id='qtest';
box.style.cssText='position:fixed;top:60px;left:8px;width:180px;z-index:999999;background:rgba(0,0,20,.95);color:#d7ffe0;border:2px solid #00ccff;border-radius:10px;font:11px Arial;padding:7px;box-shadow:0 0 12px #00ccff;touch-action:none';
box.innerHTML='<div id="qtHead" style="display:flex;justify-content:space-between;cursor:move"><b style="color:#ffe600">SCAN TEST 4 👁️</b><button id="qtX">✕</button></div><div id="qtBody" style="line-height:1.6"></div><div style="margin-top:4px">দাম লেখো:<br><input id="qtPrice" type="number" step="any" placeholder="173.289" style="width:95px;font-size:13px;padding:3px"> <button id="qtGo" style="font-size:12px;padding:3px 7px">হিসাব</button></div><div id="qtOut" style="margin-top:4px;line-height:1.6;color:#ffe600"></div>';
document.body.appendChild(box);
document.getElementById('qtX').onclick=()=>box.remove();
let head=document.getElementById('qtHead'),drag=false,dx,dy;
function start(e){let p=e.touches?e.touches[0]:e;drag=true;dx=p.clientX-box.offsetLeft;dy=p.clientY-box.offsetTop;}
function move(e){if(!drag)return;let p=e.touches?e.touches[0]:e;box.style.left=(p.clientX-dx)+'px';box.style.top=(p.clientY-dy)+'px';}
function end(){drag=false;}
head.addEventListener('touchstart',start);head.addEventListener('mousedown',start);
document.addEventListener('touchmove',move);document.addEventListener('mousemove',move);
document.addEventListener('touchend',end);document.addEventListener('mouseup',end);
function scan(){
let t=document.body.textContent||'';
let pair=(t.match(/[A-Z]{3}\/[A-Z]{3}(?: \(OTC\))?/)||['পাওয়া যায়নি'])[0];
let pay=(t.match(/\b(8\d|9\d|100)%/)||['','নাই'])[1];
let time=(t.match(/\b\d{2}:\d{2}:\d{2}\b/g)||[]).sort().slice(-1)[0]||'নাই';
let canv=document.querySelectorAll('canvas').length;
let fractal=/FRACTAL/i.test(t)?'আছে ✅':'নাই ❌';
document.getElementById('qtBody').innerHTML=
'Pair: <b>'+pair+'</b><br>'+
'Payout: <b>'+pay+'%</b> '+(+pay>=90?'✅':'❌')+'<br>'+
'টাইম: <b>'+time+'</b><br>'+
'FRACTAL: <b>'+fractal+'</b><br>'+
'Canvas: <b>'+canv+'টা</b>';
}
scan();setInterval(scan,1000);
document.getElementById('qtGo').onclick=function(){
let p=parseFloat(document.getElementById('qtPrice').value);
let out=document.getElementById('qtOut');
if(isNaN(p)){out.innerHTML='আগে দাম লেখো';return;}
let step=p>500?2:p>50?0.1:p>5?0.01:0.001;
let round=Math.round(p/step)*step;
let dec=step<0.01?5:step<1?3:2;
let diff=p-round;
out.innerHTML='Round: <b>'+round.toFixed(dec)+'</b><br>'+
'দাম: <b>'+(diff>0?'উপরে ⬆️':diff<0?'নিচে ⬇️':'গায়ে')+'</b><br>'+
'দূরত্ব: <b>'+Math.abs(diff).toFixed(dec)+'</b><br>'+
(Math.abs(diff)<=step*0.15?'✅ কাছে আছে':'❌ দূরে');
};
})();
