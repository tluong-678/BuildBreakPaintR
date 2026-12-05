"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Lang = "en" | "vi" | "zh";
export const LANGS: Array<{ code: Lang; label: string }> = [
  { code: "en", label: "English" }, { code: "vi", label: "Tiếng Việt" }, { code: "zh", label: "中文" }
];

const en = {
  title: "Build, Break,|Paint!", eyebrow: "YOUR WORLD. YOUR RULES.",
  welcome: "Welcome to Build, Break, Paint! You can build, break and paint there!",
  play: "▶ Play", multiplayer: "Multiplayer", hint: "Sign in or create an account to start playing.",
  login: "Log in", logout: "Log out", hi: "Hi, {name}", language: "Language",
  welcomeBack: "Welcome back", createAccount: "Create account", loginSub: "Log in to continue your world.", registerSub: "Choose a username and password.",
  username: "Username", password: "Password", confirmPassword: "Confirm password", wait: "Please wait...", register: "Register",
  google: "Continue with Google", newHere: "New here?", haveAccount: "Already have an account?",
  pwMismatch: "Passwords do not match.", authFailed: "Authentication failed.", regFailed: "Registration failed.", wrong: "Something went wrong.",
  googleFail: "Google sign-in could not be completed. Check Supabase Google provider settings.",
  moveHelp: "Move: WASD / arrows · Jump: Space", menu: "☰ Menu", color: "Color",
  build: "build", break: "break", paint: "paint",
  gameMenu: "Game menu", save: "Save", load: "Load", reset: "Reset", exportWorld: "Export world (.json)", importWorld: "Import world (.json)",
  cameraSetting: "Camera setting", continue: "Continue", titleLink: "Title", solo: "← Solo", back: "← Build, Break, Paint!",
  resetConfirm: "Reset this world?", saveWorld: "Save world", saveName: "Save name", loadWorld: "Load world", loadDevice: "Load device backup",
  noCloud: "No cloud saves found.", del: "Delete", fov: "Field of view: {n}°", camHelp: "Camera zoom and rotation: drag and scroll on the 3D scene.",
  myWorld: "My world", autoSave: "Auto save", exitSave: "Exit save", localBackup: "Local backup",
  cloudDown: "Cloud save unavailable - saved on this device", savedDevice: "Saved on this device", autoSaved: "Auto-saved", backupDevice: "Backup saved on this device",
  saveFailed: "Save failed", loadSavesFailed: "Could not load saves", loadFailed: "Load failed", worldLoaded: "World loaded", blockLimit: "Block limit reached ({n}).",
  saved: "Saved", noBackup: "No device backup found.", backupLoaded: "Device backup loaded", backupInvalid: "Device backup is invalid.",
  imported: "World imported", importFailed: "Import failed.", badWorldFile: "Invalid world file or block limit exceeded.", badBlocks: "World file contains invalid blocks.",
  mpTitle: "Multiplayer", room: "Room", join: "Join", roomName: "Room name", players: "Players ({n})", you: " (you)",
  worldVote: "World · vote needed", voteSave: "Vote save", voteLoad: "Vote load", noRoomSaves: "No saves in this room yet.",
  voteWants: "{name} wants to {kind} \"{what}\"", voteCounts: "Yes {y} · No {n} · {s}s", yes: "Yes", no: "No",
  kindSave: "save", kindLoad: "load", chat: "Chat", say: "Say something…", send: "Send", chatMsg: "Chat message",
  connecting: "Connecting…", online: "Online", notConfigured: "Supabase not configured",
  joined: "{name} joined.", left: "{name} left.", proposedBy: "{name} proposed to {kind} the world.", youProposed: "You proposed to {kind} the world.",
  voteBusy: "A vote is already running.", voteFailed: "Vote to {kind} failed.", worldSavedAs: "World saved: \"{what}\".", worldLoadedAs: "World loaded: \"{what}\".", player: "Player"
};
type Dict = typeof en;

