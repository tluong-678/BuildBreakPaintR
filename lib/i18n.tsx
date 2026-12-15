"use client";
import { useCallback, useEffect, useState } from "react";

export type Lang = "en" | "vi" | "zh";
const KEY = "bbp-lang";

const en = {
  eyebrow: "YOUR WORLD. YOUR RULES.",
  desc: "Welcome to Build, Break, Paint! You can build, break and paint there!",
  play: "▶ Play", multiplayer: "Multiplayer", login: "Log in", logout: "Log out",
  hi: "Hi,", hint: "Sign in or create an account to start playing.",
  welcome: "Welcome back", create: "Create account",
  loginSub: "Log in to continue your world.", registerSub: "Choose a username and password.",
  username: "Username", password: "Password", confirm: "Confirm password",
  wait: "Please wait...", register: "Register", google: "Continue with Google",
  newHere: "New here?", haveAccount: "Already have an account?",
  pwMismatch: "Passwords do not match.",
  googleErr: "Google sign-in could not be completed. Check Supabase Google provider settings.",
  back: "← Build, Break, Paint!", gameHint: "Move: WASD / arrows · Jump: Space · Keys 1/2/3 switch tool · Ctrl+Z undo",
  menu: "☰ Menu", build: "BUILD", break: "BREAK", paint: "PAINT", color: "Color",
  undo: "↶ Undo", redo: "↷ Redo", blocks: "Blocks",
  gameMenu: "Game menu", save: "Save", load: "Load", reset: "Reset",
  exportW: "Export world (.json)", importW: "Import world (.json)",
  cameraBtn: "Camera setting", cont: "Continue", title: "Title", language: "Language",
  saveWorld: "Save world", saveName: "Save name", loadWorld: "Load world",
  loadBackup: "Load device backup", noSaves: "No cloud saves found.", del: "Delete",
  fov: "Field of view", cameraHelp: "Camera zoom and rotation: drag and scroll on the 3D scene.",
  saved: "Saved", autosaved: "Auto-saved", deviceSaved: "Saved on this device",
  cloudFail: "Cloud save unavailable - saved on this device",
  backupSaved: "Backup saved on this device", loaded: "World loaded",
  imported: "World imported", limit: "Block limit reached (10,000).",
  resetConfirm: "Reset this world?", noBackup: "No device backup found.",
  badBackup: "Device backup is invalid.", backupLoaded: "Device backup loaded",
  badWorld: "Invalid world file or block limit exceeded.", badBlocks: "World file contains invalid blocks.",
};
type Dict = typeof en;
export type TKey = keyof Dict;

const vi: Dict = {
  eyebrow: "THẾ GIỚI CỦA BẠN. LUẬT CỦA BẠN.",
  desc: "Chào mừng đến với Build, Break, Paint! Bạn có thể xây, phá và sơn ở đây!",
  play: "▶ Chơi", multiplayer: "Nhiều người chơi", login: "Đăng nhập", logout: "Đăng xuất",
  hi: "Xin chào,", hint: "Đăng nhập hoặc tạo tài khoản để bắt đầu chơi.",
  welcome: "Chào mừng trở lại", create: "Tạo tài khoản",
  loginSub: "Đăng nhập để tiếp tục thế giới của bạn.", registerSub: "Chọn tên đăng nhập và mật khẩu.",
  username: "Tên đăng nhập", password: "Mật khẩu", confirm: "Xác nhận mật khẩu",
  wait: "Vui lòng chờ...", register: "Đăng ký", google: "Tiếp tục với Google",
  newHere: "Bạn mới đến?", haveAccount: "Đã có tài khoản?",
  pwMismatch: "Mật khẩu không khớp.",
  googleErr: "Không thể đăng nhập bằng Google. Hãy kiểm tra cài đặt Google trong Supabase.",
  back: "← Build, Break, Paint!", gameHint: "Di chuyển: WASD / mũi tên · Nhảy: Space · Phím 1/2/3 đổi công cụ · Ctrl+Z hoàn tác",
  menu: "☰ Menu", build: "XÂY", break: "PHÁ", paint: "SƠN", color: "Màu",
  undo: "↶ Hoàn tác", redo: "↷ Làm lại", blocks: "Khối",
  gameMenu: "Menu trò chơi", save: "Lưu", load: "Tải", reset: "Đặt lại",
  exportW: "Xuất thế giới (.json)", importW: "Nhập thế giới (.json)",
  cameraBtn: "Cài đặt camera", cont: "Tiếp tục", title: "Màn hình chính", language: "Ngôn ngữ",
  saveWorld: "Lưu thế giới", saveName: "Tên bản lưu", loadWorld: "Tải thế giới",
  loadBackup: "Tải bản sao lưu trên máy", noSaves: "Không có bản lưu đám mây.", del: "Xóa",
  fov: "Góc nhìn", cameraHelp: "Thu phóng và xoay camera: kéo và cuộn chuột trên cảnh 3D.",
  saved: "Đã lưu", autosaved: "Đã tự động lưu", deviceSaved: "Đã lưu trên thiết bị này",
  cloudFail: "Không lưu được lên đám mây - đã lưu trên thiết bị này",
  backupSaved: "Đã lưu bản sao lưu trên thiết bị", loaded: "Đã tải thế giới",
  imported: "Đã nhập thế giới", limit: "Đã đạt giới hạn khối (10.000).",
  resetConfirm: "Đặt lại thế giới này?", noBackup: "Không tìm thấy bản sao lưu trên máy.",
  badBackup: "Bản sao lưu không hợp lệ.", backupLoaded: "Đã tải bản sao lưu trên máy",
  badWorld: "Tệp thế giới không hợp lệ hoặc vượt giới hạn khối.", badBlocks: "Tệp thế giới chứa khối không hợp lệ.",
};

