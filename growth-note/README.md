# 자람 — 초등학생 월말 성찰

학생의 자기평가·주관식·칭찬과 조언·다짐·월별 누적 기록, 교사의 문항 관리·학생 관리·응답 조회와 CSV 다운로드를 제공합니다.

## 어떻게 연결되나요?

`학생/교사 브라우저 → GitHub Pages(화면) → Supabase Auth(로그인) → Supabase API → PostgreSQL(DB)`

GitHub Pages는 HTML/CSS/JavaScript 화면을 배포합니다. 학생 응답을 GitHub에 저장하지 않습니다. Supabase가 DB와 로그인, API를 운영하므로 별도 서버 컴퓨터는 필요하지 않습니다. 교사·학생 계정 생성 및 비밀번호 재설정을 관리자 키를 쓰는 Edge Function에서 처리합니다. 학생/교사 권한은 DB의 RLS와 RPC가 검사합니다.

## 먼저 체험하기

Node.js 22 이상에서 이 폴더를 열고 `node server.mjs`를 실행한 뒤 http://127.0.0.1:4173 에 접속합니다. 로그인 화면의 **가입 없이 체험하기**를 누르세요. 체험 학급은 학생 없이 시작합니다. 교사 화면의 학생 관리에서 1번부터 직접 등록할 수 있습니다. 상단 **교사 화면 보기**에서 관리 기능을 체험할 수 있습니다. 가상 데이터는 sessionStorage에만 저장되며 탭을 닫으면 사라집니다.

## 실제 운영 설정

자세한 순서는 [SETUP.md](SETUP.md)를 보세요. Supabase 프로젝트와 연결 설정이 완료되기 전에는 실제 학생 로그인이 활성화되지 않습니다.

1. Supabase 프로젝트 생성
2. `supabase/schema.sql` 실행
3. `public/config.js`에 프로젝트 URL과 publishable/anon 키 입력
4. 첫 관리자 계정을 만들고 관리자 화면에서 교사 아이디 발급
5. `create-student`·`manage-teachers` Edge Function 배포 및 APP_ORIGIN 설정
6. 사이트에서 학급·학생·평가 생성
7. GitHub Pages 배포 후 실제 계정으로 접근 권한 검증

## 파일

- `public/`: GitHub Pages에 배포할 화면
- `public/api.js`: 로그인, 세션 갱신, DB/API 요청
- `public/domain.js`: 초기 문항, 총점·피드백·비교 기준
- `supabase/schema.sql`: 테이블, RLS, 검증된 저장 RPC
- `supabase/functions/create-student/index.ts`: 교사의 학생 계정 생성/비밀번호 재설정 서버 API
- `.github/workflows/pages.yml`: 독립 저장소에서 사용할 배포 예시
- `tests/`: 채점·피드백·비교·CSV 검증

## 운영 방식

교사는 관리자가 발급한 아이디와 비밀번호로 로그인합니다. 실제 이름·이메일·전화번호를 입력하지 않습니다. 내부 인증 식별자는 `아이디@teachers.invalid`이며 메일을 받는 주소가 아닙니다. 비밀번호를 잊으면 관리자가 재설정합니다. 학생은 교사가 만든 학급 코드·아이디·비밀번호로 로그인하며 실제 이메일이 필요하지 않습니다. 서버 내부에서는 `${학급코드}.${아이디}@students.invalid`를 계정 식별자로 사용합니다. 학생 이름을 이메일에 쓰지 마세요. 비밀번호는 Supabase Auth에서 관리하며 일반 DB나 GitHub에는 저장하지 않습니다. 학생은 본인 기록만 조회하고 담당 교사는 자신의 학급만 조회합니다.

평가 월은 학급별로 하나입니다. 준비 중 평가를 저장한 뒤 **평가 열기**를 누르면 학생에게 표시됩니다. 마감 시각은 한국 시간으로 입력합니다. 응답이 한 번이라도 저장된 평가의 문항은 잠깁니다. 마감 시각은 수정할 수 있고 재개방도 가능합니다. 단, 제출 완료한 학생 응답은 재개방 후에도 수정할 수 없습니다. 과거 문항과 응답은 새 평가를 만들더라도 보존됩니다.

피드백은 선택한 척도 점수로 만드는 규칙 기반 문구입니다. 외부 AI로 학생 답변을 전송하지 않습니다. 주관식은 피드백 생성에 사용하지 않습니다. 월별 총점은 자기평가이며 학생 간 순위를 제공하지 않습니다. 성장 기록에서는 문항 수에 따라 만점이 달라질 수 있음을 안내합니다. 원자료와 질문을 보존해 과거 결과를 다시 계산합니다. 제출 시 칭찬·조언 문구와 규칙 버전도 응답에 함께 저장합니다.

## 검증

최초 한 번 `npm install --ignore-scripts`를 실행한 뒤 `node --test tests/*.test.mjs`와 `node --check public/app.js`를 실행합니다. 실제 배포 전 SETUP의 계정 간 격리·마감·저장 테스트도 수행하세요. 코드 테스트 성공만으로 실제 Supabase 연결이 검증되지는 않습니다.

## 참고 문서

- [GitHub Pages 배포](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Auth](https://supabase.com/docs/guides/auth/managing-user-data)
- [Edge Functions 인증](https://supabase.com/docs/guides/functions/auth)

## 학생 평가 흐름과 성장 화분

학생 로그인 직후 이번 달 문항을 엽니다. 평가 전 약속을 확인하기 전에는 본문이 비활성화됩니다. 모든 필수 문항을 작성해 제출하면 결과를 보여주고, 제출 응답은 화면과 DB API 양쪽에서 잠급니다. 반성과 목표는 제출 전 각 영역의 맨 아래에 작성합니다. 성장 기록은 상단 메뉴에서만 엽니다.

성장 기록은 연도별 3~12월 총점을 꺾은선 그래프로 표시하며 전체/영역별로 선택할 수 있습니다. 미제출 달을 0점으로 만들거나 선으로 연결하지 않습니다. 월별 참여 표시는 점수와 무관한 제출 완료 기록입니다. 같은 연도의 3~12월 열 달이 모두 제출되어야 12월 이후 꽃이 핍니다. 한 달이라도 빠지면 꽃은 피지 않으며, 중복·임시 저장·다른 학생·다른 연도 기록은 합산하지 않습니다.
