// AP Cyber App Store. Load after the main script in index.html.
(()=>{
document.head.insertAdjacentHTML("beforeend",`<style>
.desktop-icons{flex-wrap:wrap;height:100%;align-content:flex-start}
.cats{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px}
.cats .on{background:#ffffff35}
.row{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px;align-items:center}
.row .field{flex:1;width:auto}
canvas{max-width:100%;touch-action:none;border-radius:10px;outline-offset:2px}
</style>`);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));

function todo(w,body){
 body.innerHTML=`<div class="row"><input class="field" placeholder="Add a task"><button>Add</button></div><div></div>`;
 const input=body.querySelector("input"),list=body.querySelector(".row+div");
 function draw(){
  const items=load("apcyber-todo",[]);
  list.innerHTML=items.map((t,i)=>`<div class="file-item"><span>${escapeHTML(t)}</span><button data-i="${i}">Done</button></div>`).join("")||"<p class='muted'>No tasks yet.</p>";
  list.querySelectorAll("button").forEach(b=>b.onclick=()=>{const a=load("apcyber-todo",[]);a.splice(+b.dataset.i,1);save("apcyber-todo",a);draw()});
 }
 function add(){const v=input.value.trim();if(!v)return;save("apcyber-todo",[...load("apcyber-todo",[]),v]);input.value="";draw()}
 body.querySelector("button").onclick=add;
 input.onkeydown=e=>{if(e.key==="Enter")add()};
 draw();
}
function stopwatch(w,body){
 body.innerHTML=`<h1 style="text-align:center">0.0</h1><div class="row"><button>Start</button><button>Reset</button></div>`;
 const out=body.querySelector("h1"),[start,reset]=body.querySelectorAll("button");
 let total=0,since=null;
 const now=()=>total+(since===null?0:Date.now()-since);
 const timer=setInterval(()=>{if(!w.isConnected)return clearInterval(timer);out.textContent=(now()/1000).toFixed(1)},100);
 start.onclick=()=>{if(since===null){since=Date.now();start.textContent="Stop"}else{total=now();since=null;start.textContent="Start"}};
 reset.onclick=()=>{total=0;since=null;start.textContent="Start"};
}
function paint(w,body){
 body.innerHTML=`<div class="row"><input type="color" value="#2563eb" aria-label="Color"><input type="range" min="2" max="30" value="6" aria-label="Brush size"><button>Clear</button></div><canvas width="560" height="340" style="background:white"></canvas>`;
 const c=body.querySelector("canvas"),x=c.getContext("2d"),[color,size]=body.querySelectorAll("input");
 let down=false;
 const point=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 function draw(e){x.lineTo(...point(e));x.strokeStyle=color.value;x.lineWidth=size.value;x.lineCap=x.lineJoin="round";x.stroke()}
 c.onpointerdown=e=>{down=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...point(e));draw(e)};
 c.onpointermove=e=>{if(down)draw(e)};
 c.onpointerup=c.onpointercancel=()=>down=false;
 body.querySelector("button").onclick=()=>x.clearRect(0,0,c.width,c.height);
}
function snake(w,body){
 body.innerHTML=`<p></p><canvas width="300" height="300" tabindex="0" style="background:#07101b"></canvas><div class="row"><button data-d="-1,0">←</button><button data-d="0,-1">↑</button><button data-d="0,1">↓</button><button data-d="1,0">→</button><button class="new">New game</button></div>`;
 const c=body.querySelector("canvas"),x=c.getContext("2d"),status=body.querySelector("p");
 let s,dir,next,food,over,started;
 function drop(){do food=[Math.random()*15|0,Math.random()*15|0];while(s.some(p=>p+""===food+""))}
 function reset(){s=[[7,7]];dir=next=[1,0];over=started=false;drop();draw();status.textContent="Press an arrow to start.";c.focus()}
 function turn(d){if(over||(s.length>1&&d[0]===-dir[0]&&d[1]===-dir[1]))return;next=d;if(!started){started=true;status.textContent="Score: 0"}}
 function draw(){x.clearRect(0,0,300,300);x.fillStyle="#f87171";x.fillRect(food[0]*20,food[1]*20,19,19);x.fillStyle="#4ade80";s.forEach(p=>x.fillRect(p[0]*20,p[1]*20,19,19))}
 const keys={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0]};
 c.onkeydown=e=>{if(keys[e.key]){e.preventDefault();turn(keys[e.key])}};
 body.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>turn(b.dataset.d.split(",").map(Number)));
 body.querySelector(".new").onclick=reset;
 const timer=setInterval(()=>{
  if(!w.isConnected)return clearInterval(timer);
  if(!started||over||w.style.display==="none")return;
  dir=next;
  const head=[s[0][0]+dir[0],s[0][1]+dir[1]],eat=head+""===food+"";
  if(head.some(n=>n<0||n>14)||(eat?s:s.slice(0,-1)).some(p=>p+""===head+"")){over=true;status.textContent="Game over. Score: "+(s.length-1);return}
  s.unshift(head);
  if(eat){status.textContent="Score: "+(s.length-1);drop()}else s.pop();
  draw();
 },150);
 reset();
}

