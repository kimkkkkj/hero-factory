import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { authApi, generationApi, notificationApi, saveBlob } from "../../api";
import { MODE_LABEL, shareUrl } from "../../utils/format";
import { roleLabel, useAuth } from "../../store/auth";
import { toast } from "../../store/ui";
import useFocusTrap from "../../hooks/useFocusTrap";
import AvatarFace from "../../components/Avatar";
import StudioSide from "../../features/create/StudioSide";
import WorkThumb from "../../features/create/WorkThumb";
import { ago, sketchTitle } from "../../features/create/workItem";
import {
  STYLES,
  readGenDefaults,
  saveGenDefaults,
} from "../../features/create/constants";
import "../../features/create/studio.css";
import "../create/work.css";
import "./mypage.css";

// 공유 중인 결과를 찾으려고 한 번에 가져오는 개수(서버 한도)
const FETCH = 60;
// 알림 상자에 처음 보이는 개수(나머지는 '더 보기'로 펼친다)
const NOTES_SHOWN = 5;

const fmtDay = (s) => {
  if (!s) return "-";
  const d = new Date(s);
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
};

/** '2026. 12. 6. 오후 3:12' */
const fmtDateTime = (s) => {
  const d = new Date(s);
  const h = d.getHours();
  return `${fmtDay(s)} ${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// 프로필 사진으로 받는 파일
const PHOTO_TYPES = "image/png,image/jpeg,image/webp";
const PHOTO_MAX = 5 * 1024 * 1024;

/**
 * 프로필 사진: 원을 누르면 작은 메뉴(사진 고르기 · 기본 이미지로).
 * 사진이 없으면 바로 파일 고르기. 데모 계정은 바꿀 수 없어 그냥 원만 보인다.
 */
function ProfilePhoto({ user, locked }) {
  const patchUser = useAuth((s) => s.patchUser);
  const fileRef = useRef(null);
  const boxRef = useRef(null);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!menu) return undefined;
    const close = (e) => {
      if (!boxRef.current?.contains(e.target)) setMenu(false);
    };
    const esc = (e) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const pick = () => {
    setMenu(false);
    fileRef.current?.click();
  };

  const upload = async (file) => {
    if (!file) return;
    if (!PHOTO_TYPES.split(",").includes(file.type)) {
      toast("PNG, JPG, WebP 사진만 올릴 수 있습니다.", "error");
      return;
    }
    if (file.size > PHOTO_MAX) {
      toast("5MB 이하의 사진을 올려 주세요.", "error");
      return;
    }
    setBusy(true);
    try {
      const u = await authApi.uploadAvatar(file);
      patchUser({ avatar: u.avatar });
      toast("프로필 사진을 바꿨어요.");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setMenu(false);
    setBusy(true);
    try {
      await authApi.removeAvatar();
      patchUser({ avatar: null });
      toast("기본 이미지로 바꿨어요.");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (locked) {
    return (
      <span className="mp-avatar" aria-hidden>
        <AvatarFace user={user} />
      </span>
    );
  }
  return (
    <div className="mp-photo" ref={boxRef}>
      <button
        type="button"
        className={`mp-avatar is-btn ${busy ? "is-busy" : ""}`}
        aria-label="프로필 사진 바꾸기"
        aria-haspopup={user.avatar ? "menu" : undefined}
        aria-expanded={user.avatar ? menu : undefined}
        disabled={busy}
        onClick={() => (user.avatar ? setMenu((v) => !v) : pick())}
      >
        <AvatarFace user={user} />
        <span className="mp-photo-badge" aria-hidden>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.2-2h6.6l1.2 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
            <circle cx="12" cy="13" r="3.2" />
          </svg>
        </span>
      </button>
      {menu && (
        <div className="mp-photo-menu" role="menu">
          <button type="button" role="menuitem" onClick={pick}>
            사진 고르기
          </button>
          <button type="button" role="menuitem" onClick={remove}>
            기본 이미지로
          </button>
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept={PHOTO_TYPES}
        hidden
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/** 자정까지 남은 시간: '5시간 12분' */
function untilMidnight() {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const m = Math.ceil((next - now) / 60000);
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}시간 ${m % 60}분` : `${m}분`;
}

function Chevron() {
  return (
    <svg
      className="mp-chev"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m9.5 6 6 6-6 6" />
    </svg>
  );
}

