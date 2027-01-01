const monday = ["30 sec plank", "15 push-ups", "24 lunges", "15 sit-ups", "25 jumping jacks"];
export const schedule = [
  monday,
  ["35 squats", "15 jumping jacks", "35 sec plank", "25 crunches", "20 push-ups"],
  ["25 sec plank", "10 push-ups", "25 lunges", "30 sit-ups", "17 jumping jacks"],
  monday,
  ["35 squats", "25 jumping jacks", "35 sec plank", "40 crunches", "15 push-ups"],
  [], [],
];
const names = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
export function militaryPlan(state, save) {
  const root = document.querySelector("#military");
  let day = 0;
  const done = d => (state.challenges.military28 || []).includes(d);
  function render() {
    const moves = schedule[day % 7];
    const count = (state.challenges.military28 || []).length;
    document.querySelector("#militaryScore").textContent = count + " of 28 days complete";
    root.innerHTML = `<span class="eyebrow">4 WEEKS · BODYWEIGHT</span>
      <h2>28-day military challenge</h2>
      <p>18–35 chart · Repeat the five weekday workouts each week. Saturday and Sunday are rest days.</p>
      <div class="lee-summary"><strong>Week ${Math.floor(day / 7) + 1} · ${names[day % 7]}</strong><span>${count}/28 days</span></div>
      <progress max="28" value="${count}" aria-label="Challenge days completed"></progress>
      <div class="lee-days">${Array.from({length:28},(_,i) => `<button type="button" data-military="${i}" aria-pressed="${day === i}" aria-label="Day ${i+1}, ${names[i%7]}${done(i) ? ', complete' : ''}">${i+1}<small>${done(i) ? "✓" : schedule[i%7].length ? names[i%7].slice(0,3) : "Rest"}</small></button>`).join("")}</div>
      <h3>Day ${day+1} · ${moves.length ? names[day%7] : "Rest"}</h3>
      ${moves.length ? moves.map(move => `<div class="lee-row">${move}</div>`).join("") : "<p>No exercises scheduled today.</p>"}
      <button type="button" id="finishMilitary" aria-pressed="${done(day)}">${done(day) ? "✓ Completed · Undo" : moves.length ? "Complete workout" : "Mark rest day"}</button>`;
  }
  root.onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id !== "finishMilitary") { day = Number(button.dataset.military); render(); return; }
    const complete = !done(day);
    const days = new Set(state.challenges.military28 || []);
    if (complete) days.add(day); else days.delete(day);
    state.challenges.military28 = [...days];
    if (schedule[day%7].length) {
      state.workouts = state.workouts.filter(row => row.militaryDay !== day);
      if (complete) state.workouts.unshift({name:"Military challenge · Day "+(day+1), militaryDay:day, date:Date.now(), min:0, vol:0});
    }
    render();
    save();
  };
  day = Array.from({length:28},(_,i)=>i).find(i=>!done(i)) ?? 27;
  return render;
}
