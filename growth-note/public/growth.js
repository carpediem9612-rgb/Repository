import {totalScore} from './domain.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const schoolMonths=Array.from({length:10},(_,i)=>i+3);
export function attendance(surveys,responses,studentId,year,asOf){
 const submitted=new Set(responses.filter(r=>r.student_id===studentId&&r.status==='submitted').map(r=>r.survey_id));
 const completed=new Set(surveys.filter(s=>submitted.has(s.id)&&s.month.startsWith(year+'-')&&s.month<=asOf).map(s=>Number(s.month.slice(5))));
 const months=schoolMonths.map(month=>({month,complete:completed.has(month),future:`${year}-${String(month).padStart(2,'0')}`>asOf}));
 const count=months.filter(m=>m.complete).length;
 return {months,count,bloom:count===10&&asOf>=`${year}-12`,missing:months.filter(m=>!m.complete&&!m.future).map(m=>m.month)};
}
export function monthlyScores(surveys,responses,studentId,year,category='all'){
 return schoolMonths.map(month=>{const key=`${year}-${String(month).padStart(2,'0')}`,s=surveys.find(s=>s.month===key),r=s&&responses.find(r=>r.survey_id===s.id&&r.student_id===studentId&&r.status==='submitted');return {month,...(r?totalScore(s.questions.filter(q=>category==='all'||q.category===category),r.answers):{total:null,maximum:0,count:0})};});
}
export function lineChart(points,label){
 const width=920,height=330,left=54,right=34,top=35,bottom=48,max=Math.max(5,...points.map(p=>p.maximum)),x=i=>left+i*(width-left-right)/9,y=n=>height-bottom-n/max*(height-top-bottom);
 const grid=Array.from({length:6},(_,i)=>{const n=max*i/5;return `<line x1="${left}" x2="${width-right}" y1="${y(n)}" y2="${y(n)}" stroke="#dce8e2"/><text x="${left-12}" y="${y(n)+5}" text-anchor="end">${Number(n.toFixed(1))}</text>`;}).join('');
 let segments=[],segment=[];points.forEach((p,i)=>{if(p.total===null){if(segment.length)segments.push(segment);segment=[];}else segment.push(`${x(i)},${y(p.total)}`);});if(segment.length)segments.push(segment);
 return `<div class="chart-scroll"><svg class="score-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)} 월별 총점 꺾은선 그래프. 점수 표에서 자세한 수치를 확인할 수 있습니다.">${grid}${segments.map(s=>`<polyline points="${s.join(' ')}" fill="none" stroke="#3687c2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}${points.map((p,i)=>`<text x="${x(i)}" y="${height-17}" text-anchor="middle">${p.month}월</text>${p.total!==null?`<circle cx="${x(i)}" cy="${y(p.total)}" r="7" fill="#3aa776" stroke="white" stroke-width="3"><title>${p.month}월 ${p.total} / ${p.maximum}점</title></circle><text class="point-label" x="${x(i)}" y="${y(p.total)-15}" text-anchor="middle">${p.total}점</text>`:''}`).join('')}</svg></div><details class="chart-table"><summary>월별 점수 표 보기</summary><div class="scroll"><table><thead><tr><th>평가 월</th><th>총점</th><th>만점</th></tr></thead><tbody>${points.map(p=>`<tr><td>${p.month}월</td><td>${p.total===null?'기록 없음':p.total+'점'}</td><td>${p.maximum?p.maximum+'점':'—'}</td></tr>`).join('')}</tbody></table></div></details>`;
}
export function gardenSvg(count,bloom){
 const stemTop=245-Math.min(count,9)*19;
 const leaves=Array.from({length:Math.max(0,Math.min(count-1,8))},(_,i)=>{const yy=225-i*18,side=i%2===0?-1:1;return `<path d="M160 ${yy} Q${160+side*52} ${yy-43} ${160+side*58} ${yy-13} Q${160+side*25} ${yy+14} 160 ${yy}" fill="${side<0?'#65b67a':'#8bc875'}"/>`;}).join('');
 const petals=bloom?Array.from({length:8},(_,i)=>`<ellipse cx="160" cy="${stemTop-25}" rx="14" ry="25" fill="${i%2?'#f5a5bb':'#f8bfd0'}" transform="rotate(${i*45} 160 ${stemTop})"/>`).join('')+`<circle cx="160" cy="${stemTop}" r="17" fill="#ffda73"/><circle cx="155" cy="${stemTop-2}" r="2" fill="#86613e"/><circle cx="165" cy="${stemTop-2}" r="2" fill="#86613e"/><path d="M155 ${stemTop+5} Q160 ${stemTop+10} 165 ${stemTop+5}" fill="none" stroke="#86613e" stroke-width="2"/>`:count>=9?`<ellipse cx="160" cy="${stemTop}" rx="14" ry="22" fill="#a5c86c"/>`:'';
 return `<svg class="garden-plant" viewBox="0 0 320 340" role="img" aria-label="${bloom?'열 달을 모두 채워 꽃이 피었어요':count===0?'아직 흙 속에서 기다리는 씨앗':count+'개월 참여로 자란 식물'}"><ellipse cx="160" cy="308" rx="108" ry="12" fill="#c8e1cf"/>${count?`<path d="M160 256 Q153 180 160 ${stemTop}" fill="none" stroke="#479e69" stroke-width="7" stroke-linecap="round"/>${leaves}${petals}`:''}<path d="M102 250 H218 L206 302 Q160 327 114 302 Z" fill="#9bcde5"/><rect x="95" y="243" width="130" height="19" rx="8" fill="#77b5d5"/><ellipse cx="160" cy="249" rx="54" ry="5" fill="#866f57"/>${!count?'<ellipse cx="160" cy="247" rx="11" ry="6" fill="#cba273"/>':''}<path d="M126 279 Q160 293 194 279" fill="none" stroke="#ffffff70" stroke-width="4" stroke-linecap="round"/></svg>`;
}
export function gardenPanel(state,year){
 const title=state.bloom?'열 달의 약속이 꽃으로 피었어요!':state.count===0?'첫 평가로 성장 씨앗을 심어봐요':state.count>=9?'꽃봉오리가 생겼어요':state.count>=4?'초록 잎이 쑥쑥 자라고 있어요':'작은 새싹이 자라고 있어요';
 return `<section class="card growth-garden"><div class="garden-summary"><div><div class="eyebrow">${year}년 · 나만의 성장 화분</div><h2>${title}</h2><p>점수와 관계없이 한 달 평가를 끝내면 한 걸음 자라요.</p><p class="garden-count"><strong>${state.count}</strong> / 10개월 참여</p><p class="small muted">3월부터 12월까지 빠짐없이 제출하면 12월에 꽃이 피어요.</p>${state.missing.length?`<p class="small">아직 제출 기록이 없는 달: ${state.missing.join('월, ')}월</p>`:''}</div>${gardenSvg(state.count,state.bloom)}</div><ol class="attendance-months">${state.months.map(m=>`<li class="${m.complete?'complete':m.future?'upcoming':'missed'}"><span>${m.month}월</span><b aria-hidden="true">${m.complete?'✓':m.future?'·':'○'}</b><small>${m.complete?'제출 완료':m.future?'기다리는 달':'기록 없음'}</small></li>`).join('')}</ol></section>`;
}
