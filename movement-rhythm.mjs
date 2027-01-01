import { mountDailySchedule, parseDay, createScheduleStore, activitiesFor } from "./daily-schedule.mjs";
// Sunday-based calendar in Philippine time. UTC arithmetic is used only on date labels.
const DAY = 86400000;
const START = Date.UTC(2027, 0, 3);
export function philippineDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const part = name => Number(parts.find(p => p.type === name).value);
  return Date.UTC(part('year'), part('month') - 1, part('day'));
}
export function weekStart(day) {
  return day - new Date(day).getUTCDay() * DAY;
}
const options = [
  [
    ['Gentle yoga and relaxation','Seated stretching or rest'],
    ['Comfortable walking pad session with a favorite podcast','Gentle seated mobility'],
    ['Recovery day, hobbies and relaxation','Complete rest'],
    ['Recreational tennis practice, if comfortable','Seated upper-body mobility or rest'],
    ['Relaxing movement with music or gentle yoga','A quiet evening'],
    ['Leisurely outdoor stroll or walking pad, if comfortable','Enjoy time outdoors while seated'],
    ['Free-choice activity, family time or complete rest','Rest'],
  ],
  [
    ['Sunday yoga at a comfortable pace','Breathing practice or rest'],
    ['Walking pad with an audiobook','Seated shoulder mobility'],
    ['Unhurried recovery day','Rest and enjoy a hobby'],
    ['Gentle tennis rally or ball-machine practice, if comfortable','Watch a tennis lesson or rest'],
    ['Gentle mobility with music','Quiet relaxation'],
    ['Walking pad or a short stroll with a friend, if comfortable','Sit outdoors together'],
    ['Family time, free choice or rest','Complete rest'],
  ],
  [
    ['Sunday yoga focused on relaxation','Supported seated movement or rest'],
    ['Easy walking pad session with a playlist','Seated stretches'],
    ['Rest and enjoyable hobbies','Complete rest'],
    ['Optional tennis skills practice, if comfortable','Seated arm mobility or rest'],
    ['Relaxing gentle yoga or mobility','Breathing practice'],
    ['Leisurely walk in a pleasant setting, if comfortable','Enjoy the scenery seated'],
    ['Take the day as it comes','Family time or rest'],
  ],
  [
    ['Sunday yoga or a restorative class','Gentle seated relaxation'],
    ['Walking pad while listening to a favorite show','Seated mobility or rest'],
    ['Flexible rest day','Quiet leisure'],
    ['Recreational tennis with generous breaks, if comfortable','Watch tennis or rest'],
    ['Gentle movement to music','A quiet evening'],
    ['Comfortable walk or walking pad, if comfortable','Relax outdoors without walking'],
    ['Free choice, connection or complete rest','Rest'],
  ],
];
export const readiness = Object.freeze({
  energetic: 'Choose an enjoyable activity, take breaks and finish while you still feel comfortable.',
  okay: 'Enjoy gentle movement at your own pace; you can shorten or skip any activity.',
  tired: 'Choose the seated alternative, relaxation or complete rest. Nothing needs to be made up.',
  discomfort: 'Rest the affected area and avoid activities that increase pain. If heel discomfort persists, skip tennis and walking pad sessions and seek medical advice.',
});
export function movementWeek(start) {
  const index = ((Math.round((start - START) / (7 * DAY)) % options.length) + options.length) % options.length;
  return options[index].map(([activity, alternative],i)=>({day:start+i*DAY, activity, alternative}));
}
const dateLabel = (date, opts) => new Intl.DateTimeFormat('en-PH',{timeZone:'UTC', ...opts}).format(new Date(date));
const label = day => dateLabel(day,{weekday:'long',month:'short',day:'numeric'});
const range = start => dateLabel(start,{month:'short',day:'numeric',year:'numeric'}) + ' – ' + dateLabel(start+6*DAY,{month:'short',day:'numeric',year:'numeric'});
export function mountMovementRhythm() {
  const plan = document.getElementById('movementRhythm');
  const today = document.getElementById('movementToday');
  if (!plan || !today) return;
  let currentDay = philippineDay();
  let selectedWeek = weekStart(currentDay);
  let feeling = '';
  today.innerHTML = '<span class="section-label">OPTIONAL MOVEMENT</span><h2>Move for enjoyment</h2><p data-rhythm-today></p><p class="muted" data-rhythm-alt></p><div data-daily-today-entries></div><a class="soft-button" href="/plan#movementRhythm">Open weekly movement rhythm</a>';
  plan.innerHTML = `<span class="section-label">FLEXIBLE MOVEMENT · PHILIPPINE TIME</span>
    <h2 id="movementTitle">Weekly movement rhythm</h2>
    <p>Move for enjoyment, make room for recovery. Every activity is optional; no quotas or catch-up days.</p>
    <section class="daily-schedule" id="dailySchedule" aria-labelledby="dailyScheduleTitle"></section>
    <fieldset class="rhythm-readiness"><legend>How are you feeling today?</legend>
      <label><input type="radio" name="rhythm-feeling" value="energetic"> Energetic and comfortable</label>
      <label><input type="radio" name="rhythm-feeling" value="okay"> Feeling okay</label>
      <label><input type="radio" name="rhythm-feeling" value="tired"> Tired or busy</label>
      <label><input type="radio" name="rhythm-feeling" value="discomfort"> Pain or discomfort</label>
      <p data-rhythm-advice aria-live="polite">Choose how you feel to see an optional suggestion. This check-in is not saved or shared.</p>
    </fieldset>
    <div class="rhythm-toolbar"><button type="button" class="soft-button" data-rhythm-prev>Previous week</button><button type="button" class="soft-button" data-rhythm-current>This week</button><button type="button" class="soft-button" data-rhythm-next>Next week</button></div>
    <h3 data-rhythm-range aria-live="polite"></h3>
    <div data-rhythm-days class="rhythm-days"></div>
    <aside class="rhythm-recovery"><h3>Recovery reminders</h3><ul>
      <li>Drink water regularly and eat enough to support activity.</li>
      <li>Wear comfortable, supportive footwear.</li>
      <li>Skip tennis and walking-pad sessions while heel discomfort persists; avoid movements that worsen pain.</li>
      <li>Prioritize sleep and leave room for rest.</li>
      <li>Never feel obligated to make up missed activities.</li>
    </ul><p>Rest is a valuable part of the routine. Seek medical attention for persistent or worsening pain.</p></aside>
    <p class="muted">A fresh combination appears each Sunday (Philippine time). The weekly planning reminder remains separate from this app.</p>`;
  const daily = mountDailySchedule({root: plan.querySelector("#dailySchedule"),todayRoot: today.querySelector("[data-daily-today-entries]"),currentDay,suggest: day=>movementWeek(weekStart(day))[new Date(day).getUTCDay()]});
  const requested = parseDay(new URLSearchParams(location.search).get("date"));
  if (requested !== null && location.pathname === "/plan" && location.hash === "#movementRhythm") {
    selectedWeek = weekStart(requested);
    daily.select(requested);
  }
  if (location.origin === 'https://pulsefit.ajmillertperez562.chatgpt.site' &&
      location.hash === '#dayline-schedule' && window.parent !== window && window.top === window.parent) {
    const dayline = 'https://dayline-planner.ajmillertperez562.chatgpt.site';
    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.origin !== dayline) return;
      const reply = daylineSchedule(event.data, () => localStorage);
      if (reply) window.parent.postMessage(reply, dayline);
    });
    window.parent.postMessage({type:'pulsefit.ready.v1'},dayline);
  }
  function render() {
    plan.querySelector('[data-rhythm-range]').textContent = range(selectedWeek);
    const container = plan.querySelector('[data-rhythm-days]');
    container.replaceChildren();
    for (const item of movementWeek(selectedWeek)) {
      const article = document.createElement('article');
      article.className = 'rhythm-day';
      if (item.day === currentDay) article.setAttribute('aria-current','date');
      const heading = document.createElement('h4'); heading.textContent = label(item.day) + (item.day===currentDay?' · Today':'');
      const main = document.createElement('p'); main.textContent = item.activity;
      const alt = document.createElement('p'); alt.className='muted'; alt.textContent = 'Alternative: ' + item.alternative;
      const schedule = document.createElement("button");schedule.type="button";schedule.className="soft-button";schedule.textContent="Plan this day";schedule.setAttribute("aria-label","Plan "+label(item.day));schedule.onclick=()=>daily.select(item.day,{focus:true});
      article.append(heading,main,alt,schedule); container.append(article);
    }
    const item = movementWeek(weekStart(currentDay))[new Date(currentDay).getUTCDay()];
    today.querySelector('[data-rhythm-today]').textContent = item.activity + '.';
    today.querySelector('[data-rhythm-alt]').textContent = 'Alternative: ' + item.alternative + '. Rest is always an option.';
  }
  plan.querySelector('[data-rhythm-prev]').onclick = () => {selectedWeek-=7*DAY;render();};
  plan.querySelector('[data-rhythm-next]').onclick = () => {selectedWeek+=7*DAY;render();};
  plan.querySelector('[data-rhythm-current]').onclick = () => {selectedWeek=weekStart(currentDay);render();};
  plan.addEventListener('change', event => {
    if(event.target.name !== 'rhythm-feeling' || !Object.hasOwn(readiness,event.target.value)) return;
    feeling=event.target.value;
    plan.querySelector('[data-rhythm-advice]').textContent=readiness[feeling];
  });
  function refreshDate(){
    const next = philippineDay();
    if(next===currentDay) return;
    const follow = selectedWeek===weekStart(currentDay);
    currentDay=next;
    daily.setToday(next);
    if(follow) selectedWeek=weekStart(next);
    feeling='';
    plan.querySelectorAll('input[name="rhythm-feeling"]').forEach(input=>input.checked=false);
    plan.querySelector('[data-rhythm-advice]').textContent='Choose how you feel to see an optional suggestion. This check-in is not saved or shared.';
    render();
  }
  document.addEventListener('visibilitychange',refreshDate);
  setInterval(refreshDate,60000);
  render();
}

// A read-only view for the private planner. Do not send profile, progress,
// record identifiers, completion status, or readiness responses.
export function daylineSchedule(request, getStorage) {
  if(request?.type !== 'dayline.schedule.v1' || !Array.isArray(request.dates) ||
     request.dates.length > 10 || request.dates.some(date => parseDay(date) === null)) return null;
  const store = createScheduleStore(getStorage);
  const items = [...new Set(request.dates)].map(date => {
    const day = parseDay(date);
    const {activity, alternative} = movementWeek(weekStart(day))[new Date(day).getUTCDay()];
    const extras = activitiesFor(store.read(),day)
      .filter(row => row.status !== 'rest')
      .map(({activity,time})=>({activity,time}));
    return {date, activity, alternative, extras};
  });
  return {type:'pulsefit.schedule.v1', items, available:!store.blocked};
}
