import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
// APP_ORIGIN은 GitHub Pages의 origin만 설정합니다. 예: https://carpediem9612-rgb.github.io
const allowedOrigins=(Deno.env.get('APP_ORIGIN')||'http://127.0.0.1:4173,https://carpediem9612-rgb.github.io').split(',').map(v=>v.trim()).filter(Boolean);
Deno.serve(async (req: Request) => {
  const origin=req.headers.get('origin')||'';
  const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':allowedOrigins.includes(origin)?origin:'','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'};
  const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
  if(!allowedOrigins.includes(origin))return json({error:'허용되지 않은 사이트입니다.'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return json({error:'POST 요청만 지원합니다.'},405);
  const url=Deno.env.get('SUPABASE_URL')!,key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  try {
    const jwt=(req.headers.get('Authorization')||'').replace(/^Bearer /,'');
    const {data:{user},error:authError}=await admin.auth.getUser(jwt);
    if(authError||!user)return json({error:'다시 로그인해주세요.'},401);
    const body=await req.json();
    if(typeof body.password!=='string'||body.password.length<10||body.password.length>128)return json({error:'비밀번호는 10~128자여야 합니다.'},400);
    if(body.action==='reset'){
      const {data:st}=await admin.from('students').select('user_id,class_id').eq('id',body.student_id).single();
      if(!st)return json({error:'학생을 찾을 수 없습니다.'},404);
      const {data:cl}=await admin.from('classes').select('id').eq('id',st.class_id).eq('teacher_id',user.id).single();
      if(!cl)return json({error:'담당 학급만 관리할 수 있습니다.'},403);
      const {error}=await admin.auth.admin.updateUserById(st.user_id,{password:body.password});
      if(error)throw error;
      return json({ok:true});
    }
    const {data:cl}=await admin.from('classes').select('id,code').eq('id',body.class_id).eq('teacher_id',user.id).single();
    if(!cl)return json({error:'담당 학급만 관리할 수 있습니다.'},403);
    if(typeof body.name!=='string'||!body.name.trim()||body.name.length>30||!Number.isInteger(body.number)||body.number<1||body.number>100||!/^[a-z0-9]{3,20}$/.test(body.login_id))return json({error:'이름, 번호, 접속 아이디 형식을 확인해주세요.'},400);
    const {data:created,error}=await admin.auth.admin.createUser({email:`${cl.code}.${body.login_id}@students.invalid`,password:body.password,email_confirm:true});
    if(error)return json({error:'계정을 만들지 못했습니다. 아이디 중복 또는 비밀번호 조건을 확인하세요.'},400);
    const {error:insertError}=await admin.from('students').insert({user_id:created.user.id,class_id:cl.id,name:body.name.trim(),number:body.number,login_id:body.login_id});
    if(insertError){await admin.auth.admin.deleteUser(created.user.id);return json({error:'학생 번호나 아이디가 중복되었는지 확인해주세요.'},400);}
    return json({ok:true},201);
  }catch{return json({error:'계정 작업을 처리하지 못했습니다. 설정을 확인해주세요.'},500);}
});
