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
 <div class="browserbar">
  <button class="mode on" data-mode="quick">Quick browser</button>
  <button class="mode" data-mode="remote">Remote browser</button>
 </div>
 <div class="quick" style="display:flex;flex-direction:column;flex:1;min-height:0">
  <div class="tabs"></div>
  <div class="browserbar">
   <button data-act="back" title="Back">←</button>
   <button data-act="reload" title="Reload">↻</button>
   <input class="field" data-el="address" placeholder="Search or enter a website">
   <select class="field" data-el="engine" style="width:auto" title="Search engine">
    <option value="https://www.google.com/search?q=">Google</option>
    <option value="https://duckduckgo.com/?q=">DuckDuckGo</option>
    <option value="https://search.brave.com/search?q=">Brave</option>
   </select>
   <button data-act="go">Go</button>
   <button data-act="external" title="Open in a new tab">↗</button>
  </div>
  <div class="pages"></div>
 </div>
 <div class="remote" hidden style="display:flex;flex-direction:column;flex:1;min-height:0">
  <div class="browserbar">
   <input class="field" data-el="server" placeholder="https://your-neko-server.example.com">
   <button data-act="connect">Connect</button>
   <button data-act="disconnect">Disconnect</button>
  </div>
  <div class="pages"><div class="startpage">Enter your Neko server address, then select Connect. Websites then open inside this window, using the remote browser's own tabs and address bar.</div></div>
 </div>`,{width:"950px",height:"620px",noPad:true});
 const $=q=>w.querySelector(q);
 const quick=$(".quick"),remote=$(".remote"),tabBar=$(".tabs"),pages=quick.querySelector(".pages");
 const address=$('[data-el="address"]'),engine=$('[data-el="engine"]'),server=$('[data-el="server"]');
 let tabs=[],current;
 engine.value=localStorage.getItem("apcyber-engine")||engine.options[0].value;
 engine.onchange=()=>localStorage.setItem("apcyber-engine",engine.value);

 function newTab(){
  const t={history:[],index:-1,view:document.createElement("div")};
  t.view.className="startpage";
  t.view.innerHTML="<h2>New tab</h2><p class='muted'>Some sites, including search results, refuse to load here. Use ↗ to open them separately, or use the Remote browser.</p>";
  pages.appendChild(t.view);tabs.push(t);select(t);
 }
 function select(t){
  current=t;
  tabs.forEach(x=>x.view.hidden=x!==t);
  address.value=t.history[t.index]||"";
  drawTabs();
 }
 function closeTab(t){
  const i=tabs.indexOf(t);
  t.view.remove();tabs.splice(i,1);
  if(!tabs.length)newTab();
  else select(t===current?tabs[Math.max(0,i-1)]:current);
 }
 function drawTabs(){
  tabBar.innerHTML="";
  tabs.forEach(t=>{
   const b=document.createElement("button");
   b.className="tab"+(t===current?" on":"");
   const name=document.createElement("span");
   name.textContent=t.index<0?"New tab":new URL(t.history[t.index]).hostname;
   const x=document.createElement("b");x.textContent="×";
   x.onclick=e=>{e.stopPropagation();closeTab(t)};
   b.append(name,x);b.onclick=()=>select(t);tabBar.appendChild(b);
  });
  const add=document.createElement("button");
  add.className="tab";add.textContent="＋";add.title="New tab";add.onclick=newTab;
  tabBar.appendChild(add);
 }
 const PROXY_BASE = "https://my-backend-kf9.onrender.com/proxy?url=";
 function show(){
  const t=current,url=t.history[t.index];
  const f=document.createElement("iframe");
  f.title="Web page";f.style.background="white";
  f.sandbox="allow-forms allow-scripts allow-same-origin allow-popups";
  f.src=PROXY_BASE+encodeURIComponent(url);f.hidden=t!==current;f.hidden=t!==current;
  t.view.replaceWith(f);t.view=f;
  select(t);
 }
 function toURL(v){
  const looksLikeSite=!/\s/.test(v)&&(/^https?:\/\//i.test(v)||/^[^/]+\.[a-z]{2,}(\/|$|:|\?)/i.test(v));
  if(!looksLikeSite)return engine.value+encodeURIComponent(v);
  return /^https?:\/\//i.test(v)?v:"https://"+v;
 }
 function go(){
  const v=address.value.trim();if(!v)return;
  let url;
  try{url=new URL(toURL(v)).href}catch(e){toast("That address isn't valid.");return}
  if(new URL(url).origin===location.origin){toast("AP Cyber can't open itself here.");return}
  current.history=current.history.slice(0,current.index+1);
  current.history.push(url);current.index++;
  show();
 }
 function connect(){
  let url;
  try{url=new URL(server.value.trim())}catch(e){toast("Enter a full https:// address.");return}
  if(url.protocol!=="https:"||url.origin===location.origin){toast("Use your server's https:// address.");return}
  localStorage.setItem("apcyber-neko",url.href);
  const f=document.createElement("iframe");
  f.title="Remote browser";
  f.allow="autoplay; fullscreen; clipboard-read; clipboard-write";
  f.src=url.href;
  remote.querySelector(".pages").replaceChildren(f);
 }
 const actions={
  go,connect,
  back(){if(current.index>0){current.index--;show()}},
  reload(){if(current.index>=0)show()},
  external(){if(current.index>=0)window.open(current.history[current.index],"_blank","noopener")},
  disconnect(){
   localStorage.removeItem("apcyber-neko");
   remote.querySelector(".pages").innerHTML="<div class='startpage'>Disconnected.</div>";
  }
 };
 w.querySelectorAll("[data-act]").forEach(b=>b.onclick=actions[b.dataset.act]);
 address.onkeydown=e=>{if(e.key==="Enter")go()};
 server.onkeydown=e=>{if(e.key==="Enter")connect()};
 w.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{
  const isRemote=b.dataset.mode==="remote";
  quick.hidden=isRemote;remote.hidden=!isRemote;
  w.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("on",x===b));
  if(isRemote&&server.value&&!remote.querySelector("iframe"))connect();
 });
 server.value=localStorage.getItem("apcyber-neko")||"";
 newTab();
}
