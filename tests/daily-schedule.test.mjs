import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseDay,dateKey,activitiesFor,createScheduleStore,applyActivity} from '../daily-schedule.mjs';
import {philippineDay} from '../movement-rhythm.mjs';
const record={id:'exercise-1',date:'2027-01-06',activity:'Tennis practice',time:'18:00',status:'planned'};
test('dates use exact calendar labels, leap day and PH midnight',()=>{
  assert.equal(dateKey(philippineDay(new Date('2027-01-05T16:01:00Z'))),'2027-01-06');
  assert.equal(parseDay('2027-02-29'),null);
  assert.equal(dateKey(parseDay('2028-02-29')),'2028-02-29');
  assert.equal(parseDay('2027-01-32'),null);
});
test('create edit date scope sort status and removal',()=>{
  const rows=applyActivity([],record);
  const two=applyActivity(rows,{...record,id:'exercise-2',time:'07:00'});
  assert.deepEqual(activitiesFor(two,parseDay(record.date)).map(r=>r.id),['exercise-2','exercise-1']);
  assert.equal(activitiesFor(two,parseDay('2027-01-07')).length,0);
  const updated=applyActivity(two,{...record,activity:'Rest',time:'',status:'rest'});
  assert.equal(updated.length,2);
  assert.equal(updated[0].status,'rest');
  assert.equal(applyActivity(updated,{...record,activity:' '}),null);
  assert.equal(applyActivity(updated,{...record,time:'24:00'}),null);
});
test('browser persistence and corrupt existing record preservation',()=>{
  let raw=null;
  const storage={getItem:()=>raw,setItem:(_k,v)=>{raw=v;}};
  const store=createScheduleStore(()=>storage);
  assert.equal(store.write([record]),true);
  assert.deepEqual(createScheduleStore(()=>storage).read(),[record]);
  raw='{invalid';
  const corrupted=createScheduleStore(()=>storage);
  assert.equal(corrupted.blocked,true);
  assert.equal(corrupted.write([record]),false);
  assert.equal(raw,'{invalid');
});
