import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
const allowedOrigins=(Deno.env.get('APP_ORIGIN')||'http://127.0.0.1:4173,https://carpediem9612-rgb.github.io').split(',').map(v=>v.trim()).filter(Boolean);
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':allowedOrigins.includes(origin)?origin:'','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'};
 const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(!allowedOrigins.includes(origin))return json({error:'허용되지 않은 사이트입니다.'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return json({error:'POST 요청만 지원합니다.'},405);
 const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const jwt=(req.headers.get('Authorization')||'').replace(/^Bearer /,'');
  if(!jwt)return json({error:'다시 로그인해주세요.'},401);
  const {data:{user},error:authError}=await admin.auth.getUser(jwt);
  if(authError||!user)return json({error:'다시 로그인해주세요.'},401);
  const {data:operator,error:roleError}=await admin.from('administrators').select('user_id').eq('user_id',user.id).single();
  if(roleError||!operator)return json({error:'관리자만 교사 계정을 관리할 수 있습니다.'},403);
  const body=await req.json();
  if(body.action==='list'){
   const {data,error}=await admin.from('teachers').select('user_id,login_id').order('login_id');
   if(error)throw error;
   return json({teachers:data});
  }
  if(!['create','reset'].includes(body.action))return json({error:'지원하지 않는 요청입니다.'},400);
  if(typeof body.password!=='string'||body.password.length<10||body.password.length>128)return json({error:'비밀번호는 10~128자여야 합니다.'},400);
  if(body.action==='reset'){
   const {data:teacher}=await admin.from('teachers').select('user_id').eq('user_id',body.teacher_id).single();
   if(!teacher)return json({error:'등록된 교사 계정이 아닙니다.'},404);
   const {error}=await admin.auth.admin.updateUserById(teacher.user_id,{password:body.password});
   if(error)throw error;
   return json({ok:true});
  }
  if(typeof body.login_id!=='string'||!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(body.login_id))return json({error:'아이디는 영문 소문자·숫자로 시작하는 3~30자의 영문 소문자·숫자·밑줄·하이픈이어야 합니다.'},400);
  const {data:created,error:createError}=await admin.auth.admin.createUser({email:body.login_id+'@teachers.invalid',password:body.password,email_confirm:true});
  if(createError)return json({error:'아이디가 이미 사용 중이거나 비밀번호 조건을 충족하지 않습니다.'},400);
  const {error:insertError}=await admin.from('teachers').insert({user_id:created.user.id,login_id:body.login_id});
  if(insertError){await admin.auth.admin.deleteUser(created.user.id);return json({error:'교사 등록을 완료하지 못했습니다. 다시 확인해주세요.'},400);}
  return json({ok:true,login_id:body.login_id},201);
 }catch{return json({error:'교사 계정 작업을 처리하지 못했습니다. 설정을 확인해주세요.'},500);}
});
