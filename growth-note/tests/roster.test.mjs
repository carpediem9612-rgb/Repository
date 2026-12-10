import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planStudents} from '../public/roster.js';
test('이름 순서대로 번호와 두 자리 접미사를 생성하며 빈 줄은 건너뛴다',()=>{
 assert.deepEqual(planStudents(' 김하늘\r\n\n이바다 ','seed',1),[{name:'김하늘',number:1,login_id:'seed01'},{name:'이바다',number:2,login_id:'seed02'}]);
 assert.equal(planStudents('김하늘','CLASS',20)[0].login_id,'class20');
 assert.equal(planStudents('동명이인\n동명이인','s',98)[1].number,99);
});
test('번호·아이디 충돌 및 서버에서 허용하지 않는 입력을 생성 전에 차단한다',()=>{
 assert.throws(()=>planStudents('가','s',1,[{number:1,login_id:'other01'}]),/이미/);
 assert.throws(()=>planStudents('가','s',2,[{number:1,login_id:'s02'}]),/이미/);
 for(const args of [['가\n나','s',100],['가','s',0],['가','s',1.5],['','s',1],['가','a'.repeat(19),1],['가','한글',1],['가'.repeat(31),'s',1]])assert.throws(()=>planStudents(...args));
 assert.equal(planStudents('가','a'.repeat(18),99)[0].login_id.length,20);
});

test('시작 번호 1과 100을 사용하고 100번은 세 자리 접미사를 붙인다',()=>{assert.equal(planStudents('가','seed',1)[0].login_id,'seed01');assert.equal(planStudents('가','seed',100)[0].login_id,'seed100');assert.throws(()=>planStudents('가','a'.repeat(18),100),/17자/);});
