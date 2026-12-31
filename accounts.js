
;(()=>{
if(!SUPABASE_URL||!SUPABASE_KEY)return;
const KEYS=["notes","files","wallpaper","engine","apps","todo","school","cards","gpa"].map(k=>"apcyber-"+k);
const get=k=>localStorage.getItem(k);
const pick=src=>JSON.stringify(Object.fromEntries(KEYS.filter(k=>src[k]!=null).map(k=>[k,src[k]])));
const snap=()=>pick(Object.fromEntries(KEYS.map(k=>[k,get(k)])));
let db,user,me,syncing=false;
 
const lock=document.createElement("div");
lock.style.cssText="position:fixed;inset:0;z-index:1000;background:#0b1220f7;display:flex;align-items:center;justify-content:center;padding:20px";
document.body.appendChild(lock);
function panel(html){
 lock.style.display="flex";
 lock.innerHTML=`<div class="card" style="width:min(360px,100%);display:flex;flex-direction:column;gap:10px"><h2 style="margin:0">AP Cyber</h2>${html}<p class="muted msg"></p></div>`;
 return s=>lock.querySelector(s);
}
const say=t=>{const m=lock.querySelector(".msg");if(m)m.textContent=t};
 
function loginScreen(){
 const q=panel(`<form style="display:flex;flex-direction:column;gap:10px"><input class="field" type="email" name="email" autocomplete="username" placeholder="Email"><input class="field" type="password" name="password" autocomplete="current-password" placeholder="Password"><button class="in">Log in</button></form><button class="forgot">Forgot password?</button><div class="social" style="display:flex;flex-direction:column;gap:10px"></div><button class="up">Create account</button><button class="guest">Continue as guest</button><span class="muted">The site owner can see your email, sign-up date and last visit, and can block accounts. Your saved items are stored in the owner's database.</span>`);
 q(".guest").onclick=()=>{sessionStorage.setItem("apcyber-guest","1");guest()};
 const creds=()=>({email:q('[type="email"]').value.trim(),password:q('[type="password"]').value});
 (typeof SIGN_IN_WITH==="undefined"?[]:SIGN_IN_WITH).forEach(provider=>{
  const b=document.createElement("button");b.textContent="Continue with "+provider[0].toUpperCase()+provider.slice(1);
  b.onclick=async()=>{const {error}=await db.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+location.pathname}});if(error)say(error.message)};
  q(".social").appendChild(b);
 });
 q(".forgot").onclick=async()=>{
  const {email}=creds();if(!email)return say("Type your email first.");
  const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
  say(error?error.message:"If that account exists, a reset email is on its way.");
 };
 q("form").onsubmit=async e=>{e.preventDefault();const {data,error}=await db.auth.signInWithPassword(creds());if(error)say(error.message);else enter(data.user)};
 q(".up").onclick=async()=>{
  if(creds().password.length<8)return say("Use at least 8 characters.");
  const {data,error}=await db.auth.signUp(creds());
  if(error)say(error.message);else if(data.session)enter(data.user);else say("Check your email to confirm, then log in.");
 };
}
function guest(){
 lock.style.display="none";
 if(document.querySelector(".guest-login"))return;
 const b=document.createElement("button");b.className="dock-btn guest-login";b.title="Log in";b.textContent="🔑";
 b.onclick=()=>{sessionStorage.removeItem("apcyber-guest");b.remove();loginScreen()};
 document.getElementById("dock").appendChild(b);
}
function newPassword(done){
 const q=panel(`<form style="display:flex;flex-direction:column;gap:10px"><input class="field" type="password" autocomplete="new-password" placeholder="New password"><button>Save new password</button></form><button class="cancel">Cancel</button>`);
 q("form").onsubmit=async e=>{e.preventDefault();const {error}=await db.auth.updateUser({password:q("input").value});if(error)say(error.message);else{toast("Password changed");done()}};
 q(".cancel").onclick=done;
}
async function push(){
 if(!me||syncing)return true;
 const now=snap();
 if(now===get("apcyber-synced"))return true;
 syncing=true;
 const {error}=await db.from("user_data").upsert({user_id:user.id,data:JSON.parse(now),updated_at:new Date().toISOString()});
 if(!error)localStorage.setItem("apcyber-synced",now);
 syncing=false;return !error;
}
function wipe(){[...KEYS,"apcyber-synced","apcyber-owner","apcyber-pin","apcyber-notified"].forEach(k=>localStorage.removeItem(k))}
async function logout(force){
 if(!force&&!await push()){toast("Couldn't save to your account. Try again when online.");return}
 await db.auth.signOut();wipe();location.reload();
}
async function enter(u){
 user=u;
 sessionStorage.removeItem("apcyber-guest");document.querySelector(".guest-login")?.remove();
 await db.rpc("touch");
 const {data:profile,error}=await db.from("profiles").select("*").eq("id",u.id).single();
 if(error||!profile.approved||profile.blocked){
  const q=panel(`<p>${error?"Couldn't load your account.":profile.blocked?"This account is blocked.":"Waiting for the owner to approve your account."}</p><button class="retry">Check again</button><button class="out">Log out</button>`);
  q(".retry").onclick=()=>enter(u);
  q(".out").onclick=async()=>{await db.auth.signOut();loginScreen()};
  return;
 }
 const owner=get("apcyber-owner"),unsaved=owner===u.id&&snap()!==get("apcyber-synced");
 if(!unsaved){
  const {data:row,error:fail}=await db.from("user_data").select("data").eq("user_id",u.id).maybeSingle();
  if(fail)return panel("<p>Couldn't load your saved items. Refresh to try again.</p>");
  if(owner&&owner!==u.id){wipe()}
  localStorage.setItem("apcyber-owner",u.id);
  if(row){
   const cloud=pick(row.data),changed=cloud!==snap();
   if(changed){KEYS.forEach(k=>localStorage.removeItem(k));Object.entries(row.data).forEach(([k,v])=>{if(KEYS.includes(k))localStorage.setItem(k,v)})}
   localStorage.setItem("apcyber-synced",cloud);
   if(changed)return location.reload();
  }
 }
 me=profile;
 await push();
 setInterval(push,5000);
 document.addEventListener("visibilitychange",push);
 controls();
 if(get("apcyber-pin"))pinScreen();else lock.style.display="none";
}
async function hash(pin){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(user.id+pin));
 return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