/** 상자 안 한 줄: 이름 | 값 (| ›). 누를 수 있으면 단추, 아니면 그냥 줄 */
function Item({ label, value, onClick, to, dim }) {
  const inner = (
    <>
      <span className="mp-item-key">{label}</span>
      <span className={`mp-item-val ${dim ? "is-dim" : ""}`}>{value}</span>
      {(onClick || to) && <Chevron />}
    </>
  );
  if (to)
    return (
      <Link to={to} className="mp-item is-btn">
        {inner}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" className="mp-item is-btn" onClick={onClick}>
        {inner}
      </button>
    );
  return <div className="mp-item">{inner}</div>;
}

/** 가운데 창: 제목 · 입력칸 · 아래 반반 단추(취소 | 확인) */
function Dialog({
  title,
  desc,
  children,
  error,
  busy,
  okLabel = "확인",
  danger,
  onCancel,
  onSubmit,
}) {
  const ref = useRef(null);
  useFocusTrap(true, ref, busy ? undefined : onCancel);
  const host = document.querySelector(".studio");
  if (!host) return null;
  return createPortal(
    <div
      className="cd-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}
    >
      <form
        ref={ref}
        className="mp-dlg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mp-dlg-title"
        onSubmit={onSubmit}
      >
        <div className="mp-dlg-body">
          <h2 id="mp-dlg-title">{title}</h2>
          {desc && <p className="mp-dlg-desc">{desc}</p>}
          <div className="mp-dlg-fields">{children}</div>
          {error && <p className="mp-dlg-err">{error}</p>}
        </div>
        <div className="mp-dlg-btns">
          <button type="button" onClick={onCancel} disabled={busy}>
            취소
          </button>
          <button
            type="submit"
            className={danger ? "is-danger" : "is-ok"}
            disabled={busy}
          >
            {okLabel}
          </button>
        </div>
      </form>
    </div>,
    host,
  );
}

function NicknameDialog({ user, onClose }) {
  const patchUser = useAuth((s) => s.patchUser);
  const [value, setValue] = useState(user.nickname);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const name = value.trim();
    if (name === user.nickname) return onClose();
    if (name.length < 2 || name.length > 12)
      return setError("닉네임은 2~12자로 입력해 주세요.");
    setBusy(true);
    try {
      const u = await authApi.rename(name);
      patchUser({ nickname: u.nickname });
      toast("닉네임을 바꿨어요.");
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Dialog
      title="닉네임 변경"
      desc="2~12자로, 다른 회원과 겹치지 않게 정해 주세요."
      error={error}
      busy={busy}
      onCancel={onClose}
      onSubmit={submit}
    >
      <input
        className="mp-input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={12}
        data-autofocus
        aria-label="새 닉네임"
      />
    </Dialog>
  );
}