function memory(w,body){
 body.innerHTML=`<p></p><div style="display:grid;grid-template-columns:repeat(4,70px);gap:6px"></div><br><button>New game</button>`;
 const info=body.querySelector("p"),grid=body.querySelector("div");
 function reset(){
  const deck=[..."🍎🚀🐶⚽🎵🌙🍕🐢"].flatMap(c=>[c,c]).sort(()=>Math.random()-.5);
  let open=[],found=0,moves=0;grid.innerHTML="";info.textContent="Find the pairs.";
  deck.forEach(c=>{
   const b=document.createElement("button");b.style.cssText="height:70px;font-size:28px";
   b.onclick=()=>{
    if(b.textContent||open.length>1)return;
    b.textContent=c;open.push(b);if(open.length<2)return;
    info.textContent="Moves: "+(++moves);
    if(open[0].textContent===open[1].textContent){open=[];if(++found===8)info.textContent="You won in "+moves+" moves!"}
    else setTimeout(()=>{open.forEach(x=>x.textContent="");open=[]},700);
   };
   grid.appendChild(b);
  });
 }
 body.querySelector(":scope>button").onclick=reset;reset();
}
function mines(w,body){
 body.innerHTML=`<p></p><div style="display:grid;grid-template-columns:repeat(8,38px);gap:3px"></div><br><div class="row"><button class="flag">Flag mode: off</button><button class="new">New game</button></div>`;
 const info=body.querySelector("p"),grid=body.querySelector("div"),flag=body.querySelector(".flag");
 let flagging=false;
 flag.onclick=()=>{flagging=!flagging;flag.textContent="Flag mode: "+(flagging?"on":"off")};
 function reset(){
  let bombs=null,left=54,over=false;grid.innerHTML="";info.textContent="10 mines are hidden.";
  const near=i=>[...Array(64).keys()].filter(j=>j!==i&&Math.abs(j%8-i%8)<2&&Math.abs((j>>3)-(i>>3))<2);
  const cells=[...Array(64).keys()].map(i=>{
   const b=document.createElement("button");b.style.cssText="height:38px;padding:0";
   b.onclick=()=>{if(over)return;if(flagging){if(!b.disabled)b.textContent=b.textContent?"":"🚩";return}show(i)};
   grid.appendChild(b);return b;
  });
  function show(i){
   const b=cells[i];if(over||b.disabled||b.textContent==="🚩")return;
   if(!bombs){bombs=new Set();while(bombs.size<10){const n=Math.random()*64|0;if(n!==i)bombs.add(n)}}
   if(bombs.has(i)){over=true;bombs.forEach(n=>cells[n].textContent="💣");info.textContent="Boom! Try again.";return}
   const around=near(i),count=around.filter(j=>bombs.has(j)).length;
   b.disabled=true;b.style.background="#ffffff40";b.textContent=count||"";
   if(--left===0){over=true;info.textContent="You cleared the board!"}
   if(!count)around.forEach(show);
  }
 }
 body.querySelector(".new").onclick=reset;reset();
}
function vm(w,body){
 body.innerHTML=`<p class="muted">Pick a boot image (.iso or .img) from your device.</p><div class="row"><input type="file" accept=".iso,.img"><button>Shut down</button></div><div class="screen" style="background:black;overflow:auto;min-height:300px"><div style="white-space:pre;font:14px monospace;line-height:14px"></div><canvas style="display:none"></canvas></div>`;
 const status=body.querySelector("p"),input=body.querySelector("input"),screen=body.querySelector(".screen");
 const cdn="https://cdn.jsdelivr.net/npm/v86@0.5.472/build/",bios="https://cdn.jsdelivr.net/gh/copy/v86@master/bios/";
 let machine=null;
 const stop=()=>{if(machine){machine.destroy();machine=null}};
 const focus=e=>{
  if(!w.isConnected){document.removeEventListener("pointerdown",focus,true);return}
  machine?.keyboard_set_status(screen.contains(e.target));
 };
 document.addEventListener("pointerdown",focus,true);
 w.querySelector(".close").addEventListener("click",stop);
 body.querySelector("button").onclick=()=>{stop();input.value="";status.textContent="Machine is off."};
 function boot(file){
  stop();
  const options={wasm_path:cdn+"v86.wasm",memory_size:128*1024*1024,vga_memory_size:8*1024*1024,screen_container:screen,bios:{url:bios+"seabios.bin"},vga_bios:{url:bios+"vgabios.bin"},autostart:true};
  const drive=/\.iso$/i.test(file.name)?"cdrom":file.size<=2949120?"fda":"hda";
  file.arrayBuffer().then(buffer=>{
   if(!w.isConnected)return;
   options[drive]={buffer};machine=new window.V86(options);machine.keyboard_set_status(false);
   status.textContent="Running. Click the black screen to type.";
  });
 }
 input.onchange=()=>{
  const file=input.files[0];if(!file)return;
  if(window.V86)return boot(file);
  status.textContent="Loading the emulator…";
  const s=document.createElement("script");s.src=cdn+"libv86.js";
  s.onload=()=>boot(file);s.onerror=()=>status.textContent="The emulator couldn't load on this network.";
  document.head.appendChild(s);
 };
}

