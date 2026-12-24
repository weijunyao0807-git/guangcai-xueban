#!/usr/bin/env python3
"""Bundle the unchanged shared viewer with only iOS-specific bridge adaptations."""
from pathlib import Path
import sys
import shutil

root = Path(__file__).resolve().parent.parent
dest = Path(sys.argv[1])
dest.mkdir(parents=True, exist_ok=True)
for name in ("core.js", "style.css", "campus.png", "icon.svg"):
    shutil.copyfile(root / "viewer" / "dist" / name, dest / name)
def replace_one(source, old, new):
    if source.count(old) != 1:
        raise RuntimeError(f"Shared viewer contract changed: {old[:80]}")
    return source.replace(old, new)
html = (root / "viewer/dist/index.html").read_text(encoding="utf-8")
html = replace_one(html, 'name="client" content="web"', 'name="client" content="ios"')
html = html.replace("script-src 'self'", "script-src keban-viewer:").replace("img-src 'self'", "img-src keban-viewer:").replace("style-src 'self'", "style-src keban-viewer:")
(dest / "index.html").write_text(html, encoding="utf-8")
app = (root / "viewer/dist/app.js").read_text(encoding="utf-8")
for old, new in [
    ("const APP_VERSION='2.0.2';", "const APP_VERSION='2.0.1';"),
    ("content==='android'", "content==='ios'"),
    ("const old=localStorage.getItem(storageKey);", "const old=null;"),
    (" for(const key of legacyKeys)localStorage.removeItem(key);\\n if(legacyKeys.some(key=>localStorage.getItem(key)!=null))throw Error('cleanup failed');".replace("\\n", "\n"), " // iOS starts with a fresh native store; no browser legacy data."),
    ("location.href='https://keban.invalid/cmd/'+s", "window.webkit.messageHandlers.kebanCommand.postMessage(s)"),
    ("function checkUpdate(manual=false){", "function checkUpdate(manual=false){\\n if(native){if(manual)cmd('check-update');return;}".replace("\\n", "\n")),
    ("Android 密钥库", "iOS 钥匙串"),
    ("当前版本 '+APP_VERSION+' · 联网时自动检查", "当前版本 '+APP_VERSION+' · 通过苹果渠道更新"),
    ("联网时会向 GitHub 请求公开版本信息以检查更新，不发送账号、学号、密码或学业数据。", "iOS 版本通过 Apple 的签名和分发渠道更新；不会下载安装 APK。"),
    ("${act('secure','校园网登录','link helpLink')}${act('offline','离线导入','link helpLink')}", "${act('secure','校园网登录','link helpLink')}${act('offline','离线导入','link helpLink')}${act('loginSetup','记住账号','link helpLink')}"),
    ("window.__kebanDownload=applyDownload;", "window.__kebanDownload=applyDownload;window.__kebanNativeNotice=toast;"),
]:
    app = replace_one(app, old, new)
(dest / "app.js").write_text(app, encoding="utf-8")
for name in ("gateway.js", "reader.js"):
    shutil.copyfile(root / name, dest / name)
shutil.copyfile(root / "ios/Resources/login-ios.js", dest / "login-ios.js")
