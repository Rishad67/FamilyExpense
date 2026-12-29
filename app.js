import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Configure these with your Supabase Project URL and anon/publishable key.
const SUPABASE_URL = "https://uhixcueglhtftkwwdomz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_UCwCBuyfYG0cJ_FMUWbSdw_drfHtiwz";
const configured = !SUPABASE_URL.includes("YOUR-PROJECT") && !SUPABASE_ANON_KEY.includes("YOUR_");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("en-BD",{style:"currency",currency:"BDT",maximumFractionDigits:2}).format(Number(n||0));
const today = () => new Date().toLocaleDateString("en-CA");
const categories = ["Personal","Food & groceries","Housing","Utilities","Transport","Medical","Education","Shopping","Donation"];
let members=[], expenses=[];

function msg(id,text,error=false){const el=$(id);el.textContent=text;el.classList.toggle("error",error);}
let toastTimer=null;
function notify(text,error=false){
  const t=$("toast");if(!t)return;
  t.textContent=text;t.classList.toggle("error",error);t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove("show"),3200);
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function setLoggedIn(v){$("authView").classList.toggle("hidden",v);$("appView").classList.toggle("hidden",!v);$("logoutBtn").classList.toggle("hidden",!v);}
function fillOptions(){
  const memberFilterVal=$("memberFilter").value||"all", categoryFilterVal=$("categoryFilter").value||"all";
  $("forMember").innerHTML='<option value="">General (whole family)</option>'+members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join("");
  $("memberFilter").innerHTML='<option value="all">All members &amp; General</option><option value="general">General (whole family)</option>'+members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join("");
  $("memberFilter").value=Array.from($("memberFilter").options).some(o=>o.value===memberFilterVal)?memberFilterVal:"all";
  $("category").innerHTML=categories.map(c=>`<option>${esc(c)}</option>`).join("");
  $("categoryFilter").innerHTML='<option value="all">All categories</option>'+categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("");
  $("categoryFilter").value=categoryFilterVal==="all"||categories.includes(categoryFilterVal)?categoryFilterVal:"all";
  $("memberList").innerHTML=members.length?members.map(m=>`<span class="chip">${esc(m.name)}</span>`).join(""):'<span class="member-empty">No members added yet.</span>';
}
async function loadData(){
  const [m,e]=await Promise.all([
    supabase.from("members").select("id,name").order("name"),
    supabase.from("expenses").select("id,description,for_member_id,category,amount,date,members(name)").order("date",{ascending:false}).order("created_at",{ascending:false}).limit(1000)
  ]);
  if(m.error)throw m.error;if(e.error)throw e.error;
  members=m.data||[];expenses=e.data||[];fillOptions();render();
}
function startOfWeek(date){
  const d=new Date(date+"T12:00:00");
  const day=(d.getDay()+6)%7; // Monday is the first day of the week.
  d.setDate(d.getDate()-day);
  return d.toLocaleDateString("en-CA");
}
function addDays(date,days){
  const d=new Date(date+"T12:00:00");d.setDate(d.getDate()+days);
  return d.toLocaleDateString("en-CA");
}
function render(){
  const from=$("fromFilter").value, to=$("toFilter").value, category=$("categoryFilter").value, member=$("memberFilter").value;
  const invalidRange=Boolean(from&&to&&from>to);
  const visible=expenses.filter(e=>
    (!from||e.date>=from)&&
    (!to||e.date<=to)&&
    (category==="all"||e.category===category)&&
    (member==="all"||(member==="general"?e.for_member_id===null:e.for_member_id===member))
  );
  const now=today(), weekStart=startOfWeek(now), nextWeek=addDays(weekStart,7);
  const yearStart=now.slice(0,4)+"-01-01", nextYear=(Number(now.slice(0,4))+1)+"-01-01";
  const total=arr=>arr.reduce((s,x)=>s+Number(x.amount),0);
  const inRange=(date,start,end)=>date>=start&&date<end;
  $("todayTotal").textContent=money(total(expenses.filter(e=>e.date===now)));
  $("weekTotal").textContent=money(total(expenses.filter(e=>inRange(e.date,weekStart,nextWeek))));
  $("monthTotal").textContent=money(total(expenses.filter(e=>e.date.startsWith(now.slice(0,7)))));
  const yearSum=total(expenses.filter(e=>inRange(e.date,yearStart,nextYear)));
  const yearDaysElapsed=Math.floor((new Date(now+"T12:00:00")-new Date(yearStart+"T12:00:00"))/86400000)+1;
  $("yearTotal").textContent=money(yearSum);
  $("dailyAvgTotal").textContent=money(yearDaysElapsed>0?yearSum/yearDaysElapsed:0);
  $("todayLabel").textContent=new Date().toLocaleDateString("en-BD",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
  $("expenseCount").textContent=`${visible.length} record${visible.length===1?"":"s"} · ${money(total(visible))}`;
  const emptyText=invalidRange?"From date must be on or before To date.":"No expenses found for these filters.";
  $("expenseList").innerHTML=visible.length?visible.map(e=>`
    <article class="expense-row">
      <div class="expense-main"><div class="expense-title">${esc(e.description)}</div>
      <div class="expense-meta"><span class="meta-pill">${esc(e.category)}</span>For: ${esc(e.members?.name||"General")} · ${esc(e.date)}</div></div>
      <div class="amount-tools"><strong>${money(e.amount)}</strong><button class="danger smallbtn" data-delete="${e.id}" title="Delete expense" aria-label="Delete expense">×</button></div>
    </article>`).join(""):`<p class="empty-state">${esc(emptyText)}</p>`;
  document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteExpense(b.dataset.delete)));
}
let draftExpenses=[];
function hasFormInput(){
  return Boolean($("description").value.trim()||$("amount").value.trim());
}
function updateSaveButtonLabel(){
  const n=draftExpenses.length+(hasFormInput()?1:0);
  $("saveBtn").textContent=n>1?`Save all (${n})`:"Save expense";
}
function memberName(id){
  if(!id)return "General";
  const m=members.find(x=>x.id===id);
  return m?m.name:"General";
}
function renderDrafts(){
  const count=draftExpenses.length;
  $("draftPanel").classList.toggle("hidden",count===0);
  updateSaveButtonLabel();
  if(!count){$("draftList").innerHTML="";return;}
  const sum=draftExpenses.reduce((s,x)=>s+Number(x.amount),0);
  $("draftSummary").textContent=`Pending list · ${count} expense${count===1?"":"s"} · Total ${money(sum)}`;
  $("draftList").innerHTML=draftExpenses.map((d,i)=>`
    <div class="expense-row">
      <div class="expense-main">
        <div class="expense-title">${esc(d.description)}</div>
        <div class="expense-meta"><span class="meta-pill">${esc(d.category)}</span>For: ${esc(memberName(d.for_member_id))} · ${esc(d.date)}</div>
      </div>
      <div class="amount-tools"><strong>${money(d.amount)}</strong><button class="danger smallbtn" type="button" data-remove-draft="${i}" title="Remove from list" aria-label="Remove from list">×</button></div>
    </div>`).join("");
  document.querySelectorAll("[data-remove-draft]").forEach(b=>b.addEventListener("click",()=>{
    draftExpenses.splice(Number(b.dataset.removeDraft),1);
    renderDrafts();
  }));
}
function readExpenseForm(){
  const amount=Number($("amount").value), description=$("description").value.trim(), date=$("expenseDate").value;
  if(!description){msg("formMessage","Enter a description.",true);$("description").focus();return null;}
  if(!Number.isFinite(amount)||amount<=0){msg("formMessage","Enter an amount greater than zero.",true);$("amount").focus();return null;}
  if(!date){msg("formMessage","Select a date.",true);return null;}
  return {description,for_member_id:$("forMember").value||null,category:$("category").value,amount,date};
}
function resetExpenseForm(){
  $("expenseForm").reset();
  $("expenseDate").value=today();
}
async function deleteExpense(id){
  if(!confirm("Delete this expense?"))return;
  try{
    const {error}=await supabase.from("expenses").delete().eq("id",id);
    if(error)throw error;
    await loadData();msg("formMessage","Expense deleted.");notify("Expense deleted.");
  }catch(e){msg("formMessage",e.message,true);notify(e.message,true);}
}
async function start(){
  if(!configured)return;
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){setLoggedIn(false);return;}
  try{const now=today();$("expenseDate").value=now;$("toFilter").value=now;$("fromFilter").value=addDays(now,-10);await loadData();setLoggedIn(true);}
  catch(e){setLoggedIn(true);msg("formMessage",`Could not load data: ${e.message}`,true);}
}
$("authForm").addEventListener("submit",async ev=>{
  ev.preventDefault();if(!configured){msg("authMessage","Configure Supabase credentials in app.js first.",true);return;}
  msg("authMessage","Signing in…");
  const {error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  if(error){msg("authMessage",error.message,true);return;}await start();
});
$("logoutBtn").addEventListener("click",async()=>{draftExpenses=[];renderDrafts();await supabase.auth.signOut();setLoggedIn(false);});
$("addToListBtn").addEventListener("click",()=>{
  const row=readExpenseForm();if(!row)return;
  draftExpenses.push(row);
  resetExpenseForm();
  renderDrafts();
  msg("formMessage",`Added to list (${draftExpenses.length} pending). Add more or press Save.`);
  $("description").focus();
});
$("clearDraftsBtn").addEventListener("click",()=>{
  draftExpenses=[];renderDrafts();
  msg("formMessage","Pending list cleared.");notify("Pending list cleared.");
});
["description","amount"].forEach(id=>$(id).addEventListener("input",updateSaveButtonLabel));
$("expenseForm").addEventListener("submit",async ev=>{
  ev.preventDefault();
  const rows=draftExpenses.slice();
  if(hasFormInput()||!rows.length){
    const current=readExpenseForm();if(!current)return;
    rows.push(current);
  }
  $("saveBtn").disabled=true;msg("formMessage",rows.length>1?`Saving ${rows.length} expenses…`:"Saving expense…");
  try{
    const {error}=await supabase.from("expenses").insert(rows);
    if(error)throw error;
    const dates=rows.map(r=>r.date).sort(), minDate=dates[0], maxDate=dates[dates.length-1];
    draftExpenses=[];
    resetExpenseForm();renderDrafts();
    // Show the saved rows in the ledger without leaving a narrow category/member filter active.
    $("categoryFilter").value="all";$("memberFilter").value="all";
    if($("fromFilter").value&&minDate<$("fromFilter").value)$("fromFilter").value=minDate;
    if($("toFilter").value&&maxDate>$("toFilter").value)$("toFilter").value=maxDate;
    await loadData();
    const doneText=rows.length>1?`${rows.length} expenses saved.`:"Expense saved.";
    msg("formMessage",doneText);notify(doneText);
    $("ledgerSection").open=true;
    $("ledgerSection").scrollIntoView({behavior:"smooth",block:"nearest"});
  }catch(e){
    msg("formMessage",e.message,true);notify(e.message,true);
  }finally{
    $("saveBtn").disabled=false;
  }
});
$("memberForm").addEventListener("submit",async ev=>{
  ev.preventDefault();const name=$("newMember").value.trim();if(!name)return;
  try{
    const {error}=await supabase.from("members").insert({name});
    if(error)throw error;
    $("newMember").value="";await loadData();
    msg("memberMessage","Member added.");notify("Member added.");
  }catch(e){msg("memberMessage",e.message,true);notify(e.message,true);}
});
["fromFilter","toFilter","categoryFilter","memberFilter"].forEach(id=>{
  $(id).addEventListener("input",render);
  $(id).addEventListener("change",render);
});
$("resetFiltersBtn").addEventListener("click",()=>{
  const now=today();
  $("fromFilter").value=addDays(now,-10);$("toFilter").value=now;
  $("categoryFilter").value="all";$("memberFilter").value="all";
  render();
});
$("refreshBtn").addEventListener("click",async()=>{try{await loadData();notify("Records refreshed.");}catch(e){notify(e.message,true);}});

// Re-fetch data when returning to the tab so updates from other family members appear automatically.
let lastAutoRefresh=0;
document.addEventListener("visibilitychange",async()=>{
  if(document.visibilityState!=="visible"||$("appView").classList.contains("hidden"))return;
  const nowTs=Date.now();
  if(nowTs-lastAutoRefresh<5000)return;
  lastAutoRefresh=nowTs;
  try{await loadData();}catch(_){/* Keep existing data if offline. */}
});

if(!configured){$("setupNotice").textContent="Setup required: configure Supabase credentials in app.js and run schema.sql in Supabase SQL Editor.";$("setupNotice").classList.remove("hidden");setLoggedIn(false);}
if("serviceWorker" in navigator){
  let hadController=Boolean(navigator.serviceWorker.controller),swReloading=false,swReg=null;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(!hadController){hadController=true;return;}
    if(swReloading)return;swReloading=true;window.location.reload();
  });
  window.addEventListener("load",()=>{
    navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"})
      .then(reg=>{swReg=reg;return reg.update();})
      .catch(console.error);
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.visibilityState==="visible"&&swReg)swReg.update().catch(()=>{});
  });
}
if(configured){supabase.auth.onAuthStateChange((_event,session)=>{if(!session)setLoggedIn(false);});start();}
