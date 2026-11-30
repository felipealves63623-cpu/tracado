/* afterPack do electron-builder: grava o ícone e os dados do programa no .exe sem precisar do Wine (resedit, puro JS). */
const fs=require('fs'),path=require('path');
exports.default=async function(ctx){
  if(ctx.electronPlatformName!=='win32')return;
  const ResEdit=require('resedit'),PE=require('pe-library');
  const exe=path.join(ctx.appOutDir,ctx.packager.appInfo.productFilename+'.exe');
  const data=fs.readFileSync(exe),pe=PE.NtExecutable.from(data,{ignoreCert:true}),res=PE.NtExecutableResource.from(pe);
  const ico=ResEdit.Data.IconFile.from(fs.readFileSync(path.join(__dirname,'icone.ico')));
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries,1,1033,ico.icons.map(i=>i.data));
  const v=ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
  if(v){const ver=ctx.packager.appInfo.version.split('.').map(Number);v.setFileVersion(...ver,0,1033);v.setProductVersion(...ver,0,1033);
    v.setStringValues({lang:1033,codepage:1200},{ProductName:'PQP Pisa no Freio Zé',FileDescription:'PQP Pisa no Freio Zé',CompanyName:'PQP Pisa no Freio Zé',OriginalFilename:path.basename(exe)});v.outputToResourceEntries(res.entries)}
  res.outputResource(pe);fs.writeFileSync(exe,Buffer.from(pe.generate()));
};
