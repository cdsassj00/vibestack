// Run with node worker/dev-motion.mjs. Only explicit public paths are served.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {handleMotion} from './src/motion.js';
const port=Number(process.env.MOTION_PORT||49327);
const origin='http://localhost:'+port;
const files={'/':'index.html','/motion/':'motion/index.html','/motion/favicon.ico':'motion/favicon.ico','/motion/studio/':'motion/studio/index.html','/motion/studio/ai.js':'motion/studio/ai.js','/motion/studio/ai.css':'motion/studio/ai.css','/motion/studio/share.js':'motion/studio/share.js','/motion/studio/share-codec.js':'motion/studio/share-codec.js'};
const server=createServer(async(req,res)=>{
 try{
  if (req.headers.host!=='localhost:'+port){res.writeHead(403).end();return}
  let url=new URL(req.url,origin);
  if(url.origin!==origin){res.writeHead(403).end();return}
  if(url.pathname==='/motion-plan'){
   if(req.headers.origin!==origin){res.writeHead(403).end();return}
   const r=await handleMotion(new Request(url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:req,duplex:'half'}:{})}),{});
   res.writeHead(r.status,Object.fromEntries(r.headers)).end(await r.text());return
  }
  if(!Object.hasOwn(files,url.pathname)){res.writeHead(404).end();return}
  if(url.pathname==='/'){res.writeHead(302,{Location:'/motion/'}).end();return}
  const file=files[url.pathname];
  const mime={js:'text/javascript',css:'text/css',html:'text/html',ico:'image/x-icon'}[file.split('.').at(-1)];
  const data=await readFile(new URL('../'+file,import.meta.url));
  res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'}).end(data);
 }catch{res.writeHead(500).end()}
});
server.listen(port,'127.0.0.1',()=>console.log(origin+'/motion/studio/'));
