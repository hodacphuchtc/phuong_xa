// CSS + JS của mẫu trình chiếu. Mỗi trang là khung 1280×720 được co giãn cho vừa màn hình; in ra đúng khổ đó.
export const CSS = `
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{height:100%}body{font-family:"Be Vietnam Pro","Segoe UI","Helvetica Neue",Arial,sans-serif;color:var(--chu);background:#0b140f;overflow:hidden}
#san{position:fixed;inset:0}
.tr{position:absolute;left:50%;top:50%;width:1280px;height:720px;margin:-360px 0 0 -640px;transform:scale(var(--tl,1));background:radial-gradient(1100px 500px at 100% 0,var(--nhat),transparent 70%),var(--nen);overflow:hidden;visibility:hidden;opacity:0;transition:opacity .45s,visibility .45s}
.tr.hien{visibility:visible;opacity:1}
.tr footer{position:absolute;left:0;right:0;bottom:0;height:42px;display:flex;justify-content:space-between;align-items:center;padding:0 48px;font-size:13px;font-weight:700;letter-spacing:.08em;color:#fff;background:linear-gradient(90deg,var(--dam),var(--chinh));border-top:4px solid var(--diem)}
.logo{display:inline-grid;place-items:center;background-color:#fff;background-position:center;background-repeat:no-repeat;background-size:92%;border-radius:50%;flex:none;box-shadow:0 10px 26px rgba(0,0,0,.18)}.logo.nho{width:76px;height:76px}.logo.to{width:156px;height:156px}
.dau{display:flex;align-items:center;gap:20px;padding:30px 48px 0}.dau .td{flex:1;min-width:0}.dau h2{font-size:36px;line-height:1.2;color:var(--chinh);font-weight:800}
.dau h2::after{content:"";display:block;width:90px;height:6px;border-radius:9px;background:linear-gradient(90deg,var(--diem),var(--sang));margin-top:8px}.dau p{font-size:17px;color:var(--phu);margin-top:6px}
.nhans{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.nhan{background:var(--diem);color:#3a2a00;font-weight:800;font-size:13px;border-radius:99px;padding:5px 14px;letter-spacing:.05em}.nhan.do{background:#b91c1c;color:#fff}
.than{position:absolute;left:48px;right:48px;top:146px;bottom:62px;display:flex;flex-direction:column;justify-content:center;perspective:1200px}
.bia{background:radial-gradient(900px 600px at 50% 0,var(--sang),transparent 60%),linear-gradient(160deg,var(--chinh),var(--dam));color:#fff}
.bia footer{background:rgba(0,0,0,.25)}
.bia-giua{position:absolute;inset:0 0 42px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 110px;z-index:2}
.bia .cq{font-size:18px;letter-spacing:.14em;font-weight:600;margin-top:4px;opacity:.9}.bia .cq.dam{font-weight:800;font-size:22px;opacity:1}.bia .logo{margin-bottom:18px}
.bia h1{font-size:54px;line-height:1.18;margin:22px 0 12px;font-weight:800;text-shadow:0 6px 24px rgba(0,0,0,.3)}.bia .phu{font-size:22px;opacity:.92;max-width:900px}.bia .ngay{margin-top:22px;font-style:italic;font-size:17px;color:var(--diem)}.bia .nhans{margin-top:14px}
.khoi{position:absolute;display:block;border-radius:34px;background:linear-gradient(145deg,rgba(255,255,255,.2),rgba(255,255,255,.02));box-shadow:inset 2px 2px 0 rgba(255,255,255,.25),18px 26px 50px rgba(0,0,0,.28);animation:noi 9s ease-in-out infinite}
.k1{width:230px;height:230px;left:-50px;top:-40px;--x:28deg}.k2{width:170px;height:170px;right:80px;top:90px;--x:-24deg;animation-delay:-3s}.k3{width:260px;height:260px;right:-70px;bottom:-40px;--x:18deg;animation-delay:-6s}
@keyframes noi{0%,100%{transform:rotate(var(--x)) translateY(0)}50%{transform:rotate(calc(var(--x) + 8deg)) translateY(-20px)}}
.o-so{display:grid;grid-template-columns:repeat(3,1fr);gap:34px}.o-so.n4{grid-template-columns:repeat(4,1fr)}.o-so.n2{grid-template-columns:repeat(2,1fr)}.o-so.n1{grid-template-columns:1fr}
.khoi3d{--a:var(--chinh);--b:var(--dam);position:relative;min-height:170px;border-radius:22px;padding:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;background:linear-gradient(150deg,var(--a),var(--b));box-shadow:0 12px 0 var(--b),0 30px 40px rgba(0,0,0,.2),inset 0 2px 0 rgba(255,255,255,.35);transform-style:preserve-3d;transition:transform .2s}
.khoi3d.c1{--a:var(--sang);--b:var(--chinh)}.khoi3d.c2{--a:var(--diem);--b:#b97d06;color:#2b1d00}
.khoi3d b{font-size:74px;line-height:1;font-weight:800;transform:translateZ(34px)}.khoi3d span{font-size:19px;margin-top:10px;font-weight:600;transform:translateZ(18px)}
.bieu-do{display:flex;justify-content:space-around;align-items:flex-end;height:430px;border-bottom:4px solid var(--vien)}
.nhom{display:flex;flex-direction:column;align-items:center}.nhom small{position:relative;top:34px;font-size:18px;color:var(--phu);font-weight:600}.cac-cot{display:flex;gap:30px;align-items:flex-end}
.cot{position:relative;width:46px;height:var(--h);margin-bottom:2px;transform-origin:bottom}.cot i{position:absolute;display:block}.cot.giao{--a:var(--chinh);--b:var(--dam);--c:var(--sang)}.cot.xong{--a:var(--diem);--b:#b97d06;--c:#ffd36b}
.cot .t{inset:0;background:linear-gradient(90deg,var(--a),var(--b))}.cot .p{left:46px;top:-8px;width:16px;height:100%;background:var(--b);filter:brightness(.8);transform:skewY(-45deg);transform-origin:left}.cot .m{left:8px;top:-16px;width:46px;height:16px;background:var(--c);transform:skewX(-45deg)}
.cot em{position:absolute;top:-48px;width:100%;text-align:center;font-style:normal;font-weight:800;font-size:21px}
.chu-giai{margin-top:44px;text-align:center;font-size:16px;color:var(--phu)}.chu-giai i{display:inline-block;width:16px;height:16px;border-radius:4px;margin:0 8px 0 24px;vertical-align:-2px;background:var(--chinh)}.chu-giai i.xong{background:var(--diem)}
.the-ds{display:flex;flex-direction:column;gap:18px}
.the{display:flex;gap:22px;align-items:center;background:#fff;border:1px solid var(--vien);border-radius:20px;padding:20px 26px;box-shadow:0 7px 0 var(--vien),0 18px 30px rgba(12,60,35,.10);transition:transform .2s;transform-style:preserve-3d}
.the .stt{flex:none;width:54px;height:54px;border-radius:16px;display:grid;place-items:center;color:#fff;font-size:24px;background:linear-gradient(150deg,var(--sang),var(--dam));box-shadow:0 5px 0 var(--dam),inset 0 2px 0 rgba(255,255,255,.4)}
.the p{flex:1;font-size:22px;line-height:1.5}.the .ng{display:flex;flex-direction:column;gap:6px}.the .ng span{font-size:13px;font-weight:700;color:var(--chinh);background:var(--nhat);border-radius:99px;padding:3px 12px;white-space:nowrap}
.bang{background:#fff;border-radius:18px;overflow:hidden;border:1px solid var(--vien);box-shadow:0 8px 0 var(--vien),0 20px 34px rgba(12,60,35,.10)}table{width:100%;border-collapse:collapse;font-size:20px}
th{background:linear-gradient(180deg,var(--sang),var(--chinh));color:#fff;text-align:left;padding:14px 16px;font-size:17px}td{padding:13px 16px;border-bottom:1px solid var(--vien);vertical-align:top;line-height:1.4;overflow-wrap:break-word}tr:nth-child(even) td{background:var(--nen)}tbody tr:hover td{background:var(--nhat)}
.nguon{list-style:none;display:grid;grid-template-columns:1fr;gap:14px}.nguon li{display:flex;gap:18px;align-items:center;background:#fff;border-left:8px solid var(--sang);border-radius:14px;padding:12px 20px;box-shadow:0 8px 20px rgba(12,60,35,.09)}.nguon b{font-size:26px;color:var(--chinh);width:36px}.nguon strong{display:block;font-size:23px;overflow-wrap:anywhere}.nguon small{font-size:16px;color:var(--phu)}
.bang.day table{font-size:15px}.bang.day th{font-size:14px;padding:11px 10px}.bang.day td{padding:9px 10px}td a{color:var(--chinh);overflow-wrap:anywhere}
.bieu-do.day .cac-cot{gap:14px}.bieu-do.day .cot{width:24px}.bieu-do.day .cot .p{left:24px;width:10px}.bieu-do.day .cot .m{width:24px;height:10px;top:-10px}.bieu-do.day .cot em{font-size:15px;top:-34px}.bieu-do.day small{font-size:13px}
.trong{font-size:24px;text-align:center;color:var(--phu)}
.tr.hien [style*="--i"]{animation:vao .65s cubic-bezier(.2,.8,.25,1) both;animation-delay:calc(var(--i)*.12s + .12s)}
.tr.hien .cot{animation:moc .9s cubic-bezier(.2,.9,.3,1.2) both .25s}
@keyframes vao{from{opacity:0;transform:translateY(34px) rotateX(-18deg)}to{opacity:1;transform:none}}@keyframes moc{from{transform:scaleY(0)}to{transform:scaleY(1)}}
#tien{position:fixed;left:0;top:0;right:0;height:5px;z-index:9}#tien i{display:block;height:100%;background:var(--diem);transition:width .4s}
#dk{position:fixed;right:14px;bottom:10px;z-index:9;display:flex;gap:6px;align-items:center;background:rgba(10,20,14,.72);color:#fff;border-radius:99px;padding:6px 10px;opacity:.28;transition:opacity .3s}#dk:hover,#dk:focus-within{opacity:1}
#dk button{width:40px;height:40px;border:0;border-radius:50%;background:transparent;color:#fff;font-size:20px;cursor:pointer}#dk button:hover{background:rgba(255,255,255,.18)}#vt{font-size:13px;min-width:54px;text-align:center}
.den::after{content:"";position:fixed;inset:0;background:#000;z-index:20}
body.tq{overflow:auto}body.tq #san{position:static;display:flex;flex-wrap:wrap;gap:16px;padding:20px;justify-content:center}
body.tq .tr{position:relative;left:auto;top:auto;margin:0;visibility:visible;opacity:1;transform:none;zoom:.25;cursor:pointer;border-radius:30px}body.tq .tr.hien{outline:14px solid var(--diem)}
@media screen{
body.doc{overflow:auto;background:var(--nen)}body.doc #san{position:static;max-width:860px;margin:0 auto;padding:12px 12px 70px}
body.doc .tr{position:relative;left:auto;top:auto;width:100%;height:auto;margin:0 0 16px;transform:none;visibility:visible;opacity:1;border-radius:18px;box-shadow:0 8px 24px rgba(0,0,0,.08);padding-bottom:42px}
body.doc .than{position:static;padding:18px 16px 26px}body.doc .dau{padding:18px 16px 0;flex-wrap:wrap;gap:12px}body.doc .dau h2{font-size:23px}body.doc .logo.nho{width:52px;height:52px}
body.doc .bia-giua{position:static;padding:30px 18px}body.doc .bia h1{font-size:30px}body.doc .khoi{display:none}
body.doc .o-so,body.doc .o-so.n4,body.doc .o-so.n2{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}body.doc .khoi3d{min-height:120px;padding:14px}body.doc .khoi3d b{font-size:44px}
body.doc .the{flex-wrap:wrap;gap:12px;padding:16px}body.doc .the p{font-size:17px;flex-basis:100%}body.doc .the .ng{flex-direction:row}
body.doc .bang{overflow-x:auto}body.doc table{font-size:14px;min-width:560px}body.doc .bieu-do{height:420px;overflow-x:auto;gap:16px}body.doc .cac-cot{gap:22px}body.doc .cot{width:26px}body.doc .cot .p{left:26px}body.doc .cot .m{width:26px}
body.doc #tien{display:none}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
@page{size:1280px 720px;margin:0}
@media print{html,body{height:auto;overflow:visible;background:#fff}#tien,#dk{display:none}#san{position:static}
.tr{position:relative!important;left:0!important;top:0!important;margin:0!important;width:1280px!important;height:720px!important;transform:none!important;visibility:visible!important;opacity:1!important;break-after:page;border-radius:0!important;zoom:1!important}
.tr *{animation:none!important;transition:none!important}.khoi3d,.the,.bang{box-shadow:0 6px 0 var(--vien)}.khoi3d{box-shadow:0 10px 0 var(--dam)}.khoi,.logo{box-shadow:none}}
`;
export const JS = `(()=>{const t=[...document.querySelectorAll('.tr')],b=document.body,v=document.getElementById('vt'),tien=document.querySelector('#tien i');let i=0;
t.forEach((s,k)=>{const x=s.querySelector('.so-trang');if(x)x.textContent=(k+1)+' / '+t.length});
const co=()=>document.documentElement.style.setProperty('--tl',Math.min(innerWidth/1280,innerHeight/720));
const dem=s=>s.querySelectorAll('[data-so]').forEach(e=>{const g=e.dataset.so;if(!/^\\d+$/.test(g)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const n=+g,t0=performance.now(),f=now=>{const r=Math.min(1,(now-t0)/900);e.textContent=Math.round(n*(1-Math.pow(1-r,3)));if(r<1)requestAnimationFrame(f);else e.textContent=g};requestAnimationFrame(f)});
const den=k=>{i=Math.max(0,Math.min(t.length-1,k));t.forEach((s,j)=>s.classList.toggle('hien',j===i));v.textContent=(i+1)+' / '+t.length;tien.style.width=((i+1)/t.length*100)+'%';dem(t[i])};
const lenh={lui:()=>den(i-1),toi:()=>den(i+1),tq:()=>{b.classList.remove('doc');b.classList.toggle('tq')},doc:()=>{b.classList.remove('tq');b.classList.toggle('doc')},full:()=>{b.classList.remove('doc','tq');document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}};
document.getElementById('dk').addEventListener('click',e=>{const l=e.target.closest('button')?.dataset.l;if(l)lenh[l]()});
addEventListener('keydown',e=>{const k=e.key;if(['ArrowRight','PageDown',' ','Enter'].includes(k)){e.preventDefault();lenh.toi()}else if(['ArrowLeft','PageUp','Backspace'].includes(k)){e.preventDefault();lenh.lui()}else if(k==='Home')den(0);else if(k==='End')den(t.length-1);else if(k==='f'||k==='F')lenh.full();else if(k==='o'||k==='O')lenh.tq();else if(k==='d'||k==='D')lenh.doc();else if(k==='b'||k==='B')b.classList.toggle('den')});
document.getElementById('san').addEventListener('click',e=>{const s=e.target.closest('.tr');if(!s)return;if(b.classList.contains('tq')){b.classList.remove('tq');den(t.indexOf(s))}else if(!b.classList.contains('doc'))den(e.clientX<innerWidth*.25?i-1:i+1)});
let x0=null;addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});addEventListener('touchend',e=>{if(x0===null||b.classList.contains('doc')||b.classList.contains('tq'))return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50){e.preventDefault();den(d<0?i+1:i-1)}x0=null});
addEventListener('mousemove',e=>{const k=e.target.closest?.('.khoi3d,.the');document.querySelectorAll('.khoi3d,.the').forEach(x=>{if(x!==k)x.style.transform=''});if(!k||b.classList.contains('doc'))return;const r=k.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,m=k.classList.contains('the')?3:12;k.style.transform='rotateX('+(-y*m)+'deg) rotateY('+(x*m)+'deg) translateY(-3px)'});
addEventListener('resize',co);co();if(!(innerWidth<700&&innerHeight>innerWidth))b.classList.remove('doc');den(0)})();`;