function planner(w,body){
 const key="apcyber-school";
 body.innerHTML=`<div class="row"><input class="field name" placeholder="Title, like Chapter 4 quiz"><input class="field class" placeholder="Class"></div>
 <div class="row"><select class="field type" style="color-scheme:dark;background:#182235"><option>Assignment</option><option>Quiz</option><option>Test</option><option>Project</option></select><input class="field due" type="date" style="color-scheme:dark" aria-label="Due date"><input class="field score" placeholder="Grade (optional)" hidden><button class="add">Add</button></div>
 <div class="row"><select class="field view" style="color-scheme:dark;background:#182235"><option value="todo">To do</option><option value="done">Done</option><option value="all">All</option></select></div><div class="list"></div>`;
 const q=s=>body.querySelector(s);
 const day=d=>new Date(d+"T00:00");
 function when(d){
  const n=Math.round((day(d)-new Date().setHours(0,0,0,0))/864e5);
  return n<0?`<b style="color:#fca5a5">Overdue</b>`:n===0?`<b style="color:#fcd34d">Due today</b>`:n===1?"Due tomorrow":"Due in "+n+" days";
 }
 function draw(){
  const view=q(".view").value;
  const items=load(key,[]).filter(t=>view==="all"||t.done===(view==="done")).sort((a,b)=>a.due.localeCompare(b.due));
  q(".list").innerHTML=items.map(t=>`<div class="file-item" data-id="${t.id}" style="gap:10px;align-items:center;flex-wrap:wrap">
   <span style="flex:1;min-width:180px"><b>${escapeHTML(t.name)}</b><br><span class="muted">${t.type}${t.cls?", "+escapeHTML(t.cls):""}, ${day(t.due).toLocaleDateString([],{month:"short",day:"numeric"})}. ${t.done?"Done":when(t.due)}</span></span>
   <input class="field grade" style="width:90px" placeholder="Grade" value="${escapeHTML(t.grade||"")}">
   <button data-act="done">${t.done?"Undo":"Done"}</button><button data-act="del">Delete</button></div>`).join("")||"<p class='muted'>Nothing here.</p>";
  q(".list").querySelectorAll("[data-id]").forEach(row=>{
   const change=fn=>{const all=load(key,[]),i=all.findIndex(t=>t.id==row.dataset.id);if(i>=0){fn(all,i);save(key,all)}};
   row.querySelector(".grade").onchange=e=>change((a,i)=>a[i].grade=e.target.value);
   row.querySelector('[data-act="done"]').onclick=()=>{change((a,i)=>a[i].done=!a[i].done);draw()};
   row.querySelector('[data-act="del"]').onclick=()=>{if(row.dataset.sure){change((a,i)=>a.splice(i,1));draw()}else{row.dataset.sure=1;row.querySelector('[data-act="del"]').textContent="Confirm delete"}};
  });
 }
 q(".add").onclick=()=>{
  const name=q(".name").value.trim(),due=q(".due").value;
  if(!name||!due){toast("Add a title and a due date.");return}
  save(key,[...load(key,[]),{id:Date.now(),name,due,cls:q(".class").value.trim(),type:q(".type").value,done:false,grade:""}]);
  q(".name").value="";draw();
 };
 q(".view").onchange=draw;
 draw();
}

