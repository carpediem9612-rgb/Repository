# 처음 시작하는 DB·API·배포 안내

## 1. Supabase 프로젝트 만들기

1. https://supabase.com 에 가입하고 대시보드에서 새 프로젝트를 만듭니다.
2. 프로젝트 이름은 `growth-note`처럼 정합니다. DB 비밀번호는 직접 만들어 비밀번호 관리자에 보관합니다. 채팅이나 GitHub에 올리지 않습니다.
3. 사용 가능한 가까운 지역을 선택하고 프로젝트 준비가 끝날 때까지 기다립니다. 요금제의 현재 제공 범위는 가입 화면에서 확인합니다.
4. 프로젝트의 **SQL Editor**를 열고 `supabase/schema.sql` 전체를 붙여 넣어 실행합니다. 이 파일은 새 프로젝트에서 한 번 실행하는 초기 스키마입니다. 이미 실행했다면 다시 실행하지 않습니다.

DB는 응답을 저장하는 공간이고, API는 화면에서 DB를 읽거나 쓰는 통로입니다. 이 프로젝트의 SQL은 단순한 표 생성뿐 아니라 “누가 어떤 행을 볼 수 있는지”와 “어떤 응답을 저장할 수 있는지”도 정의합니다.

## 2. 화면에 공개 연결 정보 넣기

프로젝트의 Connect/API 설정에서 프로젝트 URL과 **publishable key** 또는 **anon key**를 찾습니다. `public/config.js`에 넣습니다.

```js
window.APP_CONFIG = {
  supabaseUrl: 'https://프로젝트참조.supabase.co',
  supabaseKey: '프로젝트의 publishable 또는 anon 키'
};
```

이 두 값은 브라우저에서 사용하므로 공개되는 값입니다. 공개 키가 있어도 RLS가 타인의 데이터 접근을 차단합니다. `service_role` 또는 `secret` 키는 이 파일에 절대 넣지 않습니다. 관리자 키는 아래 서버 함수 안에서만 사용합니다.

## 3. 관리자·교사 계정 준비

교사 이메일 회원가입을 사용하지 않습니다. [ADMIN-SETUP.md](ADMIN-SETUP.md)를 따라 첫 관리자 계정을 만든 후, 사이트의 **관리자 → 교사 계정 관리**에서 교사 아이디를 발급하세요.

기존 DB라면 먼저 `supabase/admin-accounts.sql`을 실행합니다. 새 프로젝트는 초기 schema.sql에 포함되어 있습니다. Supabase Authentication → Sign In / Providers의 **Allow new users to sign up**을 끕니다. Email 로그인은 켜 둡니다. 내부 가상 식별자로 비밀번호 로그인을 하기 위해 필요하며 실제 이메일은 수집하지 않습니다.

URL Configuration의 Site URL은 로컬 시험 중에는 `http://127.0.0.1:4173/`, 배포 후에는 실제 사이트 주소를 사용합니다.

## 4. 학생 계정 생성 서버 함수 배포

학생 계정 생성에는 관리자 권한이 필요하므로 GitHub Pages 브라우저가 직접 처리하지 않습니다. Supabase Edge Function이 로그인한 교사의 담당 학급인지 검사한 뒤 계정을 만듭니다.

1. Supabase 대시보드의 Edge Functions에서 `create-student`와 `manage-teachers` 함수를 각각 만듭니다.
2. 각각 `supabase/functions/함수이름/index.ts` 전체 코드를 함수 편집기에 붙여 넣고 배포합니다. 대시보드 편집 기능을 사용할 수 없으면 공식 Supabase CLI를 사용합니다.
3. 이 함수는 코드 안에서 `auth.getUser(jwt)`로 인증합니다. publishable key를 사용하는 환경에서 게이트웨이의 레거시 JWT 검증이 거절하면 함수 설정의 **Verify JWT**를 끄고 배포합니다. 요청 자체의 사용자 인증·담당 학급 검사는 코드가 계속 수행합니다. 인증 코드를 제거하지 마세요.
4. Edge Function Secrets에 `APP_ORIGIN`을 등록합니다. 로컬 테스트는 `http://127.0.0.1:4173`, GitHub 배포는 `https://carpediem9612-rgb.github.io`입니다. 뒤에 `/Repository`나 `/`를 붙이지 않습니다. 쉼표로 여러 origin을 지정할 수 있습니다. 현재 코드는 환경값이 없으면 로컬 미리보기와 GitHub Pages origin 두 곳을 허용합니다.
5. `SUPABASE_URL`과 `SUPABASE_SERVICE_ROLE_KEY`는 Supabase 호스팅 함수에서 제공하는 서버 환경값을 사용합니다. 웹 파일에 복사하지 않습니다.

CLI를 선택할 경우 프로젝트 폴더에서 실행합니다. 아래 ID는 대시보드에서 확인한 실제 프로젝트 참조값으로 바꿉니다.

```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set APP_ORIGIN=https://carpediem9612-rgb.github.io
supabase functions deploy create-student --no-verify-jwt
supabase functions deploy manage-teachers --no-verify-jwt
```

## 5. 교사 화면에서 학급 운영 시작

