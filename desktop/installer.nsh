!include "nsDialogs.nsh"
!include "LogicLib.nsh"

!ifndef BUILD_UNINSTALLER

Var BeatLoopDirectoryInput

!macro customPageAfterChangeDir
  Page custom BeatLoopDirectoryPageCreate BeatLoopDirectoryPageLeave
!macroend

Function BeatLoopDirectoryPageCreate
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}

  ${NSD_CreateLabel} 0 4u 100% 12u "选择安装位置"
  Pop $1
  ${NSD_CreateLabel} 0 22u 100% 24u "请选择 Beat Loop 的父文件夹。安装程序会自动创建 Beat Loop 子文件夹。"
  Pop $1
  ${NSD_CreateText} 0 52u 76% 12u "$INSTDIR"
  Pop $BeatLoopDirectoryInput
  ${NSD_CreateButton} 79% 52u 21% 12u "浏览..."
  Pop $1
  ${NSD_OnClick} $1 BeatLoopDirectoryPageBrowse

  nsDialogs::Show
FunctionEnd

Function BeatLoopDirectoryPageBrowse
  ${NSD_GetText} $BeatLoopDirectoryInput $INSTDIR
  nsDialogs::SelectFolderDialog "选择 Beat Loop 的安装父目录" "$INSTDIR"
  Pop $0
  ${If} $0 != error
    StrCpy $INSTDIR $0
    Call NormalizeBeatLoopInstallPath
    ${NSD_SetText} $BeatLoopDirectoryInput $INSTDIR
  ${EndIf}
FunctionEnd

Function BeatLoopDirectoryPageLeave
  ${NSD_GetText} $BeatLoopDirectoryInput $INSTDIR
  Call NormalizeBeatLoopInstallPath
FunctionEnd

Function NormalizeBeatLoopInstallPath
  ${If} $INSTDIR == ""
    StrCpy $INSTDIR "$LOCALAPPDATA\Programs\Beat Loop"
    Return
  ${EndIf}

  StrCpy $0 $INSTDIR 1 -1
  ${If} $0 == "\"
    StrCpy $INSTDIR $INSTDIR -1
  ${EndIf}

  StrCpy $0 $INSTDIR 9 -9
  ${If} $0 != "Beat Loop"
    StrCpy $INSTDIR "$INSTDIR\Beat Loop"
  ${EndIf}
FunctionEnd

!endif
