import {execFile} from 'node:child_process';
import {createReadStream} from 'node:fs';
import {readdir, stat} from 'node:fs/promises';
import {basename, join} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';

const exec = promisify(execFile);
const powershell = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
async function windows(script, options) {
  const code = '[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)\n' + script;
  const {stdout} = await exec(powershell, ['-NoProfile','-NonInteractive','-STA','-EncodedCommand',Buffer.from(code,'utf16le').toString('base64')], {windowsHide:true,...options});
  return stdout.trim();
}

export async function mountedDrives() {
  let drives = [];
  if (process.platform === 'darwin') {
    const root = await stat('/');
    for (const entry of await readdir('/Volumes', {withFileTypes:true})) {
      if (!entry.isDirectory()) continue;
      const path = join('/Volumes',entry.name);
      try {
        if ((await stat(path)).dev === root.dev) continue;
        const {stdout} = await exec('/usr/sbin/diskutil',['info','-plist',path]);
        if (!/<key>(?:Internal)<\/key>\s*<false\s*\/>|<key>(?:RemovableMedia|Ejectable)<\/key>\s*<true\s*\/>/.test(stdout) ||
            /<key>BusProtocol<\/key>\s*<string>Disk Image<\/string>/.test(stdout)) continue;
        drives.push({path,name:entry.name});
      } catch { /* Volume may have been ejected during discovery. */ }
    }
  } else if (process.platform === 'win32') {
    const list = await windows(`$ErrorActionPreference='Stop'
$external=@(Get-Disk -ErrorAction SilentlyContinue | Where-Object BusType -in USB,SD,MMC | Get-Partition -ErrorAction SilentlyContinue | ForEach-Object DriveLetter)
$volumes=@(Get-CimInstance Win32_LogicalDisk | Where-Object { $_.DriveType -eq 2 -or ($_.DriveType -eq 3 -and $external -contains $_.DeviceID[0]) } | ForEach-Object {
  [pscustomobject]@{path=$_.DeviceID+'\\';name=($_.VolumeName+' ('+$_.DeviceID+')').Trim()}
})
ConvertTo-Json -InputObject $volumes -Compress`);
    drives = JSON.parse(list);
  }
  return drives.map(drive => ({...drive,id:createHash('sha256').update(drive.path).digest('hex')}));
}

export async function pickFromDrive(id, response, signal) {
  const drive = (await mountedDrives()).find(item => item.id === id);
  if (!drive) throw Error('Drive disconnected. Reconnect it and refresh the drive list.');
  let path;
  if (process.platform === 'darwin') {
    const script = 'on run argv\ntry\nactivate\nreturn POSIX path of (choose file with prompt "Choose a recording" default location (POSIX file (item 1 of argv)))\non error number -128\nreturn ""\nend try\nend run';
    path = (await exec('/usr/bin/osascript',['-e',script,drive.path],{signal})).stdout.replace(/\n$/,'');
  } else {
    path = await windows(`Add-Type -AssemblyName System.Windows.Forms
$dialog=New-Object System.Windows.Forms.OpenFileDialog
$dialog.Title='Choose a recording'
$dialog.InitialDirectory=$env:EDREPORTSIN_PICK_DIRECTORY
$dialog.RestoreDirectory=$true
if ($dialog.ShowDialog() -eq 'OK') { Write-Output $dialog.FileName }
$dialog.Dispose()`,{signal,env:{...process.env,EDREPORTSIN_PICK_DIRECTORY:drive.path}});
  }
  if (!path) { response.writeHead(204); response.end(); return; }
  const info = await stat(path);
  if (!info.isFile()) throw Error('Choose a video file.');
  response.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'no-store',
    'Content-Length':info.size,'X-Recording-Name':encodeURIComponent(basename(path))});
  await pipeline(createReadStream(path),response,{signal});
}