const zh: Dict = {
  eyebrow: "你的世界,你做主。",
  desc: "欢迎来到 Build, Break, Paint!在这里你可以建造、破坏和上色!",
  play: "▶ 开始", multiplayer: "多人游戏", login: "登录", logout: "退出登录",
  hi: "你好,", hint: "登录或创建账号即可开始游戏。",
  welcome: "欢迎回来", create: "创建账号",
  loginSub: "登录以继续你的世界。", registerSub: "请设置用户名和密码。",
  username: "用户名", password: "密码", confirm: "确认密码",
  wait: "请稍候...", register: "注册", google: "使用 Google 继续",
  newHere: "新用户?", haveAccount: "已有账号?",
  pwMismatch: "两次密码不一致。",
  googleErr: "Google 登录失败,请检查 Supabase 的 Google 设置。",
  back: "← Build, Break, Paint!", gameHint: "移动:WASD / 方向键 · 跳跃:空格 · 按 1/2/3 切换工具 · Ctrl+Z 撤销",
  menu: "☰ 菜单", build: "建造", break: "破坏", paint: "上色", color: "颜色",
  undo: "↶ 撤销", redo: "↷ 重做", blocks: "方块",
  gameMenu: "游戏菜单", save: "保存", load: "读取", reset: "重置",
  exportW: "导出世界 (.json)", importW: "导入世界 (.json)",
  cameraBtn: "相机设置", cont: "继续", title: "标题", language: "语言",
  saveWorld: "保存世界", saveName: "存档名称", loadWorld: "读取世界",
  loadBackup: "读取本机备份", noSaves: "没有云端存档。", del: "删除",
  fov: "视野", cameraHelp: "相机缩放与旋转:在 3D 场景中拖动和滚动。",
  saved: "已保存", autosaved: "已自动保存", deviceSaved: "已保存到本设备",
  cloudFail: "云端保存不可用 - 已保存到本设备",
  backupSaved: "备份已保存到本设备", loaded: "世界已读取",
  imported: "世界已导入", limit: "已达到方块上限 (10,000)。",
  resetConfirm: "重置这个世界?", noBackup: "未找到本机备份。",
  badBackup: "本机备份无效。", backupLoaded: "已读取本机备份",
  badWorld: "世界文件无效或超过方块上限。", badBlocks: "世界文件包含无效方块。",
};

const dict: Record<Lang, Dict> = { en, vi, zh };
export const LANGS: Array<{ value: Lang; label: string }> = [
  { value: "en", label: "English" }, { value: "vi", label: "Tiếng Việt" }, { value: "zh", label: "中文" }
];

export function useLang() {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    try {
      const s = localStorage.getItem(KEY);
      if (s === "en" || s === "vi" || s === "zh") setLangState(s);
    } catch {}
  }, []);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch {}
  }, []);
  const t = useCallback((k: TKey) => dict[lang][k], [lang]);
  return { lang, setLang, t };
  }
