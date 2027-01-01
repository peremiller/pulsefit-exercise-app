const DAY = 86400000;
const KEY = 'pf_daily_schedule_v1';
const statuses = Object.freeze({planned:'Planned',completed:'Completed',rest:'Rest / skipped'});
export const dateKey = day => new Date(day).toISOString().slice(0,10);
export function parseDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > '2199-12-31') return null;
  const day = Date.parse(value+'T00:00:00Z');
  return Number.isFinite(day) && dateKey(day)===value ? day : null;
}
const validTime = value => typeof value==='string' && (value==='' || /^([01]\d|2[0-3]):[0-5]\d$/.test(value));
export function validRecord(row) {
  return row && typeof row==='object' && typeof row.id==='string' && /^[a-zA-Z0-9-]{1,80}$/.test(row.id) &&
    parseDay(row.date)!==null && typeof row.activity==='string' && row.activity.trim().length>0 && row.activity.length<=160 &&
    validTime(row.time) && Object.hasOwn(statuses,row.status);
}
export function activitiesFor(records,day) {
  return records.filter(r=>r.date===dateKey(day)).sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
}
export function createScheduleStore(getStorage) {
  let records=[],blocked=false;
  try {
    const raw=getStorage().getItem(KEY);
    if(raw!==null){
      const value=JSON.parse(raw);
      if(!Array.isArray(value)||!value.every(validRecord)||new Set(value.map(r=>r.id)).size!==value.length) throw Error('Invalid schedule');
      records=value;
    }
  } catch { blocked=true; }
  return {
    read:()=>records.slice(),
    get blocked(){return blocked;},
    write(next){
      if(blocked || !Array.isArray(next) || !next.every(validRecord) || new Set(next.map(r=>r.id)).size!==next.length) return false;
      try {getStorage().setItem(KEY,JSON.stringify(next));records=next;return true;} catch {return false;}
    },
  };
}
export function applyActivity(records, record) {
  if(!validRecord(record)) return null;
  const i=records.findIndex(r=>r.id===record.id);
  return i<0?[...records,record]:records.map((r,j)=>j===i?record:r);
}
const fullDate = day=>new Intl.DateTimeFormat('en-PH',{timeZone:'UTC',weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(new Date(day));
const timeLabel = value=>value?new Intl.DateTimeFormat('en-PH',{timeZone:'UTC',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date('2000-01-01T'+value+':00Z')):'Flexible time';
const el=(tag,content,cls)=>{const node=document.createElement(tag);if(content!==undefined)node.textContent=content;if(cls)node.className=cls;return node;};
const button=(text,handler)=>{const b=el('button',text,'soft-button');b.type='button';b.onclick=handler;return b;};
export function mountDailySchedule({root,todayRoot,currentDay,suggest}) {
  const store=createScheduleStore(()=>localStorage);
  let selected=currentDay, editing=null, undo=null;
  root.innerHTML=`<h3 id="dailyScheduleTitle">Daily activity schedule</h3>
    <p class="muted">Choose an exact date. The daily recommendation follows your weekly rhythm; any extra activities are optional.</p>
    <div class="daily-date-controls">
      <label for="dailyScheduleDate">Date (Philippine time)<input type="date" id="dailyScheduleDate" min="1900-01-01" max="2199-12-31" required></label>
      <div class="daily-actions"><button class="soft-button" type="button" data-daily-prev>Previous day</button><button class="soft-button" type="button" data-daily-today>Today</button><button class="soft-button" type="button" data-daily-next>Next day</button></div>
    </div>
    <h4 data-daily-heading aria-live="polite"></h4>
    <div class="daily-recommendation">
      <strong>Suggested activity</strong><p data-daily-suggestion></p><p class="muted" data-daily-alternative></p>
      <button class="soft-button" type="button" data-daily-use>Use this suggestion</button>
    </div>
    <div data-daily-entries class="daily-entries"></div>
    <form data-daily-form class="daily-form">
      <h4 data-daily-form-title>Add an activity</h4>
      <label for="dailyActivityName">Activity<input id="dailyActivityName" maxlength="160" required placeholder="e.g. Gentle yoga"></label>
      <label for="dailyActivityTime">Time (optional, PH)<input id="dailyActivityTime" type="time"></label>
      <div class="daily-actions"><button class="primary-button" type="submit" data-daily-save>Save activity</button><button class="soft-button" type="button" data-daily-cancel hidden>Cancel edit</button></div>
    </form>
    <p class="muted">Your dated entries are saved on this browser only, not shared with the other site or Google Calendar. No reminders, quotas or missed-day penalties.</p>
    <p data-daily-status role="status" aria-live="polite"></p>
    <button type="button" class="soft-button" data-daily-undo hidden>Undo removal</button>`;
  const $=s=>root.querySelector(s);
  const dateInput=$('#dailyScheduleDate'),form=$('[data-daily-form]'),name=$('#dailyActivityName'),time=$('#dailyActivityTime');
  const status=msg=>{$('[data-daily-status]').textContent=msg;};
  function resetForm(){editing=null;form.reset();$('[data-daily-form-title]').textContent='Add an activity';$('[data-daily-cancel]').hidden=true;$('[data-daily-save]').textContent='Save activity';}
  function persist(next,msg){
    if(!store.write(next)){status('Could not save. Existing records have been left unchanged.');return false;}
    status(msg);render();return true;
  }
  function renderToday(){
    if(!todayRoot)return;
    todayRoot.replaceChildren();
    const records=activitiesFor(store.read(),currentDay);
    if(!records.length){todayRoot.append(el('p','No additional activities saved for today.','muted'));return;}
    const list=el('ul',undefined,'daily-today-list');
    for(const record of records)list.append(el('li',timeLabel(record.time)+' · '+record.activity+' · '+statuses[record.status]));
    todayRoot.append(el('strong','Your scheduled activities'),list);
  }
  function render(){
    dateInput.value=dateKey(selected);
    $('[data-daily-heading]').textContent=fullDate(selected);
    $('[data-daily-prev]').disabled=parseDay(dateKey(selected-DAY))===null;
    $('[data-daily-next]').disabled=parseDay(dateKey(selected+DAY))===null;
    const option=suggest(selected);
    $('[data-daily-suggestion]').textContent=option.activity;
    $('[data-daily-alternative]').textContent='Alternative: '+option.alternative+'. Rest is always an option.';
    const entries=$('[data-daily-entries]');entries.replaceChildren();
    const records=activitiesFor(store.read(),selected);
    entries.append(el('h4','Your scheduled activities'));
    if(!records.length)entries.append(el('p','No extra activities scheduled. You can follow the suggestion or rest.','muted'));
    for(const record of records){
      const row=el('article',undefined,'daily-entry');
      row.append(el('strong',record.activity),el('p',timeLabel(record.time)+' · '+statuses[record.status],'muted'));
      const actions=el('div',undefined,'daily-actions');
      const edit=button('Edit',()=>{editing=record.id;name.value=record.activity;time.value=record.time;$('[data-daily-form-title]').textContent='Edit activity';$('[data-daily-save]').textContent='Save changes';$('[data-daily-cancel]').hidden=false;name.focus();});
      const mark=button(record.status==='completed'?'Mark planned':'Mark completed',()=>persist(applyActivity(store.read(),{...record,status:record.status==='completed'?'planned':'completed'}),'Activity updated.'));
      const rest=button(record.status==='rest'?'Mark planned':'Rest / skip',()=>persist(applyActivity(store.read(),{...record,status:record.status==='rest'?'planned':'rest'}),'Activity updated. No need to make it up.'));
      const remove=button('Remove',()=>{if(persist(store.read().filter(r=>r.id!==record.id),'Activity removed. You can undo it.')){undo=record;$('[data-daily-undo]').hidden=false;if(editing===record.id)resetForm();}});
      for(const b of [edit,mark,rest,remove]){b.setAttribute('aria-label',b.textContent+' '+record.activity);b.disabled=store.blocked;actions.append(b);}
      row.append(actions);entries.append(row);
    }
    for(const input of form.querySelectorAll('input, button')) input.disabled=store.blocked;
    $('[data-daily-use]').disabled=store.blocked;
    renderToday();
  }
  function select(day,{focus=false}={}){
    if(!Number.isFinite(day)||parseDay(dateKey(day))===null)return false;
    selected=day;resetForm();status('');render();
    if(store.blocked)status('Schedule storage is unavailable or needs recovery. Original records have not been overwritten.');
    if(focus)dateInput.focus();return true;
  }
  dateInput.addEventListener('change',()=>{const day=parseDay(dateInput.value);if(day===null){dateInput.value=dateKey(selected);status('Select a valid date between 1900 and 2199.');return;}select(day);});
  $('[data-daily-prev]').onclick=()=>select(selected-DAY);
  $('[data-daily-next]').onclick=()=>select(selected+DAY);
  $('[data-daily-today]').onclick=()=>select(currentDay);
  $('[data-daily-cancel]').onclick=resetForm;
  $('[data-daily-use]').onclick=()=>{resetForm();name.value=suggest(selected).activity;name.focus();};
  $('[data-daily-undo]').onclick=()=>{if(undo&&persist(applyActivity(store.read(),undo),'Activity restored.')){undo=null;$('[data-daily-undo]').hidden=true;}};
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const existing=store.read().find(r=>r.id===editing);
    const row={id:existing?.id||globalThis.crypto.randomUUID(),date:dateKey(selected),activity:name.value.trim(),time:time.value,status:existing?.status||'planned'};
    const next=applyActivity(store.read(),row);
    if(!next){status('Enter a valid activity name and optional time.');return;}
    if(persist(next,editing?'Activity changes saved.':'Activity saved for '+fullDate(selected)+'.'))resetForm();
  });
  select(currentDay);
  return {select, setToday(next){const following=selected===currentDay;currentDay=next;if(following)select(next);else render();},renderToday};
}
