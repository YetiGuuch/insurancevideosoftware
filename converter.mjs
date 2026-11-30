import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {createReadStream, createWriteStream, existsSync} from 'node:fs';
import {chmod, mkdir, mkdtemp, open, readdir, rename, rm, stat} from 'node:fs/promises';
import {homedir, tmpdir} from 'node:os';
import {join} from 'node:path';
import {pipeline} from 'node:stream/promises';
import {promisify} from 'node:util';

const exec = promisify(execFile);
const wheels = {
  'win32-x64': ['2c/c6/fa760e12a2483469e2bf5058c5faff664acf66cadb4df2ad6205b016a73d', 'win_amd64', '02fa47c83703c37df6bfe4896aab339013f62bf02c5ebf2dce6da56af04ffc0a'],
  'darwin-arm64': ['40/5c/f3d8a657d362cc93b81aab8feda487317da5b5d31c0e1fdfd5e986e55d17', 'macosx_11_0_arm64', 'b1ae3173414b5fc5f538a726c4e48ea97edc0d2cdc11f103afee655c463fa742'],
  'darwin-x64': ['da/58/87ef68ac83f4c7690961bce288fd8e382bc5f1513860fc7f90a9c1c1c6bf', 'macosx_10_9_intel.macosx_10_9_x86_64', '9d2baaf867088508d4a3458e61eeb30e945c4ad8016025545f66c4b5aaef0a61']
};
let installing;
async function install() {
  const wheel = wheels[process.platform + '-' + process.arch];
  if (!wheel) throw Error('AVI conversion requires a supported Windows or Mac launcher.');
  const cache = join(process.env.VIDEO_REVIEW_DATA || join(homedir(), '.edreportsin'), 'converter-0.6.0-' + process.arch);
  await mkdir(cache, {recursive:true});
  const executable = join(cache, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
  if (existsSync(executable)) return executable;
  const staging = await mkdtemp(join(cache, 'setup-'));
  try {
    const [path, platform, expected] = wheel;
    const url = 'https://files.pythonhosted.org/packages/' + path + '/imageio_ffmpeg-0.6.0-py3-none-' + platform + '.whl';
    const response = await fetch(url, {signal:AbortSignal.timeout(300000)});
    if (!response.ok) throw Error('Converter download failed. Check the internet connection and retry.');
    const archive = join(staging, 'converter.zip');
    await pipeline(response.body, createWriteStream(archive));
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(archive)) hash.update(chunk);
    if (hash.digest('hex') !== expected) throw Error('Converter download failed verification. Retry the conversion.');
    const tar = process.platform === 'win32' ? join(process.env.SystemRoot, 'System32', 'tar.exe') : '/usr/bin/tar';
    await exec(tar, ['-xf', archive, '-C', staging], {windowsHide:true});
    const bin = join(staging, 'imageio_ffmpeg', 'binaries');
    const name = (await readdir(bin)).find(n => n.startsWith('ffmpeg-'));
    if (!name) throw Error('Converter executable missing from the downloaded package.');
    await chmod(join(bin,name), 0o755);
    try { await rename(join(bin,name), executable); }
    catch (error) { if (!existsSync(executable)) throw error; }
    return executable;
  } finally {
    await rm(staging, {recursive:true, force:true});
  }
}

export async function convertAvi(request, response, signal) {
  const dir = await mkdtemp(join(tmpdir(), 'edreportsin-avi-'));
  const input = join(dir, 'source.avi'), output = join(dir, 'review.mp4');
  try {
    await pipeline(request, createWriteStream(input, {mode:0o600}), {signal});
    const file = await open(input);
    const header = Buffer.alloc(12);
    try { await file.read(header); } finally { await file.close(); }
    if (header.toString('ascii',0,4) !== 'RIFF' || header.toString('ascii',8,12) !== 'AVI ') {
      throw Error('This file does not have an AVI header.');
    }
    installing ??= install().finally(() => { installing = undefined; });
    const executable = await installing;
    signal.throwIfAborted();
    try {
      await exec(executable, ['-nostdin','-hide_banner','-loglevel','error','-protocol_whitelist','file',
        '-f','avi','-i',input,'-map','0:v:0','-map','0:a:0?','-map_metadata','-1',
        '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-preset','veryfast',
        '-crf','18','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',output],
        {signal, windowsHide:true});
    } catch (error) {
      signal.throwIfAborted();
      throw Error('Conversion failed. Check that the AVI plays in a media player and there is free disk space.');
    }
    response.writeHead(200, {'Content-Type':'video/mp4','Content-Length':(await stat(output)).size,'Cache-Control':'no-store'});
    await pipeline(createReadStream(output), response, {signal});
  } finally {
    await rm(dir, {recursive:true, force:true, maxRetries:3});
  }
}
