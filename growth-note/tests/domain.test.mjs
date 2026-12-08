import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultQuestions,stats,feedback,validate,comparable,csv} from '../public/domain.js';
test('초기 척도는 20개이고 주관식은 모두 선택이다',()=>{assert.equal(defaultQuestions.filter(q=>q.type==='scale').length,20);assert(defaultQuestions.filter(q=>q.type==='text').every(q=>!q.required));});
test('필수 누락과 범위 밖 점수를 거부한다',()=>{assert.equal(validate(defaultQuestions,{}).length,20);assert.equal(validate(defaultQuestions,Object.fromEntries(defaultQuestions.filter(q=>q.type==='scale').map(q=>[q.id,5]))).length,0);assert.equal(validate([{id:'a',type:'scale',required:true}],{a:6}).length,1);});
test('영역 평균은 주관식과 잘못된 점수를 사용하지 않는다',()=>{const s=stats(defaultQuestions,{'c0-0':5,'c0-1':3,'c0-2':8,kind:'민감한 이름'});assert.equal(s[0].average,4);assert.equal(s[1].average,null);});
test('민감한 주관식은 피드백에 포함되지 않는다',()=>{const f=feedback(defaultQuestions,{'c0-0':5,'c1-0':2,hard:'비공개이름'});assert(!JSON.stringify(f).includes('비공개이름'));assert(f.advice.includes('경청'));});
test('문항 변경을 같은 비교로 표시하지 않는다',()=>{const qs=structuredClone(defaultQuestions);assert(comparable(defaultQuestions,qs));qs[0].text='다른 질문';assert(!comparable(defaultQuestions,qs));qs[0].text=defaultQuestions[0].text;qs[0].comparable=false;assert(!comparable(defaultQuestions,qs));});
test('CSV 수식 실행과 인용부호를 이스케이프한다',()=>{const text=csv([['=1+1','a"b','줄\n바꿈']]);assert(text.includes("'=1+1"));assert(text.includes('a""b'));assert(text.startsWith('\ufeff'));});
