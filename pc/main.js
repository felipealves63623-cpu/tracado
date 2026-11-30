/* PQP Pisa no Freio Zé — versão de PC (Electron).
   Abre o jogo (jogo/index.html) numa janela própria e roda volante.exe, que lê o volante pelo DirectInput
   e aplica o force feedback. As mensagens do volante vão para o jogo por IPC (ver preload.js). */
const {app,BrowserWindow,ipcMain,Menu,shell}=require('electron');
const path=require('path'),fs=require('fs'),{spawn}=require('child_process');

if(!app.requestSingleInstanceLock())app.quit();
app.commandLine.appendSwitch('disable-renderer-backgrounding');

let win=null,helper=null,buffer='',ultimoDev=null,saindo=false;
const exe=()=>app.isPackaged?path.join(process.resourcesPath,'volante.exe'):path.join(__dirname,'volante','volante.exe');
const paraJogo=m=>{if(win&&!win.isDestroyed())win.webContents.send('volante',m)};

function iniciarVolante(){
  if(process.platform!=='win32'||!fs.existsSync(exe()))return;
  helper=spawn(exe(),[],{stdio:['pipe','pipe','ignore'],windowsHide:true});
  helper.stdout.setEncoding('utf8');
  helper.stdout.on('data',d=>{buffer+=d;let i;while((i=buffer.indexOf('\n'))>=0){const l=buffer.slice(0,i).trim();buffer=buffer.slice(i+1);if(!l)continue;
    let m;try{m=JSON.parse(l)}catch(e){continue}
    if(m.t==='dev')ultimoDev=m;else if(m.t==='nodev')ultimoDev=null;
    paraJogo(m)}});
  helper.on('exit',()=>{helper=null;if(!saindo)setTimeout(iniciarVolante,2000)});
  helper.on('error',()=>{helper=null});
}
const enviar=s=>{try{if(helper&&helper.stdin.writable)helper.stdin.write(s+'\n')}catch(e){}};

function criarJanela(){
  Menu.setApplicationMenu(null);
  win=new BrowserWindow({width:1600,height:900,minWidth:960,minHeight:540,backgroundColor:'#0b0d10',title:'PQP Pisa no Freio Zé',
    icon:path.join(__dirname,'icone.png'),autoHideMenuBar:true,show:false,
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
  win.once('ready-to-show',()=>{win.maximize();win.show()});
  win.loadFile(path.join(__dirname,'jogo','index.html'));
  /* F11 alterna a tela cheia */
  win.webContents.on('before-input-event',(e,i)=>{if(i.type==='keyDown'&&i.key==='F11'){win.setFullScreen(!win.isFullScreen());e.preventDefault()}});
  /* links externos abrem no navegador */
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https?:/.test(url))shell.openExternal(url);return{action:'deny'}});
  win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith('file:')){e.preventDefault();shell.openExternal(url)}});
  win.on('closed',()=>{win=null});
}

ipcMain.on('volante-pronto',()=>{if(ultimoDev)paraJogo(ultimoDev)});
ipcMain.on('ffb',(_,s)=>{if(typeof s==='string'&&/^F [-0-9. ]+$/.test(s))enviar(s)});
ipcMain.on('ganho',(_,g)=>{const v=Number(g);if(isFinite(v))enviar('G '+Math.max(0,Math.min(1,v)).toFixed(3))});

app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(()=>{criarJanela();iniciarVolante()});
app.on('before-quit',()=>{saindo=true;enviar('F 0 0 0 0 30');enviar('Q');setTimeout(()=>{try{helper&&helper.kill()}catch(e){}},300)});
app.on('window-all-closed',()=>app.quit());
