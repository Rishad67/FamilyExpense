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
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function setLoggedIn(v){$("authView").classList.toggle("hidden",v);$("appView").classList.toggle("hidden",!v);$("logoutBtn").classList.toggle("hidden",!v);}
function fillOptions(){
  const memberFilterVal=$("memberFilter").value||"general", categoryFilterVal=$("categoryFilter").value;
  $("forMember").innerHTML='<option value="">General (whole family)</option>'+members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join("");
  $("memberFilter").innerHTML='<option value="general">General (whole family)</option>'+members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join("");
  $("memberFilter").value=Array.from($("memberFilter").options).some(o=>o.value===memberFilterVal)?memberFilterVal:"general";
  $("category").innerHTML=categories.map(c=>`<option>${esc(c)}</option>`).join("");
  $("categoryFilter").innerHTML=categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("");
  $("categoryFilter").value=categories.includes(categoryFilterVal)?categoryFilterVal:categories[0];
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
    e.category===category&&
    (member==="general"?e.for_member_id===null:e.for_member_id===member)
  );
  const now=today(), weekStart=startOfWeek(now), nextWeek=addDays(weekStart,7);
  const yearStart=now.slice(0,4)+"-01-01", nextYear=(Number(now.slice(0,4))+1)+"-01-01";
  const total=arr=>arr.reduce((s,x)=>s+Number(x.amount),0);
  const inRange=(date,start,end)=>date>=start&&date<end;
  $("todayTotal").textContent=money(total(expenses.filter(e=>e.date===now)));
  $("weekTotal").textContent=money(total(expenses.filter(e=>inRange(e.date,weekStart,nextWeek))));
  $("monthTotal").textContent=money(total(expenses.filter(e=>e.date.startsWith(now.slice(0,7)))));
  $("yearTotal").textContent=money(total(expenses.filter(e=>inRange(e.date,yearStart,nextYear))));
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
async function deleteExpense(id){
  if(!confirm("Delete this expense?"))return;
  const {error}=await supabase.from("expenses").delete().eq("id",id);
  if(error){msg("formMessage",error.message,true);return;}
  await loadData();msg("formMessage","Expense deleted.");
}
async function start(){
  if(!configured)return;
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){setLoggedIn(false);return;}
  try{$("expenseDate").value=today();await loadData();setLoggedIn(true);}
  catch(e){setLoggedIn(true);msg("formMessage",`Could not load data: ${e.message}`,true);}
}
$("authForm").addEventListener("submit",async ev=>{
  ev.preventDefault();if(!configured){msg("authMessage","Configure Supabase credentials in app.js first.",true);return;}
  msg("authMessage","Signing in…");
  const {error}=await supabase.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  if(error){msg("authMessage",error.message,true);return;}await start();
});
$("logoutBtn").addEventListener("click",async()=>{await supabase.auth.signOut();setLoggedIn(false);});
$("expenseForm").addEventListener("submit",async ev=>{
  ev.preventDefault();
  const amount=Number($("amount").value);
  if(!Number.isFinite(amount)||amount<=0){msg("formMessage","Enter an amount greater than zero.",true);return;}
  $("saveBtn").disabled=true;msg("formMessage","Saving expense…");
  const row={description:$("description").value.trim(),for_member_id:$("forMember").value||null,category:$("category").value,amount,date:$("expenseDate").value};
  const {error}=await supabase.from("expenses").insert(row);
  $("saveBtn").disabled=false;
  if(error){msg("formMessage",error.message,true);return;}
  $("expenseForm").reset();$("expenseDate").value=today();msg("formMessage","Expense saved.");
  await loadData();
});
$("memberForm").addEventListener("submit",async ev=>{
  ev.preventDefault();const name=$("newMember").value.trim();if(!name)return;
  const {error}=await supabase.from("members").insert({name});
  if(error){msg("memberMessage",error.message,true);return;}
  $("newMember").value="";msg("memberMessage","Member added.");await loadData();
});
["fromFilter","toFilter","categoryFilter","memberFilter"].forEach(id=>$(id).addEventListener("change",render));
$("resetFiltersBtn").addEventListener("click",()=>{
  $("fromFilter").value="";$("toFilter").value="";$("categoryFilter").value=categories[0];$("memberFilter").value="general";
  render();
});
$("refreshBtn").addEventListener("click",async()=>{try{await loadData();msg("formMessage","Records refreshed.");}catch(e){msg("formMessage",e.message,true);}});
if(!configured){$("setupNotice").textContent="Setup required: configure Supabase credentials in app.js and run schema.sql in Supabase SQL Editor.";$("setupNotice").classList.remove("hidden");setLoggedIn(false);}
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.error));
if(configured){supabase.auth.onAuthStateChange((_event,session)=>{if(!session)setLoggedIn(false);});start();}
