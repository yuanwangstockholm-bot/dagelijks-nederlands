# Dagelijks Nederlands —— 每天 30 分钟荷兰语 PWA

## 部署到 GitHub Pages（约 10 分钟）
1. 在 github.com 新建一个仓库，例如 `dagelijks-nederlands`（Public）。
2. 点 "Add file → Upload files"，把这个文件夹里的所有文件（包括 icons 文件夹）拖进去，Commit。
3. Settings → Pages → Branch 选 `main` / `(root)` → Save。1–2 分钟后得到网址：
   `https://<你的用户名>.github.io/dagelijks-nederlands/`
4. iPhone 用 Safari 打开这个网址 → 分享按钮 → 「添加到主屏幕」。
5. 推荐：iPhone 设置 → 辅助功能 → 朗读内容 → 声音 → 荷兰语，下载 Xander / Ellen 增强版。

## 文件说明
- `data.js` 课程内容（目前第 1–2 周，各 60 词 + 3 段对话）。新增一周照格式复制即可。
- `app.js` 应用逻辑；`style.css` 样式；`sw.js` 离线缓存。
- 修改内容后把 `sw.js` 里的 `dn-v1` 改成 `dn-v2`，手机上重新打开 app 两次就会更新。

## 注意
- 录音需要 https（GitHub Pages 自带）。
- 如果录音后朗读声音变小，锁屏再解锁或重开 app 即可（iOS 音频通道切换的已知问题）。
- 学习记录只存在手机上，换机前在「Instellingen」导出备份。