const vi: Dict = {
  title: "Xây, Phá,|Tô màu!", eyebrow: "THẾ GIỚI CỦA BẠN. LUẬT CỦA BẠN.",
  welcome: "Chào mừng đến với Build, Break, Paint! Bạn có thể xây, phá và tô màu ở đây!",
  play: "▶ Chơi", multiplayer: "Nhiều người", hint: "Đăng nhập hoặc tạo tài khoản để bắt đầu chơi.",
  login: "Đăng nhập", logout: "Đăng xuất", hi: "Chào, {name}", language: "Ngôn ngữ",
  welcomeBack: "Chào mừng trở lại", createAccount: "Tạo tài khoản", loginSub: "Đăng nhập để tiếp tục thế giới của bạn.", registerSub: "Chọn tên đăng nhập và mật khẩu.",
  username: "Tên đăng nhập", password: "Mật khẩu", confirmPassword: "Nhập lại mật khẩu", wait: "Vui lòng đợi...", register: "Đăng ký",
  google: "Tiếp tục với Google", newHere: "Bạn mới?", haveAccount: "Đã có tài khoản?",
  pwMismatch: "Mật khẩu không khớp.", authFailed: "Xác thực thất bại.", regFailed: "Đăng ký thất bại.", wrong: "Đã có lỗi xảy ra.",
  googleFail: "Không thể đăng nhập bằng Google. Kiểm tra cài đặt Google trong Supabase.",
  moveHelp: "Di chuyển: WASD / mũi tên · Nhảy: Space", menu: "☰ Menu", color: "Màu",
  build: "xây", break: "phá", paint: "tô",
  gameMenu: "Menu game", save: "Lưu", load: "Tải", reset: "Đặt lại", exportWorld: "Xuất thế giới (.json)", importWorld: "Nhập thế giới (.json)",
  cameraSetting: "Cài đặt camera", continue: "Tiếp tục", titleLink: "Trang chủ", solo: "← Chơi đơn", back: "← Build, Break, Paint!",
  resetConfirm: "Đặt lại thế giới này?", saveWorld: "Lưu thế giới", saveName: "Tên bản lưu", loadWorld: "Tải thế giới", loadDevice: "Tải bản sao lưu trên máy",
  noCloud: "Chưa có bản lưu trên cloud.", del: "Xóa", fov: "Góc nhìn: {n}°", camHelp: "Zoom và xoay camera: kéo chuột và cuộn trên cảnh 3D.",
  myWorld: "Thế giới của tôi", autoSave: "Tự động lưu", exitSave: "Lưu khi thoát", localBackup: "Sao lưu trên máy",
  cloudDown: "Không lưu được lên cloud - đã lưu trên máy này", savedDevice: "Đã lưu trên máy này", autoSaved: "Đã tự động lưu", backupDevice: "Đã sao lưu trên máy này",
  saveFailed: "Lưu thất bại", loadSavesFailed: "Không tải được danh sách bản lưu", loadFailed: "Tải thất bại", worldLoaded: "Đã tải thế giới", blockLimit: "Đã đạt giới hạn khối ({n}).",
  saved: "Đã lưu", noBackup: "Không có bản sao lưu trên máy.", backupLoaded: "Đã tải bản sao lưu trên máy", backupInvalid: "Bản sao lưu trên máy không hợp lệ.",
  imported: "Đã nhập thế giới", importFailed: "Nhập thất bại.", badWorldFile: "File thế giới không hợp lệ hoặc vượt giới hạn khối.", badBlocks: "File thế giới chứa khối không hợp lệ.",
  mpTitle: "Nhiều người chơi", room: "Phòng", join: "Vào", roomName: "Tên phòng", players: "Người chơi ({n})", you: " (bạn)",
  worldVote: "Thế giới · cần bỏ phiếu", voteSave: "Bỏ phiếu lưu", voteLoad: "Bỏ phiếu tải", noRoomSaves: "Phòng này chưa có bản lưu.",
  voteWants: "{name} muốn {kind} \"{what}\"", voteCounts: "Đồng ý {y} · Không {n} · {s}s", yes: "Có", no: "Không",
  kindSave: "lưu", kindLoad: "tải", chat: "Trò chuyện", say: "Nói gì đó…", send: "Gửi", chatMsg: "Tin nhắn",
  connecting: "Đang kết nối…", online: "Trực tuyến", notConfigured: "Chưa cấu hình Supabase",
  joined: "{name} đã vào.", left: "{name} đã rời.", proposedBy: "{name} đề xuất {kind} thế giới.", youProposed: "Bạn đề xuất {kind} thế giới.",
  voteBusy: "Đang có một cuộc bỏ phiếu.", voteFailed: "Bỏ phiếu {kind} không thông qua.", worldSavedAs: "Đã lưu thế giới: \"{what}\".", worldLoadedAs: "Đã tải thế giới: \"{what}\".", player: "Người chơi"
};

