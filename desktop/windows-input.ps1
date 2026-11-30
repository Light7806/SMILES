param([int]$OwnerProcess)
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Threading;
public class SmilesInput {
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
 [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
 [DllImport("user32.dll")] public static extern bool GetGUIThreadInfo(uint thread, ref GUI info);
 [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int key);
 [DllImport("user32.dll",SetLastError=true)] static extern uint SendInput(uint count, INPUT[] inputs, int size);
 [StructLayout(LayoutKind.Sequential)] public struct RECT {public int left,top,right,bottom;}
 [StructLayout(LayoutKind.Sequential)] public struct GUI {public int size;public uint flags;public IntPtr active,focus,capture,menu,move,caret;public RECT rect;}
 [StructLayout(LayoutKind.Sequential)] public struct KEY {public ushort vk,scan;public uint flags,time;public UIntPtr extra;}
 [StructLayout(LayoutKind.Sequential)] public struct MOUSE {public int x,y;public uint data,flags,time;public UIntPtr extra;}
 [StructLayout(LayoutKind.Explicit)] public struct UNION {[FieldOffset(0)]public KEY key;[FieldOffset(0)]public MOUSE mouse;}
 [StructLayout(LayoutKind.Sequential)] public struct INPUT {public uint type;public UNION data;}
 public static long[] Snapshot(){IntPtr h=GetForegroundWindow();uint pid;uint tid=GetWindowThreadProcessId(h,out pid);GUI g=new GUI();g.size=Marshal.SizeOf(typeof(GUI));GetGUIThreadInfo(tid,ref g);return new long[]{h.ToInt64(),pid,g.focus.ToInt64()};}
 public static void Insert(long hwnd,uint pid,long focus,int owner,string text){
  IntPtr h=new IntPtr(hwnd);uint actual;GetWindowThreadProcessId(h,out actual);
  if(!IsWindow(h)||actual!=pid)throw new Exception("The original window was closed. Use Copy instead.");
  long[] current=Snapshot();
  if(current[0]!=hwnd&&current[1]!=owner)throw new Exception("You switched applications. Use Copy to choose where the text goes.");
  if(current[0]!=hwnd){
   SetForegroundWindow(h);
   for(int wait=0;wait<10&&GetForegroundWindow()!=h;wait++)Thread.Sleep(25);
  }
  current=Snapshot();
  if(current[0]!=hwnd||(focus!=0&&current[2]!=focus))throw new Exception("The original text field could not be focused. Use Copy instead.");
  foreach(int key in new int[]{16,17,18,91,92})if(GetAsyncKeyState(key)<0)throw new Exception("Release modifier keys and use Copy instead.");
  // Unicode input only: never send Return, Tab, shortcuts or submit commands.
  text=text.Replace('\r',' ').Replace('\n',' ').Replace('\t',' ');
  INPUT[] input=new INPUT[text.Length*2];
  for(int i=0;i<text.Length;i++){
   if(Char.IsControl(text[i]))throw new Exception("Unsupported control character.");
   input[2*i].type=1;input[2*i].data.key.scan=text[i];input[2*i].data.key.flags=4;
   input[2*i+1]=input[2*i];input[2*i+1].data.key.flags=6;
  }
  if(GetForegroundWindow()!=h)throw new Exception("Focus changed. Use Copy instead.");
  if(SendInput((uint)input.Length,input,Marshal.SizeOf(typeof(INPUT)))!=input.Length)throw new Exception("Windows blocked insertion. Use Copy instead; do not retry automatically.");
 }
}
"@
while ($null -ne ($line = [Console]::ReadLine())) {
 try {
  $request = $line | ConvertFrom-Json
  if ($request.op -eq 'snapshot') {
   $snapshot = [SmilesInput]::Snapshot()
   $value = @{ hwnd=[string]$snapshot[0]; process=[int]$snapshot[1]; focus=[string]$snapshot[2] }
  } elseif ($request.op -eq 'insert') {
   [SmilesInput]::Insert([long]$request.target.hwnd,[uint32]$request.target.process,[long]$request.target.focus,$OwnerProcess,[string]$request.text)
   $value = @{inserted=$true}
  } else { throw 'Unknown operation' }
  @{id=$request.id;value=$value} | ConvertTo-Json -Compress -Depth 5 | ForEach-Object { [Console]::WriteLine($_) }
 } catch { @{id=$request.id;error=$_.Exception.Message} | ConvertTo-Json -Compress | ForEach-Object { [Console]::WriteLine($_) } }
}
