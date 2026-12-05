const { app, BrowserWindow, dialog, ipcMain, shell, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const sharp = require('sharp');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');

const imageExt = new Set(['.jpg','.jpeg','.png','.webp','.avif','.tif','.tiff','.gif','.bmp']);
function createWindow() {
  const window = new BrowserWindow({ width: 1440, height: 960, minWidth: 1050, minHeight: 720, backgroundColor:'#0c1016', title:'PixelNeX', webPreferences:{ preload:path.join(__dirname,'preload.cjs'), contextIsolation:true, nodeIntegration:false, sandbox:true }});
  window.webContents.setWindowOpenHandler(() => ({action:'deny'}));
  window.webContents.on('will-navigate',(event,url)=>{if(url!==pathToFileURL(path.join(__dirname,'index.html')).href)event.preventDefault();});
  window.loadFile(path.join(__dirname,'index.html'));
}
function handle(channel, callback) {
  ipcMain.handle(channel,(event,...args)=>{
    if(event.senderFrame?.url!==pathToFileURL(path.join(__dirname,'index.html')).href)throw new Error('Untrusted IPC sender');
    return callback(event,...args);
  });
}
handle('pick-files', async () => (await dialog.showOpenDialog({properties:['openFile','multiSelections'], filters:[{name:'Images',extensions:[...imageExt].map(x=>x.slice(1))}]})).filePaths);
handle('pick-folder', async () => (await dialog.showOpenDialog({properties:['openDirectory']})).filePaths[0] || null);
handle('save-folder', async () => (await dialog.showOpenDialog({properties:['openDirectory','createDirectory']})).filePaths[0] || null);
handle('open-output', async (_event, folder) => {if(typeof folder!=='string'||folder.includes('\0'))throw new Error('Invalid output folder');await fs.mkdir(folder,{recursive:true});return shell.openPath(folder);});
handle('expand-paths', async (_event, paths) => {
  if(!Array.isArray(paths)||paths.length>5000||paths.some(item=>typeof item!=='string'||item.includes('\0')))throw new Error('Invalid input paths');
  const files=[];const visited=new Set();
  async function walk(item){try{const real=await fs.realpath(item);if(visited.has(real))return;visited.add(real);const stat=await fs.stat(real);if(stat.isDirectory()){for(const name of await fs.readdir(real)){if(files.length>=5000)break;await walk(path.join(real,name));}}else if(imageExt.has(path.extname(real).toLowerCase())&&files.length<5000)files.push(real);}catch{}}
  for(const item of paths) await walk(item); return [...new Set(files)];
});
handle('metadata', async (_event, file) => {if(typeof file!=='string'||file.includes('\0'))throw new Error('Invalid image path');const m=await sharp(file,{animated:false}).metadata();const hash=crypto.createHash('sha256').update(await fs.readFile(file)).digest('hex');return {width:m.width,height:m.height,format:m.format,alpha:m.hasAlpha,size:(await fs.stat(file)).size,hash};});
handle('preview', async (_event, file) => {if(typeof file!=='string'||file.includes('\0'))throw new Error('Invalid image path');return `data:image/jpeg;base64,${(await sharp(file).rotate().resize({width:900,height:650,fit:'inside',withoutEnlargement:true}).jpeg({quality:82}).toBuffer()).toString('base64')}`;});
handle('compress', async (event, job) => {
  if(!job||!Array.isArray(job.files)||job.files.length>5000||job.files.some(file=>typeof file!=='string'||file.includes('\0'))||typeof job.outputDir!=='string'||job.outputDir.includes('\0'))throw new Error('Invalid compression job');
  const settings=job.settings||{};
  if(!['jpeg','png','webp','avif','original'].includes(settings.format)||!['inside','cover','fill','contain','outside'].includes(settings.fit)||((settings.width!==undefined&&settings.width!==null)&&(!Number.isInteger(settings.width)||settings.width<1||settings.width>20000))||((settings.height!==undefined&&settings.height!==null)&&(!Number.isInteger(settings.height)||settings.height<1||settings.height>20000))||!Number.isFinite(Number(settings.quality))||Number(settings.quality)<1||Number(settings.quality)>100||!Number.isFinite(Number(settings.targetKB))||Number(settings.targetKB)<0)throw new Error('Invalid compression settings');
  const {files,outputDir}=job; await fs.mkdir(outputDir,{recursive:true}); const results=[];
  for(let i=0;i<files.length;i++){
    const source=files[i]; try {
      const meta=await sharp(source).metadata(); const fmt=settings.format==='original'? (['jpeg','png','webp','avif'].includes(meta.format)?meta.format:'webp'):settings.format;
      const ext={jpeg:'.jpg',png:'.png',webp:'.webp',avif:'.avif'}[fmt]; const base=path.basename(source,path.extname(source)); let dest=path.join(outputDir,base+ext); let n=2; while(dest.toLowerCase()===source.toLowerCase() || await fs.access(dest).then(()=>true).catch(()=>false))dest=path.join(outputDir,`${base}-${n++}${ext}`);
      const make=async quality=>{let p=sharp(source).rotate();if(settings.width||settings.height)p=p.resize({width:settings.width||undefined,height:settings.height||undefined,fit:settings.fit,withoutEnlargement:settings.noUpscale});if(settings.sharpen)p=p.sharpen();if(settings.keepMetadata)p=p.withMetadata();const enc=fmt==='jpeg'?p.jpeg({quality,mozjpeg:true}):fmt==='webp'?p.webp({quality,effort:6}):fmt==='avif'?p.avif({quality,effort:8}):p.png({compressionLevel:9,palette:settings.palette,quality});return p.toBuffer();};
      let quality=settings.lossless?100:Number(settings.quality);let buffer=await make(quality);
      if(settings.targetKB>0&&!settings.lossless&&buffer.length>settings.targetKB*1024){let lo=15,hi=quality,best=null;for(let k=0;k<7;k++){const q=Math.round((lo+hi)/2),candidate=await make(q);if(candidate.length<=settings.targetKB*1024){best=candidate;lo=q+1}else hi=q-1;}if(best)buffer=best;}
      await fs.writeFile(dest,buffer,{flag:'wx'});const before=(await fs.stat(source)).size;results.push({source,dest,before,after:buffer.length,ok:true});
    }catch(error){results.push({source,ok:false,error:error.message});}
    event.sender.send('progress',{done:i+1,total:files.length,result:results.at(-1)});
  } return results;
});
app.whenReady().then(()=>{session.defaultSession.webRequest.onHeadersReceived((details,callback)=>callback({responseHeaders:{...details.responseHeaders,'Content-Security-Policy':["default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"]}}));createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