const zh: Dict = {
  title: "建造、破坏、|上色！", eyebrow: "你的世界，你做主。",
  welcome: "欢迎来到 Build, Break, Paint！在这里你可以建造、破坏和上色！",
  play: "▶ 开始", multiplayer: "多人游戏", hint: "登录或注册账号后即可开始游戏。",
  login: "登录", logout: "退出", hi: "你好，{name}", language: "语言",
  welcomeBack: "欢迎回来", createAccount: "创建账号", loginSub: "登录以继续你的世界。", registerSub: "请设置用户名和密码。",
  username: "用户名", password: "密码", confirmPassword: "确认密码", wait: "请稍候...", register: "注册",
  google: "使用 Google 继续", newHere: "新用户？", haveAccount: "已有账号？",
  pwMismatch: "两次密码不一致。", authFailed: "验证失败。", regFailed: "注册失败。", wrong: "出错了。",
  googleFail: "Google 登录未能完成。请检查 Supabase 的 Google 设置。",
  moveHelp: "移动：WASD / 方向键 · 跳跃：空格", menu: "☰ 菜单", color: "颜色",
  build: "建造", break: "破坏", paint: "上色",
  gameMenu: "游戏菜单", save: "保存", load: "读取", reset: "重置", exportWorld: "导出世界 (.json)", importWorld: "导入世界 (.json)",
  cameraSetting: "镜头设置", continue: "继续", titleLink: "标题", solo: "← 单人", back: "← Build, Break, Paint!",
  resetConfirm: "重置这个世界？", saveWorld: "保存世界", saveName: "存档名称", loadWorld: "读取世界", loadDevice: "读取本机备份",
  noCloud: "没有云端存档。", del: "删除", fov: "视野：{n}°", camHelp: "镜头缩放和旋转：在 3D 场景中拖动和滚动。",
  myWorld: "我的世界", autoSave: "自动存档", exitSave: "退出存档", localBackup: "本机备份",
  cloudDown: "云端保存不可用 - 已保存到本机", savedDevice: "已保存到本机", autoSaved: "已自动保存", backupDevice: "已备份到本机",
  saveFailed: "保存失败", loadSavesFailed: "无法加载存档", loadFailed: "读取失败", worldLoaded: "世界已读取", blockLimit: "已达到方块上限（{n}）。",
  saved: "已保存", noBackup: "没有本机备份。", backupLoaded: "已读取本机备份", backupInvalid: "本机备份无效。",
  imported: "世界已导入", importFailed: "导入失败。", badWorldFile: "世界文件无效或超出方块上限。", badBlocks: "世界文件包含无效方块。",
  mpTitle: "多人游戏", room: "房间", join: "加入", roomName: "房间名", players: "玩家（{n}）", you: "（你）",
  worldVote: "世界 · 需要投票", voteSave: "投票保存", voteLoad: "投票读取", noRoomSaves: "这个房间还没有存档。",
  voteWants: "{name} 想要{kind}“{what}”", voteCounts: "同意 {y} · 反对 {n} · {s}秒", yes: "同意", no: "反对",
  kindSave: "保存", kindLoad: "读取", chat: "聊天", say: "说点什么…", send: "发送", chatMsg: "聊天消息",
  connecting: "连接中…", online: "在线", notConfigured: "未配置 Supabase",
  joined: "{name} 加入了。", left: "{name} 离开了。", proposedBy: "{name} 提议{kind}世界。", youProposed: "你提议{kind}世界。",
  voteBusy: "已有投票正在进行。", voteFailed: "{kind}投票未通过。", worldSavedAs: "世界已保存：“{what}”。", worldLoadedAs: "世界已读取：“{what}”。", player: "玩家"
};

const dicts: Record<Lang, Dict> = { en, vi, zh };
export type Key = keyof Dict;
type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (key: Key, vars?: Record<string, string | number>) => string };
const I18nContext = createContext<Ctx>({ lang: "en", setLang: () => {}, t: k => en[k] });
const STORE = "bbp-lang";

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = localStorage.getItem(STORE) as Lang | null;
    const guess = saved && dicts[saved] ? saved : navigator.language.startsWith("vi") ? "vi" : navigator.language.startsWith("zh") ? "zh" : "en";
    setLangState(guess);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = useCallback((l: Lang) => { setLangState(l); try { localStorage.setItem(STORE, l); } catch { /* ignore */ } }, []);
  const t = useCallback((key: Key, vars?: Record<string, string | number>) => {
    let s = dicts[lang][key] ?? en[key];
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  }, [lang]);
  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);

export function LangSelect({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return <select className={className} aria-label={t("language")} value={lang} onChange={e => setLang(e.target.value as Lang)}>
    {LANGS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
  </select>;
}
