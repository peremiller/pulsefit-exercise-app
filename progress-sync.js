const site = "https://pulsefit.ajmillertperez562.chatgpt.site";
const primary = "https://pulsefit-exercise-app.vercel.app";
const endpoint = site + "/api/progress";
const fields = ["workouts","cardio","challenges","leeLog"];
const snapshot = state => structuredClone(Object.fromEntries(fields.map(k => [k,state[k]])));
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);

function mergeChecks(base, local, remote) {
  const merged = {};
  for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    if (!/^[a-z0-9_/-]+$/i.test(k) || Object.hasOwn(Object.prototype,k)) throw Error("Invalid key");
    const before = new Set(base?.[k] || []);
    const current = new Set(local[k] || []);
    const result = new Set(remote[k] || []);
    for (const v of before) if (!current.has(v)) result.delete(v);
    for (const v of current) if (!before.has(v)) result.add(v);
    if (result.size) merged[k] = [...result].sort();
  }
  return merged;
}
function records(local,remote) {
  const entries = new Map();
  for(const row of [...remote,...local]) {
    const key = row.leeKey || (row.militaryDay != null ? "military-"+row.militaryDay :
      JSON.stringify([row.date,row.name,row.type,row.min,row.km,row.vol]));
    if (!entries.has(key)) entries.set(key,row);
  }
  return [...entries.values()].sort((a,b)=>b.date-a.date);
}
export function mergeProgress(base, local, remote) {
  if (!remote) return local;
  const leeLog = mergeChecks(base?.leeLog,local.leeLog,remote.leeLog);
  const challenges = mergeChecks(base?.challenges,local.challenges,remote.challenges);
  const workouts = records(local.workouts,remote.workouts).filter(row =>
    (!row.leeKey || leeLog[row.leeKey]?.length === 12) &&
    (row.militaryDay == null || challenges.military28?.includes(row.militaryDay)));
  for (const [key,marks] of Object.entries(leeLog)) {
    if(marks.length === 12 && !workouts.some(w=>w.leeKey===key))
      workouts.unshift({leeKey:key,name:"Bruce Lee · Weekly session",date:Date.now(),vol:0,min:0});
  }
  return {workouts,cardio:records(local.cardio,remote.cardio),challenges,leeLog};
}

export function connectProgress(state, apply, blocked) {
  const text = document.querySelector("#syncStatus");
  const action = document.querySelector("#connectProgress");
  const status = message => {text.textContent=message;};
  let token, base, running=false, queued=false;
  try {
    const match = location.hash.match(/^#pf=([a-f0-9]{64})\.([a-f0-9]{64})$/);
    if(match) {
      history.replaceState(null,"",location.pathname);
      if(location.origin===primary && sessionStorage.getItem("pf_pending")===match[1]){
        sessionStorage.removeItem("pf_pending");
        localStorage.setItem("pf_device",match[2]);
      }
    }
    token=localStorage.getItem("pf_device");
    base=JSON.parse(localStorage.getItem("pf_last_sync") || "null");
  } catch { status("Enable browser storage to connect."); return ()=>{}; }
  const request = async (method, data) => {
    const response=await fetch(endpoint,{method,cache:"no-store",credentials:"omit",
      headers:{"X-PulseFit":token},body:data ? JSON.stringify(data) : undefined,
      signal:AbortSignal.timeout(15000)});
    if(response.status===401) {
      localStorage.removeItem("pf_device");
      location.reload();
    }
    if(response.status===409) {queued=true; throw Error("retry");}
    if(!response.ok) throw Error("sync");
    return response.json();
  };
  async function sync() {
    if(!token || blocked() || !navigator.onLine) {
      if(token) status(blocked() ? "Sync paused to protect local records." : "Offline · Will retry when connected.");
      return;
    }
    if(running) {queued=true;return;}
    running=true;
    try {
      const remote=await request("GET");
      const current=snapshot(state);
      const merged=mergeProgress(base,current,remote.data);
      if(!equal(merged,remote.data)) await request("POST",{rev:remote.rev,data:merged});
      if(localStorage.getItem("pf_device")!==token) return;
      if(!equal(current,snapshot(state))) {base=current;queued=true;return;}
      if(!equal(current,merged) && !apply(merged)) throw Error("storage");
      localStorage.setItem("pf_last_sync",JSON.stringify(merged));
      base=structuredClone(merged);
      status("Synced · "+new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"}));
    }catch{status("Sync pending · Retrying automatically.");}
    finally{
      running=false;
      if(queued){queued=false;setTimeout(sync,500);}
    }
  }
  const begin = () => {
    if(location.origin!==primary){location.assign(primary+"/progress#connect");return;}
    const nonce=crypto.randomUUID().replaceAll("-","")+crypto.randomUUID().replaceAll("-","");
    sessionStorage.setItem("pf_pending",nonce);
    location.assign(site+"/api/connect?state="+nonce);
  };
  action.onclick = async () => {
    if (!token) return begin();
    if(!confirm("Disconnect this browser pair? Local progress will stay on both sites."))return;
    try {await request("DELETE");localStorage.removeItem("pf_device");location.reload();}
    catch{status("Could not disconnect. Reconnect to the internet and try again.");}
  };
  window.addEventListener("storage", e=>{if(e.key==="pf_device")location.reload();});
  if(!token) {
    if(location.hash==="#connect" && location.origin===primary) begin();
    return ()=>{};
  }
  action.textContent="Disconnect";
  status("Connecting…");
  window.addEventListener("online",sync);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden) sync();});
  setInterval(()=>{if(!document.hidden)sync();},30000);
  sync();
  return sync;
}
