import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attendance,monthlyScores,lineChart,gardenSvg} from '../public/growth.js';
const surveys=Array.from({length:10},(_,i)=>({id:'s'+i,month:`2026-${String(i+3).padStart(2,'0')}`,questions:[{id:'q',type:'scale',category:'생활태도'}]}));
const responses=surveys.map(s=>({survey_id:s.id,student_id:'a',status:'submitted',answers:{q:4}}));
test('3~12월을 모두 제출하면 꽃이 핀다',()=>{const state=attendance(surveys,responses,'a','2026','2026-12');assert.equal(state.count,10);assert.equal(state.bloom,true);assert.equal(state.missing.length,0);assert(gardenSvg(state.count,state.bloom).includes('열 달을 모두 채워 꽃이 피었어요'));});
test('한 달이 빠지면 12월에도 꽃이 피지 않는다',()=>{const state=attendance(surveys,responses.filter(r=>r.survey_id!=='s4'),'a','2026','2026-12');assert.equal(state.count,9);assert.equal(state.bloom,false);assert.deepEqual(state.missing,[7]);});
test('임시 저장·다른 학생·다른 연도·중복·미래 기록은 출석에 더하지 않는다',()=>{const extra=[...responses,{...responses[0]}, {...responses[0],student_id:'b'}];assert.equal(attendance(surveys,extra,'a','2026','2026-06').count,4);assert.equal(attendance(surveys,extra,'a','2026','2026-06').bloom,false);assert.equal(attendance(surveys,extra,'a','2027','2027-12').count,0);assert.equal(attendance(surveys,responses.map(r=>({...r,status:'draft'})),'a','2026','2026-12').count,0);});
test('총점 그래프는 누락 달을 0점으로 표시하거나 선으로 잇지 않는다',()=>{const points=monthlyScores(surveys,responses.filter(r=>r.survey_id!=='s1'),'a','2026');assert.equal(points[0].total,4);assert.equal(points[0].maximum,5);assert.equal(points[1].total,null);const svg=lineChart(points,'전체');assert.equal((svg.match(/<polyline/g)||[]).length,2);assert(svg.includes('기록 없음'));assert(svg.includes('4점'));});