function pinScreen(){
 const q=panel(`<input class="field" type="password" inputmode="numeric" placeholder="PIN"><button class="ok">Unlock</button><button class="out">Forgot PIN? Log out</button>`);
 q(".ok").onclick=async()=>{if(await hash(q("input").value)===get("apcyber-pin"))lock.style.display="none";else say("Wrong PIN.")};
 q(".out").onclick=()=>logout();
}
function account(){
 const w=makeWindow("👤 Account",`<p></p><input class="field" type="password" inputmode="numeric" placeholder="New PIN, 4 to 8 digits (empty removes it)"><br><br><div class="row"><button>Save PIN</button><button>Lock now</button><button>Log out</button><button>Change password</button></div><p class="muted">The PIN locks the screen on this device. Your password protects the account.</p>`,{width:"430px",height:"330px"});
 w.querySelector("p").textContent=user.email;
 const [save,lockNow,out,change]=w.querySelectorAll(".win-body button");
 save.onclick=async()=>{
  const pin=w.querySelector("input").value;
  if(!pin){localStorage.removeItem("apcyber-pin");toast("PIN removed");return}
  if(!/^\d{4,8}$/.test(pin)){toast("Use 4 to 8 digits.");return}
  localStorage.setItem("apcyber-pin",await hash(pin));w.querySelector("input").value="";toast("PIN saved");
 };
 lockNow.onclick=()=>{if(get("apcyber-pin"))pinScreen();else toast("Save a PIN first.")};
 out.onclick=()=>logout();
 change.onclick=()=>newPassword(()=>lock.style.display="none");
}
function admin(){
 const w=makeWindow("🛡️ Admin",`<p class="muted">Loading…</p>`,{width:"650px",height:"450px"});
 const body=w.querySelector(".win-body");
 async function draw(){
  const {data,error}=await db.from("profiles").select("*").order("created_at");
  if(error){body.textContent=error.message;return}
  const count=f=>data.filter(f).length;
  body.innerHTML=`<p class="muted">${data.length} accounts, ${count(p=>!p.approved&&!p.blocked)} waiting, ${count(p=>p.blocked)} blocked</p><input class="field" placeholder="Search by email">`;
  body.querySelector("input").oninput=e=>body.querySelectorAll(".file-item").forEach(r=>r.style.display=r.textContent.toLowerCase().includes(e.target.value.toLowerCase())?"flex":"none");
  data.forEach(p=>{
   const row=document.createElement("div");row.className="file-item";row.style.gap="8px";
   const info=document.createElement("span");info.style.flex="1";
   info.textContent=`${p.email}: ${p.is_admin?"Admin":p.blocked?"Blocked":p.approved?"Approved":"Waiting"} (joined ${new Date(p.created_at).toLocaleDateString()}, last seen ${new Date(p.last_seen).toLocaleString()})`;
   row.appendChild(info);
   if(p.id!==user.id)for(const [field,on,off] of [["approved","Remove approval","Approve"],["blocked","Unblock","Block"]]){
    const b=document.createElement("button");b.textContent=p[field]?on:off;
    b.onclick=async()=>{const {error}=await db.from("profiles").update({[field]:!p[field]}).eq("id",p.id);if(error)toast(error.message);draw()};
    row.appendChild(b);
   }
   body.appendChild(row);
  });
 }
 draw();
}
function controls(){
 const profile=document.querySelector("#startMenu button");
 profile.onclick=()=>{toggleStart();account()};
 if(me.is_admin){
  const b=document.createElement("button");b.className="dock-btn";b.title="Admin";b.textContent="🛡️";b.onclick=admin;
  document.getElementById("dock").appendChild(b);
 }
}
 
panel("<p>Loading…</p>");
const s=document.createElement("script");
s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
s.onerror=()=>say("Couldn't load the login service on this network, Please try again later.");
s.onload=async()=>{
 const recovering=location.hash.includes("type=recovery"),problem=new URLSearchParams(location.hash.slice(1)).get("error_description");
 db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 const {data}=await db.auth.getSession();
 if(data.session&&recovering)newPassword(()=>enter(data.session.user));
 else if(data.session)enter(data.session.user);else if(sessionStorage.getItem("apcyber-guest"))guest();else loginScreen();
 if(problem)say(problem);
};
document.head.appendChild(s);
})();
