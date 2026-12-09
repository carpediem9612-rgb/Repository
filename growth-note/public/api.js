const cfg=window.APP_CONFIG||{};
export const configured=Boolean(cfg.supabaseUrl&&cfg.supabaseKey);
let session=null;
export function getSession(){return session;}
export async function request(path,{method='GET',body,token=true}={}){if(token&&session&&session.expires_at<Date.now()/1000+60)await refresh();const res=await fetch(cfg.supabaseUrl+path,{method,headers:{apikey:cfg.supabaseKey,'Content-Type':'application/json',...(token&&session?{Authorization:`Bearer ${session.access_token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)});const data=await res.json().catch(()=>null);if(!res.ok)throw Error(data?.msg||data?.message||data?.error_description||data?.error||'요청을 처리하지 못했어요. 연결을 확인해 주세요.');return data;}
function keep(data){session={...data,expires_at:data.expires_at||Date.now()/1000+data.expires_in};sessionStorage.setItem('jaram-session',JSON.stringify(session));}
async function refresh(){try{const data=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token},token:false});keep(data);}catch(e){session=null;sessionStorage.removeItem('jaram-session');throw Error('로그인이 만료되었어요. 다시 로그인해 주세요.');}}
export async function restore(){const raw=sessionStorage.getItem('jaram-session');if(!raw)return false;try{session=JSON.parse(raw);await request('/auth/v1/user');return true;}catch{session=null;sessionStorage.removeItem('jaram-session');return false;}}
export async function login(email,password){const data=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password},token:false});keep(data);}
export async function logout(){try{if(session)await request('/auth/v1/logout',{method:'POST'});}finally{session=null;sessionStorage.removeItem('jaram-session');}}
export async function rpc(name,args={}){return request('/rest/v1/rpc/'+name,{method:'POST',body:args});}
export async function load(){const [classes,students,surveys,responses]=await Promise.all(['classes','students','surveys','responses'].map(t=>request('/rest/v1/'+t+'?select=*')));return {classes,students,surveys,responses};}
export async function me(){return request('/rest/v1/teachers?select=user_id');}
export async function createStudent(body){return request('/functions/v1/create-student',{method:'POST',body});}

export async function isAdmin(){return request('/rest/v1/administrators?select=user_id');}
export async function manageTeachers(body){return request('/functions/v1/manage-teachers',{method:'POST',body});}
