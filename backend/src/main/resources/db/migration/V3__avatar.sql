-- 마이페이지: 프로필 사진(저장소 기준 상대 경로). 없으면 닉네임 첫 글자 원을 보여 준다
ALTER TABLE users ADD COLUMN avatar_path VARCHAR(200) NULL;
