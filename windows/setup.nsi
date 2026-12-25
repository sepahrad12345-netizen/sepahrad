Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
Name "Iran 021"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Iran 021"
InstallDirRegKey HKCU "Software\NeginShahr" "Dir"
RequestExecutionLevel user
SetCompressor lzma
SetCompressorDictSize 32
!define MUI_ICON "${ICO}"
!define MUI_UNICON "${ICO}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Iran 021.exe"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\NeginShahr"
VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "Iran 021"
VIAddVersionKey "FileDescription" "Iran 021"
VIAddVersionKey "FileVersion" "1.0.0"
VIAddVersionKey "LegalCopyright" "Iran 021"
Function .onInit
  ${IfNot} ${RunningX64}
  ${OrIfNot} ${AtLeastWin10}
    MessageBox MB_ICONSTOP "Iran 021 needs 64-bit Windows 10 or 11."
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
  ; نصب قبلی با اسم قدیم
  Delete "$INSTDIR\Negin Shahr.exe"
  Delete "$DESKTOP\Negin Shahr.lnk"
  Delete "$SMPROGRAMS\Negin Shahr.lnk"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Iran 021.lnk" "$INSTDIR\Iran 021.exe"
  CreateShortcut "$SMPROGRAMS\Iran 021.lnk" "$INSTDIR\Iran 021.exe"
  WriteRegStr HKCU "Software\NeginShahr" "Dir" "$INSTDIR"
  WriteRegStr HKCU "${UN}" "DisplayName" "Iran 021"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\Iran 021.exe"
  WriteRegStr HKCU "${UN}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UN}" "NoModify" 1
SectionEnd
Section "Uninstall"
  ; فقط چیزهایی که خود نصب گذاشته پاک می‌شود
!include "${RM}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\Iran 021.lnk"
  Delete "$SMPROGRAMS\Iran 021.lnk"
  DeleteRegKey HKCU "${UN}"
  DeleteRegKey HKCU "Software\NeginShahr"
SectionEnd
