# 첫 관리자 계정 설정

교사는 개인 이름·실제 이메일·전화번호 없이 관리자가 발급한 아이디로 로그인합니다. 비밀번호 분실 시 관리자에게 요청합니다. 관리자만 교사 계정을 만들거나 비밀번호를 재설정할 수 있습니다.

## 처음 한 번

1. 초기 DB는 `supabase/schema.sql`, 기존 DB는 `supabase/admin-accounts.sql`을 적용합니다.
2. `create-student`와 `manage-teachers` Edge Function을 배포합니다. 두 함수는 `auth.getUser`로 인증하고 서버에서 역할을 검사합니다. 함수 설정의 레거시 JWT 검증은 끄고 코드 인증은 유지합니다.
3. Supabase Authentication → Sign In / Providers에서 **Allow new users to sign up**을 끕니다. Email 비밀번호 로그인은 유지합니다.
4. Authentication → Users → Add user에서 `admin@teachers.invalid`로 계정을 만들고 **10자 이상 비밀번호를 직접 설정**합니다. 자동 이메일 확인(Auto Confirm User)을 선택합니다. 가상 식별자이므로 인증 메일을 보내지 않습니다.
5. SQL Editor에서 다음을 실행합니다. 관리자 권한 부여는 프로젝트 소유자만 수행하세요.

```sql
insert into public.administrators(user_id,login_id)
select id,'admin' from auth.users where email='admin@teachers.invalid'
on conflict(user_id) do nothing;
```

6. 사이트의 **관리자** 탭에서 아이디 `admin`과 직접 정한 비밀번호로 로그인합니다.
7. 교사 아이디(예: `teacher01`)와 10자 이상 초기 비밀번호를 입력해 발급합니다. 교사는 **선생님** 탭에서 발급받은 아이디로 로그인합니다.

## 보관 정보

교사 테이블에는 인증 사용자 ID와 접속 아이디만 저장합니다. 실제 이메일 대신 `아이디@teachers.invalid`를 Supabase Auth 내부 식별자로 사용합니다. 비밀번호는 Auth가 해시 형태로 관리하며 교사 테이블·GitHub·계정 목록에 저장하거나 표시하지 않습니다.

이름·연락처를 받지 않아도 계정 식별자와 인증 서비스의 접속 기록 등은 남을 수 있으므로, 개인정보를 전혀 처리하지 않는 서비스라고 안내하지 않습니다. 아이디에는 실명이나 이메일을 넣지 말고, 계정 전달·보관·삭제 방법을 운영 안내에 명시하세요. 기존에 생성된 실제 이메일 계정은 이 변경으로 자동 삭제되지 않습니다.

## 운영 확인

- 교사·학생이 교사 계정 발급 API를 호출하면 거절되어야 합니다.
- 관리자는 교사 아이디 목록과 비밀번호 재설정만 사용하며, 별도 담당 학급이 없으면 학생 응답을 조회하지 못합니다.
- 발급한 교사는 자기 학급만 관리하고 다른 교사의 학급을 조회하지 못해야 합니다.
- 공개 회원가입은 차단되고 관리자의 계정 발급은 가능해야 합니다.
