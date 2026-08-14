import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import process from "node:process";

const configPath = new URL("../app-config.json", import.meta.url);
const projectRoot = new URL("../", import.meta.url);

function fail(message) {
  console.error(`配置错误：${message}`);
  process.exit(1);
}

let config;
try {
  config = JSON.parse(readFileSync(configPath, "utf8"));
} catch (error) {
  fail(`无法读取 app-config.json：${error.message}`);
}

const requiredStrings = ["appName", "bundleId", "websiteURL", "version", "buildNumber"];
for (const key of requiredStrings) {
  if (typeof config[key] !== "string" || config[key].trim() === "") {
    fail(`${key} 必须是非空字符串`);
  }
}

config.appName = config.appName.trim();
config.bundleId = config.bundleId.trim();
config.websiteURL = config.websiteURL.trim();
config.version = config.version.trim();
config.buildNumber = config.buildNumber.trim();

if (config.appName.length > 60) {
  fail("appName 建议不超过 60 个字符");
}

if (!/^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(config.bundleId)) {
  fail("bundleId 必须是反向域名格式，例如 com.example.webapp");
}

let websiteURL;
try {
  websiteURL = new URL(config.websiteURL);
} catch {
  fail("websiteURL 不是有效网址");
}

if (websiteURL.protocol !== "https:") {
  fail("websiteURL 必须使用 https://；本模板不会关闭 iOS 的网络安全检查");
}

for (const key of ["allowedHosts", "externalSchemes"]) {
  if (config[key] === undefined) {
    config[key] = [];
  }
  if (!Array.isArray(config[key]) || config[key].some((value) => typeof value !== "string")) {
    fail(`${key} 必须是字符串数组`);
  }
}

for (const host of config.allowedHosts) {
  const trimmed = host.trim().toLowerCase();
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(trimmed)) {
    fail(`allowedHosts 中的 ${host} 不是有效域名；不要填写协议或路径`);
  }
}

for (const scheme of config.externalSchemes) {
  if (!/^[A-Za-z][A-Za-z0-9+.-]*$/.test(scheme.trim())) {
    fail(`externalSchemes 中的 ${scheme} 不是有效 Scheme`);
  }
}

if (config.iconBackground !== undefined && !/^#[0-9a-fA-F]{6}$/.test(config.iconBackground)) {
  fail("iconBackground 必须是 #2563EB 这类 6 位十六进制颜色");
}

if (!/^\d+(?:\.\d+){0,2}$/.test(config.version)) {
  fail("version 必须是 1、1.0 或 1.0.0 这类数字版本号");
}

if (!/^[1-9]\d*$/.test(config.buildNumber)) {
  fail("buildNumber 必须是大于 0 的整数");
}

const requiredProjectFiles = [
  "project.yml",
  ".github/workflows/build-unsigned-ipa.yml",
  "WebToIPA/AppDelegate.swift",
  "WebToIPA/SceneDelegate.swift",
  "WebToIPA/AppConfig.swift",
  "WebToIPA/WebViewController.swift",
  "WebToIPA/Resources/Assets.xcassets/Contents.json",
  "WebToIPA/Resources/Assets.xcassets/AppIcon.appiconset/Contents.json"
];

for (const relativePath of requiredProjectFiles) {
  if (!existsSync(new URL(relativePath, projectRoot))) {
    fail(`缺少工程文件：${relativePath}`);
  }
}

console.log(`配置检查通过：${config.appName} -> ${websiteURL.href}`);

if (process.argv.includes("--check")) {
  process.exit(0);
}

const result = spawnSync("xcodegen", ["generate", "--spec", "project.yml"], {
  cwd: projectRoot,
  stdio: "inherit",
  env: {
    ...process.env,
    APP_NAME: config.appName,
    BUNDLE_ID: config.bundleId,
    MARKETING_VERSION: config.version,
    BUILD_NUMBER: config.buildNumber
  }
});

if (result.error) {
  fail(`无法启动 XcodeGen：${result.error.message}`);
}

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

const buildInfo = {
  appName: config.appName,
  bundleId: config.bundleId,
  websiteURL: websiteURL.href,
  allowedHosts: config.allowedHosts,
  externalSchemes: config.externalSchemes,
  version: config.version,
  buildNumber: config.buildNumber,
  generatedAt: new Date().toISOString()
};

writeFileSync(new URL("../build-info.json", import.meta.url), `${JSON.stringify(buildInfo, null, 2)}\n`);
