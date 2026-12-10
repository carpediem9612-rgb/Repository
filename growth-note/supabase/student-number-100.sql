begin;
alter table public.students drop constraint if exists students_number_check;
alter table public.students add constraint students_number_check check(number between 1 and 100);
commit;
