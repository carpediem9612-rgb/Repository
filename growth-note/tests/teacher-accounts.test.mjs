import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
import {accountEmail} from '../public/domain.js';
const origin='https://school.example';
const source=stripTypeScriptTypes((await readFile(new URL('../supabase/functions/manage-teachers/index.ts',import.meta.url),'utf8')).replace(/^import .*;\r?\n/,''));
function setup({operator=true,user=true,insertFails=false}={}){
 let handler;const mutations=[];
 const admin={auth:{getUser:async()=>({data:{user:user?{id:'caller'}:null},error:user?null:Error()}),admin:{createUser:async v=>{mutations.push(['create',v]);return {data:{user:{id:'new-teacher'}},error:null};},updateUserById:async(id,v)=>{mutations.push(['reset',id,v]);return {error:null};},deleteUser:async id=>{mutations.push(['rollback',id]);return {error:null};}}},from(table){const filters={};const q={select(){return q;},eq(k,v){filters[k]=v;return q;},single:async()=>({data:table==='administrators'?(operator?{user_id:'caller'}:null):filters.user_id==='registered-teacher'?{user_id:'registered-teacher'}:null,error:null}),order:async()=>({data:[{user_id:'registered-teacher',login_id:'teacher01'}],error:null}),insert:async v=>{mutations.push(['insert',v]);return {error:insertFails?Error():null};}};return q;}};
 vm.runInNewContext(source,{Request,Response,createClient:()=>admin,Deno:{env:{get:k=>k==='APP_ORIGIN'?origin:'server-only'},serve:fn=>{handler=fn;}}});
 return {mutations,call:(body,token=true)=>handler(new Request(origin+'/api',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(token?{Authorization:'Bearer caller-token'}:{})},body:JSON.stringify(body)}))};
}
const valid={action:'create',login_id:'teacher01',password:'example-password-123'};
test('교사 로그인은 실제 이메일 대신 가상 식별자를 사용한다',()=>{assert.equal(accountEmail('teacher','Teacher01'),'teacher01@teachers.invalid');assert.equal(accountEmail('admin','admin'),'admin@teachers.invalid');assert.equal(accountEmail('student','student01','abc123'),'abc123.student01@students.invalid');assert.throws(()=>accountEmail('teacher','person@example.com'));});
test('일반 교사·학생·비로그인 사용자는 교사 계정을 발급하지 못한다',async()=>{for(const opts of [{operator:false},{user:false}]){const x=setup(opts);assert.equal((await x.call(valid)).status,opts.user===false?401:403);assert.equal(x.mutations.length,0);}const x=setup();assert.equal((await x.call(valid,false)).status,401);assert.equal(x.mutations.length,0);});
test('관리자 발급은 실제 이름·이메일·전화번호·비밀번호를 교사 테이블에 저장하지 않는다',async()=>{const x=setup();assert.equal((await x.call(valid)).status,201);assert.equal(x.mutations[0][1].email,'teacher01@teachers.invalid');assert.equal(x.mutations[0][1].email_confirm,true);assert.deepEqual(Object.keys(x.mutations[1][1]).sort(),['login_id','user_id']);});
test('관리자만 등록된 교사의 비밀번호를 재설정할 수 있다',async()=>{const denied=setup({operator:false});assert.equal((await denied.call({action:'reset',teacher_id:'registered-teacher',password:valid.password})).status,403);const allowed=setup();assert.equal((await allowed.call({action:'reset',teacher_id:'registered-teacher',password:valid.password})).status,200);assert.equal(allowed.mutations[0][0],'reset');assert.equal((await allowed.call({action:'reset',teacher_id:'not-a-teacher',password:valid.password})).status,404);});
test('교사 목록은 관리자에게만 표시하며 발급 실패 시 인증 계정을 정리한다',async()=>{const denied=setup({operator:false});assert.equal((await denied.call({action:'list'})).status,403);const allowed=setup();const res=await allowed.call({action:'list'});assert.equal(res.status,200);assert.deepEqual(Object.keys((await res.json()).teachers[0]).sort(),['login_id','user_id']);const failed=setup({insertFails:true});assert.equal((await failed.call(valid)).status,400);assert.equal(failed.mutations.at(-1)[0],'rollback');});
