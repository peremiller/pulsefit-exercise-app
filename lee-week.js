export const sessions = {
  mon: { title: "Legs & press", moves: [
    ["lee-squat", 10], ["push-up", 8], ["lee-press-1", 6],
    ["lee-incline", 6], ["calf-raise", 15], ["lee-wrist-1", 10],
  ] },
  wed: { title: "Core & arms", moves: [
    ["bodyweight-squat", 10], ["lee-concentration", 6], ["lee-stretch", 8],
    ["sit-up", 10], ["lee-reverse", 6], ["lee-circle", 8],
  ] },
  fri: { title: "Push & grip", moves: [
    ["lee-push-up", 6], ["lee-two-hand", 8], ["lee-press-2", 6],
    ["calf-raise", 15], ["lee-wrist-2", 10], ["sit-up", 10],
  ] },
};
const days = ["mon","tue","wed","thu","fri","sat","sun"];
const title = day => day[0].toUpperCase() + day.slice(1);
const sets = [1, 2];
const total = day => sessions[day].moves.length * sets.length;
const goal = Object.keys(sessions).reduce((sum, day) => sum + total(day), 0);

export function monday(now = new Date()) {
  const date = new Date(now);
  date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  return [date.getFullYear(), ...[date.getMonth()+1, date.getDate()].map(n => String(n).padStart(2,"0"))].join("-");
}

export function weeklyPlan({ exercises, log, open, save }) {
  const panel = document.querySelector("#leeWeek");
  const progress = document.querySelector("#leeProgress");
  let selected, displayedWeek;
  const checked = (key, id, n) => log[key]?.includes(id + ":" + n) || false;
  const count = (week, day) => sessions[day].moves.reduce((sum, [id]) =>
    sum + sets.filter(n => checked(week + "/" + day, id, n)).length, 0);
  function summary(week) {
    const totals = Object.keys(sessions).map(day => count(week, day));
    const finished = Object.keys(sessions).filter(day => count(week,day) === total(day)).length;
    const done = totals.reduce((sum,n) => sum + n, 0);
    const date = new Date(week + "T12:00:00").toLocaleDateString(undefined, { month:"short", day:"numeric", year:"numeric" });
    return `<div class="lee-summary"><strong>Week of ${date}</strong><span>${finished}/3 sessions · ${done}/${goal} sets</span></div>
      <progress aria-label="Sets completed for week of ${date}" max="${goal}" value="${done}"></progress>`;
  }
  function render() {
    const week = monday();
    displayedWeek = week;
    const key = week + "/" + selected;
    const session = sessions[selected];
    const history = [...new Set(Object.keys(log).map(k => k.split("/")[0]))]
      .filter(w => /^\d{4}-\d\d-\d\d$/.test(w) && w < week).sort().reverse().slice(0,4);
    progress.innerHTML = `<h2>Bruce Lee weekly progress</h2>${[week,...history].map(summary).join("")}
      <a href="/plan?lee=${selected}">Open weekly plan ↗</a>`;
    panel.innerHTML = `<span class="eyebrow">BODYWEIGHT + WEIGHTS</span><h2>Bruce Lee weekly plan</h2>
      <div aria-live="polite">${summary(week)}</div>
      <div class="lee-days">${days.map(day => `<button type="button" data-day="${day}" aria-pressed="${day === selected}">
      ${title(day)}<small>${sessions[day] ? count(week,day) + "/" + total(day) : "Rest"}</small></button>`).join("")}</div>
      ${session ? `<h3>${title(selected)} · ${session.title}</h3>
      <p>Choose your own load. This adaptation uses two sets per movement. Tap a name for the guide or check off each set below.</p>
      ${session.moves.map(([id,reps]) => {
        const exercise = exercises.find(e => e.id === id);
        return `<div class="lee-row"><button type="button" data-guide="${id}">${exercise.name} ↗<small>${exercise.equipment} · 2 × ${reps} reps</small></button>
          ${sets.map(n => `<label><input type="checkbox" aria-label="${exercise.name} set ${n}" data-move="${id}" value="${n}" ${checked(key,id,n) ? "checked" : ""}>Set ${n}</label>`).join("")}</div>`;
      }).join("")}
      ${count(week,selected) === total(selected) ? "<strong>Session complete ✓</strong>" : ""}`
      : `<h3>${title(selected)} · Rest day</h3><p>No scheduled sets. Your next workout is ${selected === "tue" ? "Wednesday" : selected === "thu" ? "Friday" : "Monday"}.</p>`}
      <p>Connect both sites in Progress to sync sets. Each Monday starts a new week.</p>`;
  }
  function update(key, id, n, done) {
    const entries = new Set(log[key] || []);
    const mark = id + ":" + n;
    if (done) entries.add(mark);
    else entries.delete(mark);
    log[key] = [...entries];
    if (!entries.size) delete log[key];
    const [week, day] = key.split("/");
    render();
    save(key, sessions[day].title, count(week,day) === total(day));
  }
  panel.addEventListener("change", event => {
    const input = event.target;
    if (!input.dataset.move) return;
    const selector = `[data-move="${input.dataset.move}"][value="${input.value}"]`;
    update(monday()+"/"+selected, input.dataset.move, input.value, input.checked);
    panel.querySelector(selector)?.focus({preventScroll:true});
  });
  panel.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const {day,guide} = button.dataset;
    if (day) {
      selected = day;
      history.replaceState(history.state, "", "/plan?lee=" + day);
      render();
      panel.querySelector("[data-day="+day+"]").focus({preventScroll:true});
    } else if (guide) {
      const key = monday() + "/" + selected;
      const n = sets.find(n => !checked(key,guide,n));
      const reps = sessions[selected].moves.find(([id]) => id === guide)[1];
      open({...exercises.find(e => e.id === guide), leeSession: sessions[selected].title,
        prescription: "2 sets × " + reps + " reps", weekly: {key,n}});
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && displayedWeek !== monday()) {
      selected = days[(new Date().getDay()+6)%7];
      render();
    }
  });
  return {
    refresh() {
      const day = new URLSearchParams(location.search).get("lee");
      selected = days.includes(day) ? day : (selected || days[(new Date().getDay()+6)%7]);
      render();
    },
    complete({weekly,id}) {
      if (weekly.n) update(weekly.key, id, weekly.n, true);
    }
  };
}
