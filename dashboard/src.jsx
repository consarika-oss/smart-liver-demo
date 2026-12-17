import React, {useEffect,useMemo,useState} from "react";
import {createRoot} from "react-dom/client";
import demoPatients from "./demo-data.json";
import "./style.css";

const API=import.meta.env.VITE_API_URL||(import.meta.env.PROD?import.meta.env.BASE_URL.replace(/\/$/,""):"");
const DEMO_STORAGE_KEY="smart-liver-demo-patients";
function summarize(patients){
 const queries=patients.flatMap(p=>(p.queries||[]).map(q=>({...q,patientId:p.id,patientName:p.name})));
 const weightsDue=patients.filter(p=>!p.weights?.length||(Date.now()-new Date(p.weights.at(-1).date).getTime())>14*86400000);
 const recentWeights=patients.flatMap(p=>(p.weights||[]).slice(-1).map(w=>({patientId:p.id,name:p.name,...w})));
 return {totalPatients:patients.length,queries,weightsDue,recentWeights};
}
function App(){
 const [patients,setPatients]=useState([]),[summary,setSummary]=useState({}),[selected,setSelected]=useState(null),[demoMode,setDemoMode]=useState(false);
 const [tab,setTab]=useState("overview"),[error,setError]=useState(""),[form,setForm]=useState({name:"",age:"",phone:"",goalWeight:""});
 async function load(){
  try{const [p,s]=await Promise.all([fetch(API+"/api/patients"),fetch(API+"/api/summary")]);
   if(!p.ok||!s.ok) throw new Error("API unavailable");
   const ps=await p.json();setDemoMode(false);setError("");setPatients(ps);setSummary(await s.json());setSelected(current=>current||ps[0]||null);
  }catch{
   let localPatients=demoPatients;
   try{const saved=localStorage.getItem(DEMO_STORAGE_KEY);if(saved)localPatients=JSON.parse(saved);}
   catch{setError("Browser storage is unavailable; demo changes may not persist.");}
   if(!Array.isArray(localPatients))localPatients=demoPatients;
   setDemoMode(true);setPatients(localPatients);setSummary(summarize(localPatients));setSelected(current=>current||localPatients[0]||null);
  }
 }
 useEffect(()=>{load()},[]);
 const current=patients.find(p=>p.id===selected?.id)||selected;
 async function addPatient(e){
  e.preventDefault();
  if(demoMode){
   const participant={id:`DEMO-${Date.now()}`,name:form.name,age:Number(form.age)||null,phone:"",goalWeight:Number(form.goalWeight)||null,enrolledOn:new Date().toISOString().slice(0,10),currentWeight:null,medicines:[],weights:[],logs:[],queries:[],notes:"Synthetic local demo record"};
   const updated=[...patients,participant];setPatients(updated);setSummary(summarize(updated));setSelected(participant);
   try{localStorage.setItem(DEMO_STORAGE_KEY,JSON.stringify(updated));setError("");}
   catch{setError("Could not save demo data in this browser; the new record is temporary.");}
   setForm({name:"",age:"",phone:"",goalWeight:""});setTab("patients");return;
  }
  try{
   const response=await fetch(API+"/api/patients",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)});
   if(!response.ok)throw new Error("Could not save participant");
   setForm({name:"",age:"",phone:"",goalWeight:""});await load();setTab("patients");
  }catch{setError("Could not save participant");}
 }
 const alerts=useMemo(()=>patients.flatMap(p=>{
  const last=p.weights?.at(-1);const due=!last||(Date.now()-new Date(last.date).getTime())>14*86400000;
  const query=(p.queries||[]).length>0;
  return [...(due?[{id:p.id,title:"Fortnightly weight entry due",name:p.name}]:[]),...(query?[{id:p.id,title:"Participant query pending",name:p.name}]:[])];
 }),[patients]);
 return <div className="shell">
  <aside><div className="brand">SMART<span>LIVER</span></div><p className="muted">Patient-centered research dashboard</p>
   {["overview","patients","alerts","add"].map(t=><button key={t} className={tab===t?"nav active":"nav"} onClick={()=>setTab(t)}>{t==="add"?"＋ Add participant":t[0].toUpperCase()+t.slice(1)}</button>)}
   <div className="sideNote">Demonstration system<br/>Use synthetic data only</div>
  </aside>
  <main><header><div><small>AIIMS / GASTROENTEROLOGY · PROTOTYPE</small><h1>{tab==="overview"?"Clinic overview":tab==="patients"?"Participants":tab==="alerts"?"Follow-up alerts":"Register participant"}</h1></div><span className="pill">MVP DEMO</span></header>
   {demoMode&&<div className="notice">Public demo mode: synthetic sample data only. Changes stay in this browser and are not sent to a clinic.</div>}
   {error&&<div className="error">{error}</div>}
   {tab==="overview"&&<><section className="stats">
    <div className="stat"><small>Enrolled participants</small><strong>{summary.totalPatients??patients.length}</strong></div>
    <div className="stat"><small>Weight checks due</small><strong>{summary.weightsDue?.length??0}</strong></div>
    <div className="stat"><small>Participant queries</small><strong>{summary.queries?.length??0}</strong></div>
    <div className="stat"><small>Follow-up flags</small><strong>{alerts.length}</strong></div>
   </section>   <section className="panel"><h2>Recent weight entries</h2><table><thead><tr><th>Participant</th><th>Date</th><th>Weight</th></tr></thead><tbody>{(summary.recentWeights||[]).map(w=><tr key={`${w.patientId}-${w.date}`}><td>{w.name}</td><td>{w.date}</td><td>{w.weight} kg</td></tr>)}</tbody></table></section>
   <section className="panel"><h2>Priority follow-up</h2>{alerts.length?alerts.map(a=><div key={`${a.id}-${a.title}`} className="alertRow"><span className="dot"></span><div><b>{a.title}</b><small>{a.name} · {a.id}</small></div><button onClick={()=>{setSelected(patients.find(p=>p.id===a.id));setTab("patients")}}>Review</button></div>):<p className="muted">No follow-up flags in the demo dataset.</p>}</section></>}
   {tab==="patients"&&<div className="twoCol"><section className="panel"><h2>Participant list</h2>{patients.map(p=><button key={p.id} className={"patient "+(current?.id===p.id?"chosen":"")} onClick={()=>setSelected(p)}><b>{p.name}</b><small>{p.id} · Enrolled {p.enrolledOn}</small></button>)}</section>
    {current&&<section className="panel detail"><h2>{current.name}</h2><small>{current.id} · {current.age||"—"} years</small><div className="detailGrid"><div><small>Current weight</small><b>{current.currentWeight??"—"} kg</b></div><div><small>Agreed target</small><b>{current.goalWeight??"—"} kg</b></div></div>
     <h3>Weight history</h3>{(current.weights||[]).map(w=><div key={`${w.date}-${w.weight}`} className="history"><span>{w.date}</span><b>{w.weight} kg</b></div>)}
     <h3>Recent self-management logs</h3>{(current.logs||[]).slice(-8).reverse().map(l=><div key={`${l.date}-${l.type}-${l.status}`} className="history"><span>{l.date} · {l.type}</span><b>{l.status}</b></div>)}
     <h3>Participant queries</h3>{(current.queries||[]).map(q=><div key={`${q.date}-${q.message}`} className="query">{q.date}: {q.message}</div>)}
     <p className="muted">Review entries clinically; automated flags are prompts, not clinical decisions.</p>
    </section>}</div>}
   {tab==="alerts"&&<section className="panel"><h2>Follow-up queue</h2>{alerts.map(a=><div key={`${a.id}-${a.title}`} className="alertRow"><span className="dot"></span><div><b>{a.title}</b><small>{a.name} · {a.id}</small></div><button onClick={()=>{setSelected(patients.find(p=>p.id===a.id));setTab("patients")}}>Open record</button></div>)}</section>}
   {tab==="add"&&<section className="panel formPanel"><h2>New participant</h2><form onSubmit={addPatient}>{[["name","Participant name","text"],["age","Age","number"],["phone","Contact number","tel"],["goalWeight","Agreed target weight (kg)","number"]].map(([k,l,t])=><label key={k}>{l}<input type={t} value={form[k]} required={k==="name"} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}<button className="primary">Save participant</button></form></section>}
   <footer>Prototype only · No diagnosis, prescribing or emergency monitoring · {demoMode?"Synthetic demo data only.":"Clinic API connected."}</footer>
  </main>
 </div>
}
createRoot(document.getElementById("root")).render(<App/>);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