const apps=[
 {id:"school",name:"School Planner",icon:"📚",cat:"Productivity",about:"Track tests, quizzes and assignments.",run:planner},
 {id:"memory",name:"Memory Match",icon:"🃏",cat:"Games",about:"Find all the pairs.",run:memory},
 {id:"mines",name:"Minesweeper",icon:"💣",cat:"Games",about:"Clear the board safely.",run:mines},
 {id:"vm",name:"Virtual Machine",icon:"🖥️",cat:"Utilities",about:"Boot a small operating system.",run:vm},
 {id:"todo",name:"To-Do",icon:"✅",cat:"Productivity",about:"Keep a task list.",run:todo},
 {id:"stopwatch",name:"Stopwatch",icon:"⏱️",cat:"Utilities",about:"Time anything.",run:stopwatch},
 {id:"paint",name:"Paint",icon:"🎨",cat:"Creativity",about:"Draw with a brush.",run:paint},
 {id:"snake",name:"Snake",icon:"🐍",cat:"Games",about:"Eat, grow, don't crash.",run:snake}
];
let installed=load("apcyber-apps",[]);

function open(app){
 const w=makeWindow(app.icon+" "+app.name,"",{width:"610px",height:"520px"});
 w.dataset.app=app.id;
 app.run(w,w.querySelector(".win-body"));
}
function shortcuts(){
 document.querySelectorAll(".added").forEach(e=>e.remove());
 apps.filter(a=>installed.includes(a.id)).forEach(a=>{
  for(const [box,cls] of [[".desktop-icons","desktop-icon"],["#appList","launch-app"]]){
   const d=document.createElement("div");d.className=cls+" added";d.dataset.name=a.name.toLowerCase();
   d.innerHTML=`<span>${a.icon}</span>${a.name}`;
   d.onclick=()=>{open(a);if(cls==="launch-app")toggleStart()};
   document.querySelector(box).appendChild(d);
  }
 });
}
function openStore(){
 const w=makeWindow("🛍️ App Store",`<div class="cats"></div><div class="app-grid"></div>`,{width:"650px",height:"450px"});
 let cat="All";
 function draw(){
  const bar=w.querySelector(".cats"),grid=w.querySelector(".app-grid");
  bar.innerHTML=["All",...new Set(apps.map(a=>a.cat))].map(c=>`<button class="${c===cat?"on":""}">${c}</button>`).join("");
  bar.querySelectorAll("button").forEach(b=>b.onclick=()=>{cat=b.textContent;draw()});
  grid.innerHTML="";
  apps.filter(a=>cat==="All"||a.cat===cat).forEach(a=>{
   const has=installed.includes(a.id),card=document.createElement("div");card.className="card";
   card.innerHTML=`<h3>${a.icon} ${a.name}</h3><p class="muted">${a.about}</p><div class="row">${has?"<button>Open</button><button>Uninstall</button>":"<button>Install</button>"}</div>`;
   const [first,second]=card.querySelectorAll("button");
   first.onclick=()=>{
    installed=load("apcyber-apps",[]);
    if(has)return open(a);
    installed=[...new Set([...installed,a.id])];save("apcyber-apps",installed);shortcuts();draw();toast(a.name+" installed");
   };
   if(second)second.onclick=()=>{
    installed=load("apcyber-apps",[]).filter(id=>id!==a.id);save("apcyber-apps",installed);
    document.querySelectorAll(`.win[data-app="${a.id}"] .close`).forEach(b=>b.click());
    shortcuts();draw();toast(a.name+" uninstalled");
   };
   grid.appendChild(card);
  });
 }
 draw();
}

document.querySelector(".desktop-icons").insertAdjacentHTML("beforeend",`<div class="desktop-icon" data-store><span>🛍️</span>App Store</div>`);
document.querySelector("#appList").insertAdjacentHTML("beforeend",`<div class="launch-app" data-name="app store" data-store><span>🛍️</span>App Store</div>`);
document.querySelector('#dock [title="Settings"]').insertAdjacentHTML("beforebegin",`<button class="dock-btn" title="App Store" data-store>🛍️</button>`);
document.querySelectorAll("[data-store]").forEach(e=>e.onclick=()=>{openStore();if(e.classList.contains("launch-app"))toggleStart()});
shortcuts();
})();
