/* Валентины төрх — VD_END огнооноос хойш өөрөө унтарна. */
(function(){
  var VD_END = new Date("2027-02-20T00:00:00+08:00");
  if(new Date() >= VD_END) return;
  document.body.classList.add("vd");
  // Хайр дурлалд тохирсон бүтээгдэхүүнүүд (ID-аар, энэ дарааллаар)
  var VD_IDS = [789587, 789589, 789590, 594190, 424682, 1795000000010, 1795000000007, 776019, 562618];

  window.renderValentine = function(){
    var list = VD_IDS.map(function(id){ return PRODUCTS.find(function(p){ return p.id === id; }); })
      .filter(function(p){ return p && !p.hidden && !p.soldOut; });
    var sec = document.getElementById("vd-section"), grid = document.getElementById("vd-grid");
    if(!sec || !grid || !list.length) return;
    grid.innerHTML = list.map(productCardHTML).join("");
    var min = Math.min.apply(null, list.map(function(p){ return p.price; }));
    var bar = document.getElementById("vd-bar-price");
    if(bar) bar.textContent = "Бэлэг " + Math.floor(min/1000) + ",000₮-өөс";
  };

  var bar = document.createElement("div");
  bar.className = "vd-bar";
  bar.innerHTML = '💝 Валентины бэлэг — <span id="vd-bar-price">хайртдаа</span><a href="#vd-section">Үзэх →</a>';
  document.body.insertBefore(bar, document.body.firstChild);

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce) return;
  var c = document.createElement("canvas"); c.id = "vd-hearts"; c.setAttribute("aria-hidden","true");
  document.body.appendChild(c);
  var ctx = c.getContext("2d"), W, H, hs = [], dpr = Math.min(window.devicePixelRatio||1, 2);
  var cols = ["255,194,212","244,143,177","224,69,123","255,255,255"];
  function size(){ W = innerWidth; H = innerHeight; c.width = W*dpr; c.height = H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0); }
  function make(init){ return { x:Math.random()*W, y: init ? Math.random()*H : -20, r:5+Math.random()*7, v:.35+Math.random()*.8, s:Math.random()*6.283, a:.3+Math.random()*.4, c:cols[Math.floor(Math.random()*cols.length)] }; }
  function heart(x,y,r){
    ctx.beginPath(); ctx.moveTo(x, y+r*.35);
    ctx.bezierCurveTo(x-r*1.2, y-r*.5, x-r*.5, y-r*1.2, x, y-r*.4);
    ctx.bezierCurveTo(x+r*.5, y-r*1.2, x+r*1.2, y-r*.5, x, y+r*.35);
    ctx.closePath(); ctx.fill();
  }
  size();
  var n = W < 700 ? 16 : 30; for(var i=0;i<n;i++) hs.push(make(true));
  addEventListener("resize", size);
  var run = true; document.addEventListener("visibilitychange", function(){ run = !document.hidden; if(run) loop(); });
  function loop(){
    if(!run) return;
    ctx.clearRect(0,0,W,H);
    for(var i=0;i<hs.length;i++){
      var f = hs[i]; f.y += f.v; f.s += .012; f.x += Math.sin(f.s)*.5;
      if(f.y > H+20){ hs[i] = make(false); continue; }
      ctx.fillStyle = "rgba("+f.c+","+f.a+")"; heart(f.x,f.y,f.r);
    }
    requestAnimationFrame(loop);
  }
  loop();
})();
