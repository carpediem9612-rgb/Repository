export function planStudents(names,prefix,start,existing=[]){
 const list=String(names||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 prefix=String(prefix||'').trim().toLowerCase();
 if(!/^[a-z0-9]{1,18}$/.test(prefix))throw Error('공통 아이디는 영문 소문자·숫자 1~18자로 입력해주세요.');
 if(!list.length)throw Error('학생 이름을 한 줄에 한 명씩 입력해주세요.');
 if(!Number.isInteger(start)||start<1||start+list.length-1>99)throw Error('학생 번호는 1~99번 범위로 정해주세요.');
 if(list.some(n=>n.length>30))throw Error('학생 이름은 30자 이내로 입력해주세요.');
 return list.map((name,i)=>{const number=start+i,login_id=prefix+String(number).padStart(2,'0');
  if(existing.some(s=>s.number===number||s.login_id===login_id))throw Error(number+'번 또는 '+login_id+' 아이디가 이미 있습니다. 시작 번호·공통 아이디를 확인해주세요.');
  return {name,number,login_id};
 });
}
