Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
Name "Negin Shahr"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Negin Shahr"
InstallDirRegKey HKCU "Software\NeginShahr" "Dir"
RequestExecutionLevel user
SetCompressor lzma
SetCompressorDictSize 32
!define MUI_ICON "${ICO}"
!define MUI_UNICON "${ICO}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Negin Shahr.exe"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\NeginShahr"
VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "Negin Shahr"
VIAddVersionKey "FileDescription" "Negin Shahr"
VIAddVersionKey "FileVersion" "1.0.0"
VIAddVersionKey "LegalCopyright" "Negin Shahr"
Function .onInit
  ${IfNot} ${RunningX64}
  ${OrIfNot} ${AtLeastWin10}
    MessageBox MB_ICONSTOP "Negin Shahr needs 64-bit Windows 10 or 11."
    Abort
  ${EndIf}
FunctionEnd
Section
  SetOutPath "$INSTDIR"
  File /r /x www "${APP}/*"
  ; فایل‌های بازی خودشان فشرده‌اند
  SetCompress off
  SetOutPath "$INSTDIR\resources\app\www"
  File /r "${APP}/resources/app/www/*"
  SetCompress auto
  SetOutPath "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Negin Shahr.lnk" "$INSTDIR\Negin Shahr.exe"
  CreateShortcut "$SMPROGRAMS\Negin Shahr.lnk" "$INSTDIR\Negin Shahr.exe"
  WriteRegStr HKCU "Software\NeginShahr" "Dir" "$INSTDIR"
  WriteRegStr HKCU "${UN}" "DisplayName" "Negin Shahr"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\Negin Shahr.exe"
  WriteRegStr HKCU "${UN}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UN}" "NoModify" 1
SectionEnd
Section "Uninstall"
  ; فقط چیزهایی که خود نصب گذاشته پاک می‌شود
!include "${RM}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\Negin Shahr.lnk"
  Delete "$SMPROGRAMS\Negin Shahr.lnk"
  DeleteRegKey HKCU "${UN}"
  DeleteRegKey HKCU "Software\NeginShahr"
SectionEnd