function PasswordDialog({ onClose }) {
  const [form, setForm] = useState({ current: "", next: "", again: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (!form.current) return setError("지금 비밀번호를 입력해 주세요.");
    if (
      form.next.length < 8 ||
      !/[A-Za-z]/.test(form.next) ||
      !/\d/.test(form.next)
    )
      return setError(
        "새 비밀번호는 영문과 숫자를 함께 써서 8자 이상으로 입력해 주세요.",
      );
    if (form.next !== form.again) return setError("새 비밀번호가 서로 달라요.");
    setBusy(true);
    try {
      await authApi.changePassword(form.current, form.next);
      toast("비밀번호를 바꿨어요.");
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Dialog
      title="비밀번호 변경"
      desc="영문과 숫자를 함께 써서 8자 이상으로 만들어 주세요."
      error={error}
      busy={busy}
      okLabel="변경"
      onCancel={onClose}
      onSubmit={submit}
    >
      <input
        className="mp-input"
        type="password"
        placeholder="현재 비밀번호"
        value={form.current}
        onChange={set("current")}
        autoComplete="current-password"
        data-autofocus
      />
      <input
        className="mp-input"
        type="password"
        placeholder="새 비밀번호"
        value={form.next}
        onChange={set("next")}
        autoComplete="new-password"
      />
      <input
        className="mp-input"
        type="password"
        placeholder="새 비밀번호 확인"
        value={form.again}
        onChange={set("again")}
        autoComplete="new-password"
      />
    </Dialog>
  );
}

function WithdrawDialog({ count, onClose }) {
  const navigate = useNavigate();
  const logout = useAuth((s) => s.logout);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!password) return setError("비밀번호를 입력해 주세요.");
    setBusy(true);
    try {
      await authApi.withdraw(password);
      logout();
      navigate("/");
      toast("탈퇴했어요. 그동안 이용해 주셔서 고마워요.");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Dialog
      title="회원 탈퇴"
      desc={`만든 리소스${count ? ` ${count}개` : ""}와 공유 링크가 모두 지워지고, 되돌릴 수 없어요. 계속하려면 비밀번호를 입력해 주세요.`}
      error={error}
      busy={busy}
      okLabel="탈퇴"
      danger
      onCancel={onClose}
      onSubmit={submit}
    >
      <input
        className="mp-input"
        type="password"
        placeholder="비밀번호"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        data-autofocus
      />
    </Dialog>
  );
}

/** 켜기 · 끄기 스위치 한 줄 */
function ToggleRow({ label, desc, on, disabled, onChange }) {
  return (
    <label className={`mp-item mp-toggle-row ${disabled ? "is-disabled" : ""}`}>
      <span className="mp-item-key is-plain">{label}</span>
      <span className="mp-item-val is-sub">{desc}</span>
      <input
        type="checkbox"
        className="mp-toggle"
        role="switch"
        checked={on}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

/** 기본 그림체 고르기: 누르면 바로 저장하고 닫는다 */
function StyleDialog({ value, onPick, onClose }) {
  const ref = useRef(null);
  useFocusTrap(true, ref, onClose);
  const host = document.querySelector(".studio");
  if (!host) return null;
  return createPortal(
    <div
      className="cd-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="mp-dlg mp-pick"
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mp-pick-title"
      >
        <div className="mp-dlg-body">
          <h2 id="mp-pick-title">기본 그림체</h2>
          <p className="mp-dlg-desc">생성 화면을 열면 이 그림체로 시작해요.</p>
        </div>
        <div className="mp-pick-list" role="radiogroup">
          {STYLES.map((s) => (
            <button
              key={s.key || "base"}
              type="button"
              role="radio"
              aria-checked={value === s.key}
              className={`mp-pick-opt ${value === s.key ? "is-on" : ""}`}
              onClick={() => onPick(s.key)}
              data-autofocus={value === s.key || undefined}
            >
              <span className="mp-pick-txt">
                <b>{s.label}</b>
                <small>{s.desc}</small>
              </span>
              {value === s.key && (
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="m5.5 12.5 4 4 9-9" />
                </svg>
              )}
            </button>
          ))}
        </div>
        <div className="mp-dlg-btns is-one">
          <button type="button" onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    </div>,
    host,
  );
}

/** 기본 강도: 슬라이더 하나 */
function LevelDialog({ value, onSave, onClose }) {
  const [v, setV] = useState(value);
  return (
    <Dialog
      title="기본 강도"
      desc="생성 화면을 열면 이 값으로 시작해요."
      okLabel="저장"
      onCancel={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        onSave(v);
      }}
    >
      <div className="mp-level">
        <strong>{v}</strong>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={v}
          onChange={(e) => setV(Number(e.target.value))}
          aria-label="기본 강도"
          data-autofocus
        />
        <span className="mp-level-ends">
          <span>약하게</span>
          <span>세게</span>
        </span>
      </div>
    </Dialog>
  );
}

/** 라이트 · 다크 두 칸 고르기 */
function ThemeSwitch({ theme, onChange }) {
  return (
    <div className="mp-switch" role="radiogroup" aria-label="화면 테마">
      {[
        ["light", "라이트"],
        ["dark", "다크"],
      ].map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={theme === k}
          className={theme === k ? "is-on" : ""}
          onClick={() => onChange(k)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/**
 * 마이페이지: 카카오 계정 화면 꼴.
 * 가운데 큰 프로필 아래로 흰 상자(기본 정보 · 이용 정보 · 공유 중인 링크 · 설정)를 쌓고,
 * 상자 안은 '이름 | 값 ›' 줄이다. 바꿀 수 있는 줄을 누르면 가운데 창이 뜬다.
 */
export default function MyPage() {
  const navigate = useNavigate();
  const patchUser = useAuth((s) => s.patchUser);
  const user = useAuth((s) => s.user);
  const refresh = useAuth((s) => s.refresh);
  const logout = useAuth((s) => s.logout);
  const [theme, setTheme] = useState(() =>
    localStorage.getItem("hf-theme") === "light" ? "light" : "dark",
  );
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("hf-left-collapsed") === "1",
  );
  const [list, setList] = useState(null);
  const [editing, setEditing] = useState(null);
  const [notes, setNotes] = useState(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [gen, setGen] = useState(readGenDefaults);

  const loadNotes = useCallback(() => {
    notificationApi
      .list()
      .then((d) => setNotes({ items: d?.items ?? [], unread: d?.unread ?? 0 }))
      .catch(() => setNotes({ items: [], unread: 0 }));
  }, []);

  useEffect(() => {
    refresh();
    generationApi
      .list({ mode: "ALL", page: 0, size: FETCH })
      .then(setList)
      .catch(() => setList({ items: [], totalElements: 0 }));
    loadNotes();
    // 종(왼쪽 아래)에서 읽음 처리하면 여기도 다시 불러온다
    window.addEventListener("hf:notify", loadNotes);
    return () => window.removeEventListener("hf:notify", loadNotes);
  }, [refresh, loadNotes]);

  const exportAll = async () => {
    setExporting(true);
    try {
      const res = await generationApi.exportAll();
      saveBlob(res.data, "herofactory-resources.zip");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setExporting(false);
    }
  };
  const shareOffAll = async () => {
    for (const g of shared) await shareOff(g, true);
    toast("공유를 모두 껐어요.");
  };

  const readAll = async () => {
    try {
      await notificationApi.readAll();
      window.dispatchEvent(new Event("hf:notify"));
    } catch (e) {
      toast(e.message, "error");
    }
  };
  const openNote = async (n) => {
    if (!n.read) {
      await notificationApi.read(n.id).catch(() => {});
      window.dispatchEvent(new Event("hf:notify"));
    }
    if (n.link) navigate(n.link);
  };

  const setNotify = async (patch) => {
    // 바로 바뀐 것처럼 보이고, 실패하면 되돌린다
    const before = {
      notifyDone: user.notifyDone,
      notifyFailed: user.notifyFailed,
    };
    patchUser({
      ...("done" in patch && { notifyDone: patch.done }),
      ...("failed" in patch && { notifyFailed: patch.failed }),
    });
    try {
      await authApi.notifyPrefs(patch);
    } catch (e) {
      patchUser(before);
      toast(e.message, "error");
    }
  };
  const saveGen = (next) => {
    saveGenDefaults(next);
    setGen(readGenDefaults());
    setEditing(null);
    toast("기본 설정을 바꿨어요.");
  };

  const setThemeTo = (next) => {
    localStorage.setItem("hf-theme", next);
    setTheme(next);
  };
  const toggleLeft = () =>
    setCollapsed((v) => {
      localStorage.setItem("hf-left-collapsed", v ? "0" : "1");
      return !v;
    });
  const copy = async (g) => {
    try {
      await navigator.clipboard.writeText(shareUrl(g.shareToken));
      toast("링크를 복사했어요.");
    } catch {
      toast("복사하지 못했어요.", "error");
    }
  };
  const shareOff = async (g, quiet) => {
    try {
      await generationApi.share(g.id, false);
      setList((l) => ({
        ...l,
        items: l.items.map((x) =>
          x.id === g.id ? { ...x, isPublic: false } : x,
        ),
      }));
      if (!quiet) toast("공유를 껐어요.");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const shared = (list?.items ?? []).filter((g) => g.isPublic && g.shareToken);
  const usage = user?.usage;
  const locked = !!user?.demo;

  return (
    <div
      className={`studio ps-contrast wk-studio ${collapsed ? "is-left-collapsed" : ""} ${theme === "light" ? "is-light" : ""}`}
    >
      <StudioSide
        place="my"
        mode={null}
        onModeChange={(m) => navigate(`/create?mode=${m}`)}
        busy={false}
        collapsed={collapsed}
        onToggle={toggleLeft}
        theme={theme}
        onToggleTheme={() => setThemeTo(theme === "dark" ? "light" : "dark")}
      />

      <main className="mp-main">
        {!user ? (
          <p className="mp-loading">불러오는 중이에요…</p>
        ) : (
          <div className="mp-col">
            {/* 프로필 */}
            <header className="mp-profile">
              <ProfilePhoto user={user} locked={locked} />
              <h1>{user.nickname}</h1>
              <p>{user.email}</p>
            </header>

            <section className="mp-box">
              <h2>기본 정보</h2>
              <Item
                label="닉네임"
                value={user.nickname}
                onClick={locked ? undefined : () => setEditing("nickname")}
              />
              <Item label="이메일" value={user.email} />
              <Item
                label="비밀번호"
                value="••••••••"
                dim
                onClick={locked ? undefined : () => setEditing("password")}
              />
              <Item
                label="회원 구분"
                value={user.demo ? "데모 계정" : roleLabel(user)}
              />
              <Item label="가입일" value={fmtDay(user.createdAt)} />
              {user.lastLoginAt && (
                <Item
                  label="최근 로그인"
                  value={
                    <>
                      {fmtDateTime(user.lastLoginAt)}
                      {user.prevLoginAt && (
                        <span className="mp-sub">
                          그 전 {fmtDateTime(user.prevLoginAt)}
                        </span>
                      )}
                    </>
                  }
                />
              )}
              {locked && (
                <p className="mp-box-note">
                  데모 계정은 모두가 함께 써서 닉네임과 비밀번호를 바꿀 수
                  없어요.
                </p>
              )}
            </section>

            {usage && (
              <section className="mp-box">
                <h2>이용 정보</h2>
                <Item
                  label="오늘 남은 생성"
                  value={
                    usage.unlimited
                      ? "무제한"
                      : `${usage.remaining}회 / ${usage.limit}회`
                  }
                />
                <Item label="오늘 쓴 생성" value={`${usage.used}회`} />
                {!usage.unlimited && (
                  <Item label="하루 한도" value={`${usage.limit}회`} />
                )}
                {!usage.unlimited && (
                  <Item
                    label="다시 채워지는 때"
                    value={`자정 (${untilMidnight()} 뒤)`}
                  />
                )}
                <Item
                  label="만든 리소스"
                  value={list ? `${list.totalElements ?? 0}개` : ""}
                  to="/create/history"
                />
                {list?.items[0] && (
                  <Item
                    label="마지막으로 만든 때"
                    value={ago(list.items[0].createdAt)}
                  />
                )}
                <p className="mp-box-note">실패한 생성은 횟수에서 빠져요.</p>
              </section>
            )}

            <section className="mp-box">
              <div className="mp-box-head">
                <h2>공유 중인 링크</h2>
                {shared.length > 1 && (
                  <button
                    type="button"
                    className="mp-text-btn is-dim"
                    onClick={shareOffAll}
                  >
                    모두 끄기
                  </button>
                )}
              </div>
              {list && shared.length === 0 && (
                <p className="mp-box-empty">공유 중인 결과가 없어요.</p>
              )}
              {shared.map((g) => (
                <div key={g.id} className="mp-item mp-share">
                  <span className="wk-thumb mp-share-thumb">
                    <WorkThumb g={g} />
                  </span>
                  <span className="mp-share-txt">
                    <b>{g.prompt || sketchTitle(g, false)}</b>
                    <small>
                      {MODE_LABEL[g.mode]} · {fmtDay(g.createdAt)}
                    </small>
                  </span>
                  <button
                    type="button"
                    className="mp-text-btn"
                    onClick={() => copy(g)}
                  >
                    링크 복사
                  </button>
                  <button
                    type="button"
                    className="mp-text-btn is-dim"
                    onClick={() => shareOff(g)}
                  >
                    공유 끄기
                  </button>
                </div>
              ))}
            </section>

            <section className="mp-box">
              <h2>내 데이터</h2>
              <button
                type="button"
                className="mp-item is-btn"
                onClick={exportAll}
                disabled={exporting || !list?.totalElements}
              >
                <span className="mp-item-key is-plain">리소스 모두 받기</span>
                <span className="mp-item-val is-sub">
                  {exporting ? "묶는 중…" : "PNG 묶음 (ZIP)"}
                </span>
                <Chevron />
              </button>
              <p className="mp-box-note">
                완성된 결과 이미지를 한 파일로 받아요. 탈퇴하기 전에 받아 두면
                좋아요.
              </p>
            </section>

            <section className="mp-box">
              <div className="mp-box-head">
                <h2>
                  알림
                  {notes?.unread > 0 && (
                    <span className="mp-count">{notes.unread}</span>
                  )}
                </h2>
                {notes?.unread > 0 && (
                  <button
                    type="button"
                    className="mp-text-btn is-dim"
                    onClick={readAll}
                  >
                    모두 읽음
                  </button>
                )}
              </div>
              <ToggleRow
                label="완성 알림"
                desc="결과가 다 만들어지면"
                on={user.notifyDone}
                disabled={locked}
                onChange={(v) => setNotify({ done: v })}
              />
              <ToggleRow
                label="실패 알림"
                desc="만들지 못했을 때"
                on={user.notifyFailed}
                disabled={locked}
                onChange={(v) => setNotify({ failed: v })}
              />
              <h3 className="mp-subhead">받은 알림</h3>
              {notes && notes.items.length === 0 && (
                <p className="mp-box-empty">
                  아직 받은 알림이 없어요. 결과가 다 만들어지거나 실패하면
                  여기와 왼쪽 아래 종에서 알려 드려요.
                </p>
              )}
              {notes?.items.length > 0 && (
                <ul className="mp-notes">
                  {(notesOpen
                    ? notes.items
                    : notes.items.slice(0, NOTES_SHOWN)
                  ).map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        className={`mp-item is-btn mp-note-row ${n.read ? "" : "is-unread"} ${n.type === "GENERATION_FAILED" ? "is-fail" : ""}`}
                        onClick={() => openNote(n)}
                      >
                        <span
                          className="mp-note-dot"
                          aria-label={n.read ? undefined : "읽지 않음"}
                        />
                        <span className="mp-note-msg">{n.message}</span>
                        <span className="mp-note-time">{ago(n.createdAt)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {notes?.items.length > NOTES_SHOWN && (
                <button
                  type="button"
                  className="mp-more"
                  onClick={() => setNotesOpen((v) => !v)}
                  aria-expanded={notesOpen}
                >
                  {notesOpen
                    ? "접기"
                    : `${notes.items.length - NOTES_SHOWN}개 더 보기`}
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                    style={{
                      transform: notesOpen ? "rotate(180deg)" : undefined,
                    }}
                  >
                    <path d="m6 9.5 6 6 6-6" />
                  </svg>
                </button>
              )}
            </section>

            <section className="mp-box">
              <h2>설정</h2>
              <div className="mp-item">
                <span className="mp-item-key">화면 테마</span>
                <span className="mp-item-val" />
                <ThemeSwitch theme={theme} onChange={setThemeTo} />
              </div>
              <Item
                label="기본 그림체"
                value={STYLES.find((s) => s.key === gen.style)?.label ?? "기본"}
                onClick={() => setEditing("style")}
              />
              <Item
                label="기본 강도"
                value={gen.level}
                onClick={() => setEditing("level")}
              />
              <p className="mp-box-note">
                기본 그림체와 강도는 이 브라우저에만 저장돼요.
              </p>
            </section>

            <section className="mp-box">
              <h2>계정 관리</h2>
              <button
                type="button"
                className="mp-item is-btn"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
              >
                <span className="mp-item-key is-plain">로그아웃</span>
                <span className="mp-item-val" />
                <Chevron />
              </button>
              {!locked && user.role !== "ADMIN" && (
                <button
                  type="button"
                  className="mp-item is-btn"
                  onClick={() => setEditing("withdraw")}
                >
                  <span className="mp-item-key is-plain">회원 탈퇴</span>
                  <span className="mp-item-val" />
                  <Chevron />
                </button>
              )}
            </section>
          </div>
        )}
      </main>

      {editing === "nickname" && (
        <NicknameDialog user={user} onClose={() => setEditing(null)} />
      )}
      {editing === "password" && (
        <PasswordDialog onClose={() => setEditing(null)} />
      )}
      {editing === "style" && (
        <StyleDialog
          value={gen.style}
          onPick={(k) => saveGen({ style: k })}
          onClose={() => setEditing(null)}
        />
      )}
      {editing === "level" && (
        <LevelDialog
          value={gen.level}
          onSave={(v) => saveGen({ level: v })}
          onClose={() => setEditing(null)}
        />
      )}
      {editing === "withdraw" && (
        <WithdrawDialog
          count={list?.totalElements ?? 0}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
