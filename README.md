# Codex CLI 中文启动器

`codex-zh` 是面向 Windows 的非官方 Codex CLI 简体中文启动器。它从 `PATH` 查找已安装的官方 Codex，翻译欢迎页、常用菜单、权限提示和底栏等界面文字。

## 安装与启动

- Windows，推荐使用 Windows Terminal 的 PowerShell 标签页。
- Node.js 22 或更新版本。
- 已安装官方 Codex CLI，并能在 PowerShell 中运行 `codex --version`。 [官方安装说明](https://learn.chatgpt.com/docs/cli#getting-started)

通过 GitHub 仓库的 **Code** 菜单克隆源码，或下载 ZIP 后解压。在项目目录运行以下命令：

```powershell
npm.cmd ci
.\codex-zh.ps1 doctor
.\codex-zh.ps1
```

`doctor` 会显示找到的官方 Codex 路径、版本、当前语言和验证状态。在 Codex 的登录界面按提示完成登录，即可开始使用。

要在其他项目中使用，在启动器目录运行 `$codexZh = (Resolve-Path .\codex-zh.ps1).Path`。随后在同一个 PowerShell 窗口切换到要工作的目录，运行 `& $codexZh`。Codex 会在该目录启动。

## 语言切换

```powershell
.\codex-zh.ps1 --lang en
.\codex-zh.ps1 --lang zh-CN
```

默认使用简体中文。会话中按 **Ctrl + ]** 切换语言，后续界面重绘使用所选语言。`F8` 交给 Codex 处理，在支持语音的会话里用于打开或关闭语音。语言选择保存在 `%LOCALAPPDATA%\codex-zh\settings.json`。运行 `.\codex-zh.ps1 -- doctor` 可调用官方诊断。

## 兼容性

已在 Windows 上验证官方 Codex CLI `0.172.0`。启动器支持独立 `codex.exe` 和 Windows npm 安装。升级 Codex 后可以运行 `doctor` 查看版本验证状态。尚未识别的界面文案会显示原文。

## 开发验证

```powershell
npm.cmd test
npm.cmd run test:windows
```

普通测试校验翻译、转义序列和输入透传。Windows 测试在临时 Codex 配置中启动官方 CLI，使用合成登录信息并把模型端点指向本机回环，方便在新版本上复测终端行为。

## 许可证

本项目采用 MIT 许可证，版权归 jia 所有。 [LICENSE](LICENSE)

伪终端包装方式参考了 [taekchef/codex-code-zh-cn](https://github.com/taekchef/codex-code-zh-cn)。