1. 학급을 생성합니다. 학급 코드는 자동 생성됩니다.
2. 학생 관리에서 공통 접속 아이디(예: seed), 시작 번호, 번호 순서의 학생 이름(한 줄에 한 명), 공통 초기 비밀번호를 입력합니다. 이름 순서대로 번호와 seed01·seed02 같은 아이디가 자동 생성됩니다. 생성 미리보기를 확인한 뒤 한 번에 만듭니다. 시작 번호 기본값은 1이며 1~100 중 직접 설정합니다. 번호·아이디 중복은 차단합니다. 100번 접미사는 100이며 전체 명단의 마지막 번호도 100 이하여야 합니다. 기존 DB는 supabase/student-number-100.sql을 적용하고 create-student 함수를 다시 배포합니다. 공통 아이디는 이 브라우저에 학급별로 기억합니다. 일부 생성 후 오류가 나면 완료된 계정은 유지되고 남은 이름부터 다시 시도할 수 있습니다. 통신 오류 시 새로고침하여 실제 생성 목록을 먼저 확인합니다.
3. 학생에게 해당 학생의 접속 정보만 개별 전달합니다. 비밀번호를 잊으면 교사가 학생 관리에서 재설정합니다.
4. 월별 평가 관리에서 새 평가를 만듭니다. 처음에는 기본 20개 척도 문항과 필수 주관식 6개(각 영역 반성·목표 3개와 학급 소통 3개)가 들어 있습니다.
5. 문항과 마감 시각을 확인하고 저장한 뒤 **평가 열기**를 누릅니다.
6. 다음 달에는 **다음 달로 복사**한 뒤 필요한 문항만 변경합니다.

## 6. GitHub Pages 배포

이 프로젝트를 독립 저장소로 사용할 때는 이 폴더 내용 전체를 저장소 루트에 올리고 Settings > Pages > Source를 **GitHub Actions**로 선택합니다. `.github/workflows/pages.yml`이 `public/`을 배포합니다. main에 커밋하면 테스트 후 배포됩니다.

기존 `carpediem9612-rgb/Repository`에는 수학 사이트가 있으므로 기존 파일을 유지하고 `growth-note/` 아래에 이 프로젝트를 추가하는 구성이 적합합니다. 기존 브랜치 루트 방식 Pages를 유지하면 새 사이트 주소는 다음 경로입니다.

`https://carpediem9612-rgb.github.io/Repository/growth-note/public/`

별도 브랜치에 올린 경우 main에 병합해야 기존 main 기반 Pages에 반영됩니다. 기존 저장소의 전체 사이트를 위한 자동 배포로 전환할 경우에는 기존 수학 사이트와 새 사이트를 함께 패키징하도록 워크플로를 구성해야 합니다. 하위 폴더 안의 `.github/workflows/pages.yml`은 자동 실행되지 않습니다.

## 7. 실제 운영 전 확인

가상 이름으로 학생 A/B와 다른 교사 계정을 만들어 확인합니다.

- A가 로그인하면 이번 달 문항과 평가 전 약속이 나타납니다. 약속을 확인해야 작성할 수 있습니다.
- A가 제출하고 새로고침·재로그인해도 점수와 목표가 유지되고 결과가 표시됩니다. 제출 후 다시 저장 API를 호출해도 거절됩니다.
- 상단 성장 기록에서 3~12월 총점 그래프와 제출 참여 화분을 확인합니다. 열 달 모두 제출한 연도만 꽃이 피어야 합니다.
- B에게는 A의 응답이 목록에 나타나지 않습니다. DB API로 A의 response ID를 직접 요청해도 조회되지 않아야 합니다.
- 담당 교사는 자기 학급 응답을 볼 수 있고 다른 교사는 볼 수 없습니다.
- 학생 토큰으로 테이블 직접 INSERT/UPDATE, create_class, upsert_survey를 호출하면 거절됩니다.
- 다른 학급 survey ID로 save_response를 호출하면 거절됩니다.
- 0·6·문자 점수, 없는 문항 ID, 필수 누락 제출은 서버에서 거절됩니다.
- 마감 뒤 저장이 거절되고, 교사가 마감 시각을 조정하고 재개방하면 미제출 학생은 작성을 이어갈 수 있습니다. 제출 완료 응답은 재개방 후에도 수정할 수 없습니다.
- 응답이 있는 평가의 질문을 API로 바꿔도 거절됩니다.
- 학생 계정 생성 함수는 비로그인 사용자와 다른 학급 교사의 요청을 거절합니다.

실제 학생 정보는 이 검증을 마친 뒤 입력하세요. 학교에서 사용할 보관 기간과 삭제 절차를 정하고, 연말 정리 시 DB 관리자 작업으로 필요한 기록만 보관·삭제하세요. 현재 버전은 학생 기록 영구 삭제 버튼을 제공하지 않습니다.

## 연결이 안 될 때

- 로그인 버튼 비활성: `public/config.js` 두 값이 비어 있는지 확인합니다.
- 교사 로그인이 거절됨: 관리자가 발급한 아이디인지, teachers 행과 가상 인증 계정이 연결되어 있는지 확인합니다.
- 학생 생성 401/403: 교사 로그인, APP_ORIGIN, 함수 JWT 설정, 담당 학급을 확인합니다.
- 학생 생성 실패: 동일 번호/아이디, 비밀번호 길이, 함수 배포 상태를 확인합니다.
- 저장 실패: 마감 시각, 평가 공개 상태, 학생 소속 학급을 확인합니다. 화면의 “저장했어요” 표시 전에는 탭을 닫지 마세요.
- 404: main 병합 여부와 Pages 배포 경로를 확인합니다.

공식 문서: https://supabase.com/docs/guides/functions/auth · https://supabase.com/docs/guides/database/postgres/row-level-security · https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
