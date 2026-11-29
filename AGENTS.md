# Codex 工作规范

- 本项目是面向 Windows PowerShell 的 Codex CLI 简体中文启动器。使用独立的 `codex-zh` 命令。
- `bin/` 放命令入口，`src/` 放运行逻辑，`test/` 放回归测试。
- 源码和文件名使用英文。用户说明使用中文。翻译按实际终端显示宽度校验。
- 修改后执行 `npm test`。涉及终端行为时，在 Windows TTY 中额外验证。
- `ROADMAP.md` 记录实际完成和最近验证。依赖、构建产物和本机配置不入库。
