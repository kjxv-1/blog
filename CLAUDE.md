# 博客仓库双端协作防呆规则（CLAUDE.md）

本仓库为 **小V博客（MkDocs + Material）** 源码库，采用 **Windows 本机** 与 **金丝笼 Linux 沙盒** 单目录串行共用模式（与 `AGENTS.md` 保持一致）：

- Windows 本机路径：`C:\Users\Administrator\Documents\GitHub\DeskBox-Workspace\repos\blog`
- 金丝笼 Linux 沙盒路径：`/workspace/code/repos/blog`

## 1. 严禁并发写与并发预览（单目录串行）

- 本仓库为双端物理共用同一目录，**严禁 Windows 侧与 Linux 沙盒侧同时修改文件**，也**严禁两边同时启动本地预览进程（`mkdocs serve`）**。
- 每次切换端（或切换 AI 工具）工作前，先确认另一端已停止预览服务并结束文件写入。

## 2. 虚拟环境严格分家（严禁进仓库）

- **Windows 外部虚拟环境**：`C:\Users\Administrator\.venvs\blog`
- **Linux 沙盒外部虚拟环境**：`/config/.venvs/blog`
- **严禁在仓库目录内创建 `.venv`、`.venv-win`、`.venv-linux`**，也**严禁提交 `site/` 构建产物或缓存文件**。
- 依赖统一通过根目录 `requirements.txt` 管理；新增依赖时只更新 `requirements.txt` 并在两端外部虚拟环境分别安装。

## 3. Git 协作与安全红线

- **动手大改前先查 `git status`**：若存在主人未提交的文章/图片草稿，先为其创建快照提交（或明确隔离，绝不混入配置提交、绝不丢弃）。
- **换 AI / 换端交接前必须 `git commit` + `git push`**，确保改动落盘且远端同步。
- **全站改样式、改主题模板或批量修改文章前**，必须先打备份 tag（如 `git tag backup-YYYYMMDD-HHMM`）或创建临时分支。
- **严禁未经主人明确确认执行**：
  - `git reset --hard`
  - `git push --force` / `git push -f`
  - 批量删除文章、图片或草稿目录
- 本仓库已配置 `core.filemode=false`、`core.autocrlf=false` 与 `.gitattributes`（文本统一 LF，二进制显式声明 `binary`），请保持该配置避免跨系统假 diff。

## 4. 本地网页预览与测试命令

### Windows 本机（含 Cursor）

- **Cursor 一键任务**：按 `Ctrl+Shift+B`（或菜单 `Terminal -> Run Build Task...`）运行 `Blog: 本地预览 (MkDocs Serve)`，访问 <http://127.0.0.1:8000/>。
- **PowerShell 手动启动**：
  ```powershell
  C:\Users\Administrator\.venvs\blog\Scripts\python.exe -m mkdocs serve -a 127.0.0.1:8000
  ```
- **运行测试**：
  ```powershell
  C:\Users\Administrator\.venvs\blog\Scripts\python.exe -m unittest discover -s tests -v
  ```

### 金丝笼 Linux 沙盒

- **终端启动预览**：
  ```bash
  /config/.venvs/blog/bin/python -m mkdocs serve -a 0.0.0.0:8000
  ```
- **安装/同步依赖**：
  ```bash
  /config/.venvs/blog/bin/pip install -r requirements.txt
  ```
- **运行测试**：
  ```bash
  /config/.venvs/blog/bin/python -m unittest discover -s tests -v
  ```
