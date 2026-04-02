# 邀请函网站

这是一个包含最小后端的邀请函站点。

## 本地运行

1. 在项目根目录执行 `npm start`
2. 打开 `http://localhost:3000`
3. 每次提交姓名后，服务器会把记录追加到 `data/invitees.json`

## 当前后端能力

- 静态资源由 `server.js` 提供
- 提交接口为 `POST /api/invitations`
- 服务端会校验姓名并写入 `data/invitees.json`

## GitHub 部署说明

GitHub Pages 只能托管静态前端，不能运行当前这个 Node.js 后端，也不能直接在服务器上写入 JSON 文件。

如果你要线上保留“提交姓名并写入 JSON”这个能力，需要把后端部署到支持 Node.js 的平台，例如 Render、Railway、Vercel Serverless 或你自己的云服务器；前端可以继续放在 GitHub Pages。

如果你只想把代码发布到 GitHub 仓库，我还需要你的 GitHub 仓库地址，或者你先在本机完成 GitHub 登录。