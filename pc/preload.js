/* Ponte entre o jogo e o volante: só expõe o necessário (sem acesso ao Node no jogo). */
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('pcJogo',{
  onVolante(cb){ipcRenderer.on('volante',(_,m)=>cb(m));ipcRenderer.send('volante-pronto')},
  forca(s){ipcRenderer.send('ffb',String(s))},
  ganho(g){ipcRenderer.send('ganho',Number(g))}
});
