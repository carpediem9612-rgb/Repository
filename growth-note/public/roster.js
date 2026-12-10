export function planStudents(names,prefix,start,existing=[]){
 const list=String(names||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 prefix=String(prefix||'').trim().toLowerCase();
 if(!/^[a-z0-9]{1,18}$/.test(prefix))throw Error('공통 아이디는 영문 소문자·숫자 1~18자로 입력해주세요.');
 if(!list.length)throw Error('학생 이름을 한 줄에 한 명씩 입력해주세요.');
 if(!Number.isInteger(start)||start<1||start+list.length-1>100)throw Error('학생 번호는 1~100번 범위로 정해주세요.');
 if(list.some(n=>n.length>30))throw Error('학생 이름은 30자 이내로 입력해주세요.');
 return list.map((name,i)=>{const number=start+i,login_id=prefix+String(number).padStart(2,'0');
  if(login_id.length>20)throw Error('100번을 포함할 때 공통 아이디는 17자 이내로 입력해주세요.');
  const sameNumber=existing.find(s=>s.number===number);
  if(sameNumber)throw Error(number+'번 학생이 이미 등록되어 있습니다. 다른 시작 번호를 선택하거나 빈 학급에서 등록해주세요.');
  if(existing.some(s=>s.login_id===login_id))throw Error(login_id+' 접속 아이디가 이미 사용 중입니다. 공통 아이디를 바꿔주세요.');
  return {name,number,login_id};
 });
}
