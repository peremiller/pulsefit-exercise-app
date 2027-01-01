import {test} from 'node:test';
import assert from 'node:assert/strict';
import {philippineDay, weekStart, movementWeek, readiness} from '../movement-rhythm.mjs';
const start=Date.UTC(2027,0,3);
const DAY=86400000;
test('Philippine midnight and Sunday rollover',()=>{
  assert.equal(philippineDay(new Date('2027-01-02T15:59:59Z')),start-DAY);
  assert.equal(philippineDay(new Date('2027-01-02T16:00:00Z')),start);
  assert.equal(weekStart(start+6*DAY),start);
  assert.equal(weekStart(start+7*DAY),start+7*DAY);
});
test('January 3 plan matches requested days and offers alternatives',()=>{
  const rows=movementWeek(start);
  assert.equal(rows.length,7);
  assert.match(rows[0].activity,/yoga/);
  assert.match(rows[1].activity,/walking pad/);
  assert.match(rows[2].activity,/Recovery/);
  assert.match(rows[3].activity,/tennis/);
  assert.match(rows[6].activity,/rest/);
  assert.ok(rows.every((r,i)=>r.day===start+i*DAY && r.alternative));
});
test('weekly variation retains yoga, walking, tennis, rest and alternatives',()=>{
  for(let n=-4;n<8;n++){
    const week=movementWeek(start+n*7*DAY);
    assert.match(week[0].activity,/yoga/i);
    assert.match(week[1].activity,/walking pad/i);
    assert.match(week[3].activity,/tennis/i);
    assert.match(week[2].activity,/recovery|rest/i);
    assert.ok(week.every(r=>r.alternative));
    assert.notDeepEqual(week.map(r=>r.activity),movementWeek(start+(n+1)*7*DAY).map(r=>r.activity));
  }
});
test('discomfort and tiredness advice is recovery-first',()=>{
  assert.match(readiness.discomfort,/skip tennis and walking pad/);
  assert.match(readiness.tired,/rest/);
  assert.match(readiness.tired,/Nothing needs to be made up/);
});
