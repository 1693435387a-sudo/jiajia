# 网页转未签名 IPA 模板

这个工程用于把一个 **HTTPS 网页地址** 包装成 iOS `WKWebView` 应用，并通过 GitHub Actions 的 macOS/Xcode 环境生成 **未签名 IPA**。

工程不会读取、创建或上传任何签名证书。生成的 IPA 在你自行签名之前不能直接安装。

当前包使用的是 `example.com`、示例 Bundle ID 和占位名称；这三项只是为了让工程结构先完整，不是你的最终应用配置。

## 你只需要改一个文件

打开 `app-config.json`：

```json
{
  "appName": "我的网页应用",
  "bundleId": "com.example.webapp",
  "websiteURL": "https://example.com",
  "allowedHosts": [],
  "externalSchemes": [],
  "version": "1.0.0",
  "buildNumber": "1",
  "iconBackground": "#2563EB"
}
```

- `appName`：手机桌面显示的名称。
- `bundleId`：必须与后续签名使用的 App ID/描述文件一致。
- `websiteURL`：网页首页，默认只允许 `https://`。
- `allowedHosts`：需要留在 WebView 内的额外登录、支付域名，只填域名，不写协议或路径。
- `externalSchemes`：允许唤起的自定义 Scheme，例如 `weixin`、`alipays`；未知 Scheme 默认拦截。
- `version`：对外版本号，例如 `1.0.0`。
- `buildNumber`：纯数字内部版本号，每次发布建议递增。
- `iconBackground`：没有正式图标时生成占位图标所用的颜色。

主网址的同域名与子域名会自动留在 WebView 内。`allowedHosts` 只需要填写其他确实要内嵌的域名，不要把不可信域名加进去。

## 生成 IPA

1. 新建一个 GitHub 仓库，把本目录中的全部文件推送进去。
2. 在仓库中打开 `Actions`。
3. 选择 `Build unsigned IPA`。
4. 点击 `Run workflow`。
5. 构建完成后，在该次运行底部下载 `WebToIPA-unsigned` artifact。

artifact 中包含：

- `WebToIPA-unsigned.ipa`
- `WebToIPA-unsigned.ipa.sha256`
- `build-info.json`

## 更换正式图标

将一张 **1024×1024、PNG、无透明通道** 的图片放到：

```text
WebToIPA/Resources/Assets.xcassets/AppIcon.appiconset/AppIcon.png
```

如果该文件不存在，构建流程会自动生成一个纯技术占位图标。

如果只想修改占位图标背景色，先改 `iconBackground`；构建时会按该颜色生成。也可以在 Windows 上运行 `npm run icon -- --force` 后把新图标提交到仓库。

## 本地检查配置

Windows 已安装 Node.js 时，可以运行：

```powershell
npm run check
```

这只检查配置，不会在 Windows 上编译 iOS。真正的 Xcode 编译由 GitHub 的 `macos-26` 运行器完成。

## 当前网页壳已经处理

- 页面加载进度条和下拉刷新。
- 主站、主站子域名及 `allowedHosts` 留在应用内，普通外部链接交给 Safari。
- `target="_blank"` / `window.open` 按同一域名规则处理。
- `tel:`、`mailto:`、`sms:` 等系统 Scheme 以及配置允许的微信/支付宝 Scheme 交给 iOS 处理。
- JavaScript 的 `alert`、`confirm`、`prompt`。
- HTTPS 加载失败时显示错误和重试按钮。
- WebView 前进/后退手势与持久化 Cookie。

## 后续通常还要针对目标网站检查

- 登录、验证码、第三方 OAuth 跳转。
- 微信/支付宝支付后的回跳域名与 Scheme。
- 文件上传、文件下载、相机、定位、麦克风权限。
- 网页返回逻辑、横竖屏和安全区适配。

这些项目需要拿到正式网址后逐项测试。本模板目前不放宽 ATS，不接受明文 HTTP，也不会忽略 HTTPS 证书错误。

## 我继续替你落成正式配置时需要

- 网页首页完整 HTTPS 地址。
- 应用显示名称。
- 你签名时准备使用的 Bundle ID。
- 1024×1024 PNG 图标（没有也可以先用占位图标）。

微信、支付宝、OAuth、相机或定位等能力等看到实际网页跳转后再加；工程没有预先申请无关权限。
