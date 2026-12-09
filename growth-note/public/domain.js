export const categories=['생활태도','학습태도','학급규칙'];
const prompts=[['나는 아침에 인사를 잘 했나요?','나는 새로운 역할(부서) 활동을 최선을 다해 했나요?','나는 매일 책상 서랍을 가지런하게 정리했나요?','나는 쉬는 시간에 다음 수업을 준비하고 종 치기 전에 앉았나요?','나는 아침 시간에 조용히 독서나 아침활동을 했나요?','나는 청소시간에 내 자리를 잘 청소했나요?','나는 급식시간에 바른 자세로 앉아 골고루 먹었나요?','나는 줄을 서서 조용히 질서 있게 이동했나요?'],['나는 수업시간에 짝꿍과 떠들지 않고 경청했나요?','나는 국악, 연극 시간에 장난하지 않고 열심히 참여했나요?','나는 국어 편지쓰기에 성실하게 참여했나요?','나는 체인지 어울림 주간에 친구를 배려하며 참여했나요?','나는 수학 소수의 덧셈뺄셈 공부에 최선을 다했나요?','나는 수업시간에 배움의 자세로 참여했나요?'],['나는 놀욕빼때험따손을 하지 않았나요?','나는 다름을 존중하며 친구와 사이좋게 지냈나요?','나는 평상시에 고운 말을 사용했나요?','나는 모든 친구를 함부로 대하지 않고 존중했나요?','나는 학교 건물에서 뛰지 않고 질서를 지켰나요?','나는 이번 달 학교생활에 최선을 다했나요?']];
export const defaultQuestions=prompts.flatMap((p,c)=>[...p.map((text,i)=>({id:`c${c}-${i}`,category:categories[c],text,type:'scale',required:true,comparable:true})),{id:`reflection-${c}`,category:categories[c],text:`${categories[c]} 반성 및 다음 달 목표`,type:'text',required:true}]).concat([
{id:'hard',category:'학급 소통',text:"우리 반 친구들 중 나를 힘들게 한 친구가 있나요? 어떻게 힘들게 했는지 적어주세요. (없다면 '없음'이라고 적어주세요)",type:'text',required:true,placeholder:'내용을 입력하세요...'},
{id:'kind',category:'학급 소통',text:'우리 반 친구들 중 나에게 친절했던 친구를 적어주세요.',type:'text',required:true,singleLine:true,placeholder:'친구 이름을 적어주세요'},
{id:'teacher',category:'학급 소통',text:'선생님께 하고 싶은 말을 자유롭게 적어주세요.',type:'text',required:true,placeholder:'선생님께 전하고 싶은 마음...'}
]);
export const labels=['실천 못했어요','거의 못했어요','가끔 했어요','자주 했어요','꾸준히 했어요'];
export const frequencies=['0회','일주일에 1번','일주일에 2번','일주일에 3~4번','매일매일'];
export function totalScore(questions,answers){const items=questions.filter(q=>q.type==='scale'),scores=items.map(q=>answers[q.id]).filter(v=>Number.isInteger(v)&&v>=1&&v<=5);return {total:scores.length?scores.reduce((a,b)=>a+b,0):null,maximum:items.length*5,count:scores.length};}
export function stats(questions,answers){return categories.map(category=>{const result=totalScore(questions.filter(q=>q.category===category),answers);return {category,...result,average:result.count?result.total/result.count:null};});}
const teacherVoices=[
 {match:/질서|줄을|이동|건물|뛰지/,name:'질서 지키기',praise:'차례를 지키고 안전하게 움직이려는 마음이 참 기특해요. 덕분에 우리 반이 더 편안해질 수 있답니다.',reason:'학교에서 질서를 지키는 것은 나와 친구들 모두를 위한 일이에요.',action:'다음 달에는 복도에서 천천히 걷고, 줄을 설 때 내 차례를 기다리는 것부터 실천해 봐요.'},
 {match:/경청|떠들|짝꿍/,name:'수업 경청',praise:'친구와 선생님의 이야기에 귀 기울이는 모습, 정말 멋져요. 앞으로도 수업시간에 반짝이는 눈을 기대할게요!',reason:'집중해서 듣는 시간은 나의 배움도, 친구의 배움도 소중히 여기는 시간이에요.',action:'다음 달에는 말하는 사람을 바라보고, 이야기가 끝날 때까지 듣는 연습을 해봐요.'},
 {match:/준비|교과서/,name:'수업 준비',praise:'배울 준비를 스스로 챙기는 습관이 자라고 있네요. 선생님은 이런 든든한 준비를 응원해요!',reason:'수업 준비를 미리 하면 새로운 배움을 기분 좋게 시작할 수 있어요.',action:'다음 달에는 쉬는 시간이 끝나기 전에 교과서와 필통을 꺼내 놓는 작은 약속을 해봐요.'},
 {match:/서랍|정리/,name:'정리 정돈',praise:'내 물건과 자리를 가지런히 챙기려는 노력이 멋져요. 스스로 해내는 힘이 쑥쑥 자라고 있네요!',reason:'정돈된 자리는 필요한 물건을 찾기 쉽고 공부에도 집중할 수 있게 도와줘요.',action:'다음 달에는 하루를 마치기 전 서랍 속 물건을 제자리에 넣는 시간을 가져봐요.'},
 {match:/인사/,name:'인사하기',praise:'밝게 인사하는 마음을 꾸준히 실천했네요. 따뜻한 인사 한마디가 우리 반의 아침을 환하게 만들어 준답니다!',reason:'먼저 건네는 인사는 서로를 반갑게 맞이하는 작은 배려예요.',action:'다음 달에는 아침에 만나는 친구와 선생님께 먼저 인사해 보는 건 어떨까요?'},
 {match:/역할|부서/,name:'맡은 역할',praise:'맡은 일을 끝까지 해보려는 책임감이 참 기특해요. 우리 반을 위해 애쓰는 마음을 계속 키워봐요!',reason:'각자 맡은 일을 해내면 우리 반이 함께 즐겁게 생활할 수 있어요.',action:'다음 달에는 내 역할에서 오늘 할 일 한 가지를 확인하고 끝까지 해봐요.'},
 {match:/청소/,name:'청소하기',praise:'내 자리를 깨끗하게 돌보려는 노력이 돋보이네요. 작은 손길이 모여 우리 교실이 쾌적해진답니다!',reason:'우리가 함께 쓰는 교실은 함께 돌볼 때 더 기분 좋은 공간이 돼요.',action:'다음 달에는 청소시간에 내 자리 주변 쓰레기부터 스스로 찾아 정리해 봐요.'},
 {match:/급식|골고루|먹었/,name:'급식 태도',praise:'바른 자세로 골고루 먹으려는 노력을 칭찬해요. 내 몸을 소중히 돌보는 마음이 느껴지네요!',reason:'차분하게 식사하고 다양한 음식을 먹는 습관은 건강한 생활에 도움이 돼요.',action:'다음 달에는 바른 자세로 앉아 천천히 먹는 것부터 함께 실천해 봐요.'},
 {match:/고운 말|고운말|놀욕|함부로|존중|배려|다름|사이좋/,name:'친구 존중과 고운 말',praise:'친구를 존중하고 다정하게 대하려는 마음이 참 예뻐요. 그 마음이 우리 반을 더 따뜻하게 만들어 준답니다!',reason:'서로 다른 생각을 존중하고 고운 말을 쓰면 모두가 안심하고 지낼 수 있어요.',action:'다음 달에는 친구의 말을 끝까지 듣고, 부탁할 때 다정한 말 한마디를 덧붙여 봐요.'},
 {match:/참여|공부|수업|배움|국어|수학|국악|연극/,name:'배움에 참여하기',praise:'배움에 성실하게 참여하려는 노력이 돋보여요. 앞으로도 수업시간에 반짝이는 눈을 기대할게요!',reason:'처음부터 잘하지 않아도 괜찮아요. 직접 해보고 질문하는 과정에서 배움이 자란답니다.',action:'다음 달에는 수업마다 궁금한 점이나 새롭게 배운 점 한 가지를 찾아봐요.'}
];
function voiceFor(question){return teacherVoices.find(v=>v.match.test(question.text))||{name:question.text,praise:'스스로 정한 약속을 지키려고 노력했네요. 작은 실천을 이어가는 마음을 선생님이 응원해요!',reason:'작은 약속을 지키는 연습이 모이면 더 든든한 내가 될 수 있어요.',action:'다음 달에는 이 질문에서 실천할 수 있는 행동 하나를 정하고 매일 돌아봐요.'};}
export function feedback(questions,answers){
 const items=questions.filter(q=>q.type==='scale'&&Number.isInteger(answers[q.id])&&answers[q.id]>=1&&answers[q.id]<=5);
 if(!items.length)return {version:2,praise:'나를 돌아보려는 마음을 선생님이 응원해요.',advice:'이번 달의 모습을 하나씩 떠올리며 솔직하게 답해볼까요?'};
 const areas=stats(items,answers).filter(x=>x.count).sort((a,b)=>b.average-a.average),best=areas[0];
 const high=[...items].sort((a,b)=>answers[b.id]-answers[a.id])[0],low=[...items].sort((a,b)=>answers[a.id]-answers[b.id])[0];
 const strongest=best?.average>=4?items.filter(q=>q.category===best.category).sort((a,b)=>answers[b.id]-answers[a.id])[0]:high;
 const good=voiceFor(strongest),next=voiceFor(low),lowScore=answers[low.id];
 const areaPraise={생활태도:'생활태도를 꾸준히 실천한 점을 칭찬해요!',학습태도:'학습태도가 특히 좋았네요!',학급규칙:'우리 반 약속을 소중히 지키려는 마음이 돋보이네요!'};
 const praise=best?.average>=4?`${areaPraise[best.category]} 특히 ${good.name}에 ${answers[strongest.id]}점을 주었네요. ${good.praise}`:answers[high.id]>=4?`${good.name}에 ${answers[high.id]}점을 주었네요! ${good.praise}`:'이번 달의 모습을 솔직하게 돌아보고 끝까지 기록했네요. 쉽지 않았던 점도 마주해 본 용기를 칭찬해요. 작은 실천부터 다시 시작하면 돼요. 선생님이 응원할게요!';
 const advice=lowScore===5?'모든 항목을 꾸준히 실천했다고 돌아봤네요! 지금의 좋은 습관을 다음 달에도 이어가 봐요. 내가 잘하고 있는 행동 한 가지를 골라 꾸준히 지켜가는 모습을 기대할게요!':lowScore>=4?`${next.name}도 잘 실천하고 있네요. ${next.reason} 다음 달에도 이 좋은 습관을 이어가며 한 번 더 실천하는 나를 만나봐요!`:`${next.name} 점수가 ${lowScore<=2?'조금 낮게 나왔네요':'조금 더 자랄 수 있겠네요'}. ${next.reason} ${next.action} 다음 달에는 한 걸음 더 나아질 수 있도록 함께 노력해요. 선생님이 응원할게요!`;
 return {version:2,praise,advice};
}

export function validate(questions,answers){return questions.filter(q=>q.required&&((q.type==='scale'&&(!Number.isInteger(answers[q.id])||answers[q.id]<1||answers[q.id]>5))||(q.type==='text'&&!String(answers[q.id]||'').trim())));}
export function comparable(a,b){const x=a.filter(q=>q.type==='scale'),y=b.filter(q=>q.type==='scale');return x.length===y.length&&x.every(q=>q.comparable&&y.some(p=>p.id===q.id&&p.text===q.text&&p.category===q.category&&p.comparable));}
export function csv(rows){return '\ufeff'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');}

export function accountEmail(role,loginId,classCode=''){const id=String(loginId||'').trim().toLowerCase();if(role==='student'){const code=String(classCode||'').trim().toLowerCase();if(!/^[a-z0-9]{3,20}$/.test(id)||!/^[a-z0-9]{4,32}$/.test(code))throw Error('학급 코드와 접속 아이디를 확인해주세요.');return code+'.'+id+'@students.invalid';}if(!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(id))throw Error('관리자가 발급한 아이디를 입력해주세요.');return id+'@teachers.invalid';}
