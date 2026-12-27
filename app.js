// AP Cyber browser. Load after the main script in index.html.
document.head.insertAdjacentHTML("beforeend",`<style>
.tabs{display:flex;gap:5px;padding:8px 10px 0;overflow-x:auto;flex-shrink:0}
.tab{display:flex;align-items:center;gap:8px;max-width:170px;padding:6px 10px;font-size:12px;white-space:nowrap}
.tab span{overflow:hidden;text-overflow:ellipsis}
.tab.on,.mode.on{background:#ffffff35}
.browserbar{flex-wrap:wrap}
.browserbar select option{color:black}
.pages{flex:1;position:relative;min-height:0}
.pages>*{position:absolute;inset:0;width:100%;height:100%;border:0}
.startpage{overflow:auto;padding:30px;text-align:center}
.pages>[hidden],[hidden]{display:none!important}
</style>`);



function openBrowser(){
 const w=makeWindow("🌐 AP Cyber Browser",`
 <div class="tabs" id="apTabs"></div>
 <div class="browserbar">
  <button data-action="back">←</button>
  <button data-action="forward">→</button>
  <button data-action="reload">↻</button>
  <button data-action="home">⌂</button>
  <input class="field" id="browserAddress"
   placeholder="Search or enter a website">
  <button data-action="go">Go</button>
  <button data-action="settings">⚙</button>
  <button data-action="external">↗</button>
 </div>
 <div id="connectionPanel" style="
 display:none;padding:16px;background:#202a38;
 border-bottom:1px solid #ffffff22;overflow:auto">
  <h2>Connection</h2>
  <div class="row">
   <label>Search engine</label>
   <select id="browserEngine" class="field">
    <option value="google">Google</option>
    <option value="duck">DuckDuckGo</option>
    <option value="brave">Brave</option>
   </select>
  </div>
  <div class="row">
   <label>Browser engine</label>
   <select id="browserMode" class="field">
    <option value="auto">Auto — embedded browser</option>
    <option value="remote">Remote browser — requires service</option>
   </select>
  </div>
  <div class="row">
   <label>Transport</label>
   <select id="browserTransport" class="field">
    <option value="direct">Direct connection</option>
    <option value="remote">Remote service — requires configuration</option>
   </select>
  </div>
  <div class="row">
   <label>Remote browser address</label>
   <input id="remoteAddress" class="field"
    placeholder="Remote browser service URL">
  </div>
  <div class="row">
   <button data-action="saveSettings">Save settings</button>
   <button data-action="resetSettings">Reset settings</button>
  </div>
  <p class="muted" id="connectionStatus">
   Remote browsing is not connected.
  </p>
 </div>
 <div class="pages" style="flex:1;min-height:0;position:relative;overflow:auto">
  <div id="browserWelcome" class="startpage">
   <h2>Welcome to AP Cyber Browser</h2>
   <p>Search or enter a website above.</p>
  </div>
  <div id="searchResults" style="
   display:none;padding:24px;max-width:850px;margin:auto;
   color:inherit">
   <h2 style="font-size:25px">AP Cyber Search</h2>
   <p id="searchMessage" class="muted">Searching...</p>
   <div id="searchList"></div>
   <p style="margin-top:20px">
    <a id="fullSearchLink" target="_blank"
     rel="noopener noreferrer">Search the full web ↗</a>
   </p>
  </div>
  <iframe id="browserFrame" title="AP Cyber Browser"
   sandbox="allow-forms allow-scripts allow-popups"
   style="display:none;width:100%;height:100%;
   border:0;background:white"></iframe>
 </div>
 `,{width:"1000px",height:"680px",noPad:true});

 const q=s=>w.querySelector(s);
 const address=q("#browserAddress");
 const frame=q("#browserFrame");
 const welcome=q("#browserWelcome");
 const tabsBox=q("#apTabs");
 const panel=q("#connectionPanel");
 const results=q("#searchResults");
 const searchList=q("#searchList");

 const defaults={
  engine:"google",mode:"auto",transport:"direct",remote:""
 };
 let settings;
 try{
  settings=JSON.parse(localStorage.getItem("apcyber-browser-settings"))||{...defaults};
 }catch(e){settings={...defaults}}

 q("#browserEngine").value=settings.engine;
 q("#browserMode").value=settings.mode;
 q("#browserTransport").value=settings.transport;
 q("#remoteAddress").value=settings.remote;

 let tabs=[{history:[],index:-1,title:"New tab"}];
 let active=0;

 function current(){return tabs[active]}

 function getSearchLink(query){
  const engines={
   google:"https://www.google.com/search?q=",
   duck:"https://duckduckgo.com/?q=",
   brave:"https://search.brave.com/search?q="
  };
  return engines[settings.engine]+encodeURIComponent(query);
 }

 function isSearch(value){
  return value.includes(" ")||
   (!value.includes(".")&&!/^https?:\/\//i.test(value));
 }

 function getURL(value){
  return /^https?:\/\//i.test(value)
   ?value:"https://"+value;
 }

 function renderTabs(){
  tabsBox.innerHTML="";
  tabs.forEach((tab,i)=>{
   const b=document.createElement("button");
   b.className="tab"+(i===active?" on":"");
   b.textContent=tab.title+"  ×";
   b.onclick=()=>{
    if(i===active){
     if(tabs.length>1){
      tabs.splice(i,1);
      active=Math.max(0,i-1);
     }else{
      tabs[0]={history:[],index:-1,title:"New tab"};
     }
    }else active=i;
    render();
   };
   tabsBox.appendChild(b);
  });
  const add=document.createElement("button");
  add.className="tab";
  add.textContent="+";
  add.onclick=newTab;
  tabsBox.appendChild(add);
 }

 function render(){
  const tab=current();
  renderTabs();
  const entry=tab.index>=0?tab.history[tab.index]:null;
  address.value=entry
   ?(entry.type==="search"?entry.query:entry.url):"";

  welcome.style.display="none";
  results.style.display="none";
  frame.style.display="none";

  if(!entry){
   welcome.style.display="block";
   frame.removeAttribute("src");
   frame.dataset.url="";
   return;
  }

  if(entry.type==="search"){
   results.style.display="block";
   frame.removeAttribute("src");
   frame.dataset.url="";
   loadSearch(entry.query);
  }else{
   frame.style.display="block";
   if(frame.dataset.url!==entry.url){
    frame.dataset.url=entry.url;
    frame.src=entry.url;
   }
  }
 }

 async function loadSearch(query){
  const tab=current();
  const entry=tab.history[tab.index];
  if(!entry||entry.type!=="search")return;

  const message=q("#searchMessage");
  searchList.innerHTML="";
  message.textContent="Searching for "+query+"...";
  q("#fullSearchLink").href=getSearchLink(query);

  try{
   const api="https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch="
    +encodeURIComponent(query)
    +"&format=json&origin=*&srlimit=10";

   const response=await fetch(api);
   if(!response.ok)throw new Error("Search request failed");

   const data=await response.json();
   const items=data.query.search;

   if(!items.length){
    message.textContent="No results found. Try another search.";
    return;
   }

   message.textContent=items.length+" results from Wikipedia";

   items.forEach(item=>{
    const card=document.createElement("div");
    card.style.cssText="padding:14px 0;border-bottom:1px solid #8885";

    const title=document.createElement("a");
    title.href="#";
    title.textContent=item.title;
    title.style.cssText="font-size:19px;font-weight:600;color:#70aaff";

    const link=document.createElement("div");
    link.textContent="Wikipedia";
    link.style.cssText="font-size:12px;color:#6bba83;margin:5px 0";

    const description=document.createElement("p");
    const plain=item.snippet.replace(/<[^>]*>/g,"");
    const decoder=document.createElement("textarea");
    decoder.innerHTML=plain;
    description.textContent=decoder.value;
    description.style.cssText="font-size:14px;line-height:1.5;margin:6px 0";

    title.onclick=e=>{
     e.preventDefault();
     navigateURL("https://en.wikipedia.org/wiki/"
      +encodeURIComponent(item.title.replace(/ /g,"_")));
    };

    card.append(title,link,description);
    searchList.appendChild(card);
   });
  }catch(error){
   message.textContent="Search could not load. Check your internet connection and try again.";
  }
 }

 function newTab(){
  tabs.push({history:[],index:-1,title:"New tab"});
  active=tabs.length-1;
  render();
 }

 function navigateURL(url){
  const tab=current();
  tab.history=tab.history.slice(0,tab.index+1);
  tab.history.push({type:"url",url});
  tab.index++;
  tab.title=url.replace(/^https?:\/\//,"").slice(0,18);
  render();
 }

 function navigate(){
  const value=address.value.trim();
  if(!value)return;

  if(isSearch(value)){
   const tab=current();
   tab.history=tab.history.slice(0,tab.index+1);
   tab.history.push({type:"search",query:value});
   tab.index++;
   tab.title=value.slice(0,18);
   render();
   return;
  }

  try{
   navigateURL(new URL(getURL(value)).href);
  }catch(e){
   toast("Enter a valid website or search.");
  }
 }

 function move(amount){
  const tab=current();
  const next=tab.index+amount;
  if(next<0||next>=tab.history.length)return;
  tab.index=next;
  render();
 }

 q('[data-action="go"]').onclick=navigate;
 address.addEventListener("keydown",e=>{
  if(e.key==="Enter")navigate();
 });

 q('[data-action="back"]').onclick=()=>move(-1);
 q('[data-action="forward"]').onclick=()=>move(1);

 q('[data-action="reload"]').onclick=()=>{
  const entry=current().history[current().index];
  if(!entry)return;
  if(entry.type==="search")loadSearch(entry.query);
  else{
   frame.dataset.url="";
   frame.src=entry.url;
  }
 };

 q('[data-action="home"]').onclick=()=>{
  current().index=-1;
  render();
 };

 q('[data-action="external"]').onclick=()=>{
  const entry=current().history[current().index];
  if(!entry)return;
  window.open(
   entry.type==="search"?getSearchLink(entry.query):entry.url,
   "_blank","noopener"
  );
 };

 q('[data-action="settings"]').onclick=()=>{
  panel.style.display=panel.style.display==="none"?"block":"none";
 };

 q('[data-action="saveSettings"]').onclick=()=>{
  settings={
   engine:q("#browserEngine").value,
   mode:q("#browserMode").value,
   transport:q("#browserTransport").value,
   remote:q("#remoteAddress").value.trim()
  };
  localStorage.setItem("apcyber-browser-settings",JSON.stringify(settings));
  q("#connectionStatus").textContent=
   settings.mode==="remote"||settings.transport==="remote"
   ?"Settings saved. A compatible remote browser service must still be connected."
   :"Settings saved. Using direct embedded browsing.";
  toast("Connection settings saved.");
 };

 q('[data-action="resetSettings"]').onclick=()=>{
  settings={...defaults};
  q("#browserEngine").value=settings.engine;
  q("#browserMode").value=settings.mode;
  q("#browserTransport").value=settings.transport;
  q("#remoteAddress").value="";
  localStorage.removeItem("apcyber-browser-settings");
  q("#connectionStatus").textContent="Connection settings reset.";
 };

 render();
}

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
 <div class="row"><select class="field view" style="color-scheme:dark;background:#182235"><option value="todo">To do</option><option value="done">Done</option><option value="all">All</option></select></div><div class="row"><button class="bell">Turn on reminders</button></div><div class="list"></div>`;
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
  q(".name").value="";draw();remind();
 };
  q(".view").onchange=draw;
 q(".bell").onclick=async()=>{
  if(!window.Notification){toast("This browser has no notifications.");return}
  if(await Notification.requestPermission()!=="granted"){toast("Notifications are blocked.");return}
  localStorage.removeItem("apcyber-notified");notify("AP Cyber","Reminders are on.");remind();
 };
 draw();
}

function notify(title,text){
 toast(title+": "+text);
 if(window.Notification&&Notification.permission==="granted")new Notification(title,{body:text});
}
function remind(){
 if(!load("apcyber-apps",[]).includes("school"))return;
 const today=new Date().toDateString(),sent=load("apcyber-notified",{}),limit=new Date().setHours(0,0,0,0)+864e5;
 const due=load("apcyber-school",[]).filter(t=>!t.done&&new Date(t.due+"T00:00")<=limit&&sent[t.id]!==today);
 if(!due.length)return;
 notify("School reminder",due.map(t=>t.name+(new Date(t.due+"T00:00")<new Date(today)?" (overdue)":new Date(t.due+"T00:00")>new Date(today)?" (tomorrow)":" (today)")).join(", "));
 due.forEach(t=>sent[t.id]=today);save("apcyber-notified",sent);
}
function focusTimer(w,body){
 body.innerHTML=`<h1 style="text-align:center;font-size:56px">25:00</h1><div class="row"><button data-m="25">Study 25 min</button><button data-m="5">Break 5 min</button><button data-m="0">Stop</button></div>`;
 const out=body.querySelector("h1");let end=0,minutes=0;
 body.querySelectorAll("button").forEach(b=>b.onclick=()=>{minutes=+b.dataset.m;end=minutes?Date.now()+minutes*6e4:0;out.textContent=(minutes||25)+":00"});
 const timer=setInterval(()=>{
  if(!w.isConnected)return clearInterval(timer);
  if(!end)return;
  const s=Math.max(0,Math.round((end-Date.now())/1000));
  out.textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
  if(!s){end=0;notify("Study timer",minutes===25?"Nice work. Take a break.":"Break is over.")}
 },500);
}
function cards(w,body){
 body.innerHTML=`<div class="row"><input class="field" placeholder="Question"><input class="field" placeholder="Answer"><button>Add</button></div><div class="card" style="min-height:130px;text-align:center;font-size:20px;cursor:pointer"></div><br><div class="row"><button>Next</button><button>Delete card</button></div>`;
 const [front,back]=body.querySelectorAll("input"),[add,next,del]=body.querySelectorAll("button"),face=body.querySelector(".card");
 let i=0,flipped=false;
 function draw(){const a=load("apcyber-cards",[]);i=a.length?i%a.length:0;face.textContent=a.length?a[i][flipped?1:0]:"Add your first card."}
 add.onclick=()=>{const q=front.value.trim(),a=back.value.trim();if(!q||!a)return;const all=load("apcyber-cards",[]);all.push([q,a]);save("apcyber-cards",all);i=all.length-1;flipped=false;front.value=back.value="";draw()};
 face.onclick=()=>{flipped=!flipped;draw()};
 next.onclick=()=>{i++;flipped=false;draw()};
 del.onclick=()=>{const all=load("apcyber-cards",[]);all.splice(i,1);save("apcyber-cards",all);flipped=false;draw()};
 draw();
}
function gradeCalc(w,body){
 body.innerHTML=`<p class="muted">What do you need on your final?</p><input class="field" type="number" placeholder="Current grade %"><br><br><input class="field" type="number" placeholder="Grade you want %"><br><br><input class="field" type="number" placeholder="Final is worth % of your grade"><h2></h2>`;
 const inputs=[...body.querySelectorAll("input")],out=body.querySelector("h2");
 inputs.forEach(x=>x.oninput=()=>{
  const [now,goal,weight]=inputs.map(n=>parseFloat(n.value));
  out.textContent=[now,goal,weight].every(Number.isFinite)&&weight>0&&weight<=100?"You need "+((goal-now*(1-weight/100))/(weight/100)).toFixed(1)+"% on the final.":"";
 });
}

// FRHSD handbook table: points for Regular courses. Honors adds 1.0, AP adds 1.5, E is always 0.
const FRHSD={"A+":4.6,"A":4.3,"A-":4,"B+":3.6,"B":3.3,"B-":3,"C+":2.6,"C":2.3,"C-":2,"D+":1.6,"D":1.3,"E":0};
const frhsdGPA=list=>{
 const credits=list.reduce((n,c)=>n+c.credits,0);
 const points=list.reduce((n,c)=>n+(c.grade==="E"?0:FRHSD[c.grade]+c.bonus)*c.credits,0);
 return credits?(points/credits).toFixed(2):"–";
};
function gpa(w,body){
 const dark='style="color-scheme:dark;background:#182235"';
 body.innerHTML=`<h2></h2><p class="muted">Uses the FRHSD handbook scale.</p>
 <div class="row"><input class="field name" placeholder="Class name"><select class="field grade" ${dark}>${Object.keys(FRHSD).map(g=>`<option>${g}</option>`).join("")}</select></div>
 <div class="row"><select class="field level" ${dark}><option value="0">Regular</option><option value="1">Honors</option><option value="1.5">AP</option></select><input class="field credits" type="number" min="0.25" step="0.25" value="5" aria-label="Credits"><button>Add class</button></div><div></div>`;
 const q=s=>body.querySelector(s),list=body.lastElementChild;
 function draw(){
  const a=load("apcyber-gpa",[]);
  q("h2").textContent="Weighted GPA: "+frhsdGPA(a);
  list.innerHTML=a.map((c,i)=>`<div class="file-item"><span>${escapeHTML(c.name)}: ${c.grade}, ${c.bonus===1.5?"AP":c.bonus?"Honors":"Regular"}, ${c.credits} credits</span><button data-i="${i}">Remove</button></div>`).join("");
  list.querySelectorAll("button").forEach(b=>b.onclick=()=>{a.splice(+b.dataset.i,1);save("apcyber-gpa",a);draw()});
 }
 q("button").onclick=()=>{
  const name=q(".name").value.trim(),credits=parseFloat(q(".credits").value);
  if(!name||!(credits>0)){toast("Add a class name and credits.");return}
  save("apcyber-gpa",[...load("apcyber-gpa",[]),{name,credits,grade:q(".grade").value,bonus:+q(".level").value}]);
  q(".name").value="";draw();
 };
 draw();
}

const apps=[
 {id:"gpa",name:"FRHSD GPA",icon:"🎓",cat:"Utilities",about:"Weighted GPA on the district scale.",run:gpa},
 {id:"focus",name:"Study Timer",icon:"🍅",cat:"Productivity",about:"Study, then take a break.",run:focusTimer},
 {id:"cards",name:"Flashcards",icon:"🗂️",cat:"Productivity",about:"Quiz yourself.",run:cards},
 {id:"grade",name:"Grade Calculator",icon:"💯",cat:"Utilities",about:"Find the final score you need.",run:gradeCalc},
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
remind();setInterval(remind,6e4);
})();
