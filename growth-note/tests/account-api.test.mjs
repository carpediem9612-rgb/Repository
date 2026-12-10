import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';

const origin='https://school.example';
const source=stripTypeScriptTypes((await readFile(new URL('../supabase/functions/create-student/index.ts',import.meta.url),'utf8')).replace(/^import .*;\r?\n/,''));
function setup({user='teacher',owner='teacher',insertFails=false}={}){
 let handler;const mutations=[];
 const admin={auth:{getUser:async jwt=>({data:{user:jwt&&user?{id:user}:null},error:jwt&&user?null:Error('invalid')}),admin:{createUser:async values=>{mutations.push(['create',values]);return {data:{user:{id:'new-student'}},error:null};},updateUserById:async(id,values)=>{mutations.push(['reset',id,values]);return {error:null};},deleteUser:async id=>{mutations.push(['rollback',id]);return {error:null};}}},from(table){const filters={};const query={select(){return query;},eq(k,v){filters[k]=v;return query;},async single(){return {data:table==='students'?{user_id:'student-user',class_id:'class-1'}:filters.id==='class-1'&&filters.teacher_id===owner?{id:'class-1',code:'abc123'}:null};},async insert(values){mutations.push(['insert',values]);return {error:insertFails?Error('duplicate'):null};}};return query;}};
 vm.runInNewContext(source,{Request,Response,createClient:()=>admin,Deno:{env:{get:k=>k==='APP_ORIGIN'?origin:'server-only'},serve:fn=>{handler=fn;}}});
 const call=(body={},options={})=>handler(new Request(origin+'/api',{method:options.method||'POST',headers:{origin:options.origin||origin,...(options.token===false?{}:{Authorization:'Bearer fake-user-token'}),'Content-Type':'application/json'},...(options.method==='OPTIONS'||options.method==='GET'?{}:{body:JSON.stringify(body)})}));
 return {call,mutations};
}
const valid={class_id:'class-1',name:'가상학생',number:1,login_id:'student01',password:'example-password-123'};
test('계정 API: 허용되지 않은 사이트·비로그인·타학급 교사는 변경하지 못한다',async()=>{
 for(const scenario of [{options:{origin:'https://other.example'},status:403},{options:{token:false},status:401},{setup:{user:'other-teacher'},status:403}]){
  const {call,mutations}=setup(scenario.setup);const res=await call(valid,scenario.options);assert.equal(res.status,scenario.status);assert.equal(mutations.length,0);
 }
});
test('계정 API: 정상 생성은 이메일 없는 학생 식별자와 학급 소속을 연결한다',async()=>{
 const {call,mutations}=setup();assert.equal((await call(valid)).status,201);
 assert.equal(mutations[0][1].email,'abc123.student01@students.invalid');assert.equal(mutations[1][1].class_id,'class-1');assert.equal(mutations[1][1].user_id,'new-student');assert(!('password' in mutations[1][1]));
});
test('계정 API: 번호 중복 등 DB 실패 시 생성한 Auth 계정을 정리한다',async()=>{
 const {call,mutations}=setup({insertFails:true});assert.equal((await call(valid)).status,400);assert.equal(mutations.at(-1)[0],'rollback');assert.equal(mutations.at(-1)[1],'new-student');
});
test('계정 API: 다른 교사의 비밀번호 재설정을 차단한다',async()=>{
 const blocked=setup({user:'other-teacher'});assert.equal((await blocked.call({action:'reset',student_id:'student-1',password:valid.password})).status,403);assert.equal(blocked.mutations.length,0);
 const allowed=setup();assert.equal((await allowed.call({action:'reset',student_id:'student-1',password:valid.password})).status,200);assert.equal(allowed.mutations[0][0],'reset');
});
test('계정 API: 잘못된 입력은 계정 생성 전에 거절한다',async()=>{
 for(const override of [{password:'short'},{number:0},{number:1.5},{login_id:'invalid/name'},{name:''}]){const {call,mutations}=setup();assert.equal((await call({...valid,...override})).status,400);assert.equal(mutations.length,0);}
});

