import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeProgress } from "../progress-sync.js";
import { schedule } from "../military.js";
const blank = () => ({workouts:[], cardio:[], challenges:{}, leeLog:{}});
test("weekly checkmarks combine and an undone set removes a completed session", () => {
  const a=blank(), b=blank(), key="2027-01-04/mon";
  a.leeLog[key]=Array.from({length:6},(_,i)=>i+":1");
  b.leeLog[key]=Array.from({length:6},(_,i)=>i+":2");
  const merged=mergeProgress(null,a,b);
  assert.equal(merged.workouts.length,1);
  const undone=structuredClone(merged);
  undone.leeLog[key].pop();
  assert.equal(mergeProgress(merged,undone,merged).workouts.length,0);
});
test("challenge history deduplicates and honors undo", () => {
  const a=blank();
  a.challenges.military28=[0];
  a.workouts=[{date:100,militaryDay:0}];
  assert.equal(mergeProgress(null,a,a).workouts.length,1);
  assert.deepEqual(mergeProgress(a,blank(),a),blank());
  assert.deepEqual(schedule.map(day=>day.length),[5,5,5,5,5,0,0]);
});
