#!/usr/bin/env python3
"""Generate a dependency-free Xcode project. Xcode and the simulator run on macOS."""
from pathlib import Path
P=Path(__file__).resolve().parent
project=P/"Guangcai.xcodeproj"
project.mkdir(exist_ok=True)
def ident(n): return f"{n:024X}"
def ref(n): return ident(n)
def quote(v): return '"'+v.replace("\\","\\\\").replace('"','\\"').replace("\n","\\n")+'"'
objects={}
def add(n,isa,fields): objects[n]="{isa = "+isa+"; "+fields+" };"
def arr(ns): return "(" + ",".join(ref(n) for n in ns) + ",)"
for n,name in enumerate(["MainController.swift","SchoolPages.swift","PrivateStore.swift"], 10):
    add(n,"PBXFileReference",f"lastKnownFileType = sourcecode.swift; path = {name}; sourceTree = \"<group>\";")
    add(n+10,"PBXBuildFile",f"fileRef = {ref(n)};")
add(13,"PBXFileReference",'lastKnownFileType = folder.assetcatalog; path = Assets.xcassets; sourceTree = "<group>";')
add(23,"PBXBuildFile",f"fileRef = {ref(13)};")
add(14,"PBXFileReference",'explicitFileType = wrapper.application; includeInIndex = 0; path = Guangcai.app; sourceTree = BUILT_PRODUCTS_DIR;')
add(15,"PBXFileReference",'lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>";')
add(2,"PBXGroup",f'children = {arr([3,13,15,4])}; sourceTree = "<group>";')
add(3,"PBXGroup",f'children = {arr([10,11,12])}; path = Sources; sourceTree = "<group>";')
add(4,"PBXGroup",f'children = {arr([14])}; name = Products; sourceTree = "<group>";')
add(30,"PBXSourcesBuildPhase",f"buildActionMask = 2147483647; files = {arr([20,21,22])}; runOnlyForDeploymentPostprocessing = 0;")
add(31,"PBXFrameworksBuildPhase","buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0;")
add(32,"PBXResourcesBuildPhase",f"buildActionMask = 2147483647; files = {arr([23])}; runOnlyForDeploymentPostprocessing = 0;")
script='set -eu\n/usr/bin/env python3 "$SRCROOT/prepare_assets.py" "$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/Viewer"\n'
add(33,"PBXShellScriptBuildPhase",f"alwaysOutOfDate = 1; buildActionMask = 2147483647; files = (); inputPaths = (); outputPaths = (); runOnlyForDeploymentPostprocessing = 0; shellPath = /bin/sh; shellScript = {quote(script)}; name = \"Bundle shared viewer\";")
add(5,"PBXNativeTarget",f"name = Guangcai; productName = Guangcai; productReference = {ref(14)}; productType = \"com.apple.product-type.application\"; buildConfigurationList = {ref(41)}; buildPhases = {arr([30,31,32,33])}; buildRules = (); dependencies = ();")
add(1,"PBXProject",f"attributes = {{ LastSwiftUpdateCheck = 1600; LastUpgradeCheck = 1600; }}; buildConfigurationList = {ref(40)}; compatibilityVersion = \"Xcode 14.0\"; developmentRegion = \"zh-Hans\"; hasScannedForEncodings = 0; knownRegions = (en,\"zh-Hans\",Base); mainGroup = {ref(2)}; productRefGroup = {ref(4)}; projectDirPath = \"\"; projectRoot = \"\"; targets = {arr([5])};")
for n,name in [(50,"Debug"),(51,"Release")]:
    add(n,"XCBuildConfiguration",f"name = {name}; buildSettings = {{ SDKROOT = iphoneos; IPHONEOS_DEPLOYMENT_TARGET = 16.0; SWIFT_VERSION = 5.0; CLANG_ENABLE_MODULES = YES; ENABLE_USER_SCRIPT_SANDBOXING = NO; }};")
for n,name in [(52,"Debug"),(53,"Release")]:
    settings='PRODUCT_NAME = Guangcai; PRODUCT_BUNDLE_IDENTIFIER = school.local.keban.ios; INFOPLIST_FILE = Info.plist; GENERATE_INFOPLIST_FILE = NO; CURRENT_PROJECT_VERSION = 2; MARKETING_VERSION = 2.0.1; TARGETED_DEVICE_FAMILY = "1,2"; ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon; CODE_SIGN_STYLE = Automatic; SWIFT_VERSION = 5.0; IPHONEOS_DEPLOYMENT_TARGET = 16.0; ENABLE_USER_SCRIPT_SANDBOXING = NO;'
    if name=="Debug": settings+=' SWIFT_OPTIMIZATION_LEVEL = "-Onone";'
    add(n,"XCBuildConfiguration",f"name = {name}; buildSettings = {{ {settings} }};")
add(40,"XCConfigurationList",f"buildConfigurations = {arr([50,51])}; defaultConfigurationIsVisible = 0; defaultConfigurationName = Release;")
add(41,"XCConfigurationList",f"buildConfigurations = {arr([52,53])}; defaultConfigurationIsVisible = 0; defaultConfigurationName = Release;")
(project/"project.pbxproj").write_text("// !$*UTF8*$!\n{ archiveVersion = 1; classes = {}; objectVersion = 56; objects = {\n"+"\n".join("\t"+ref(n)+" = "+v for n,v in sorted(objects.items()))+"\n}; rootObject = "+ref(1)+"; }\n",encoding="utf-8")
