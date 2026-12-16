import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const pages=['home','stroke','word','sentence','quiz/answering','quiz/correct','quiz/wrong','result','complete','story','parent/hold','parent/panel','settings','about','load/loading','load/error','load/offline','locked/grade','locked/version',
...['k1-00','k1-01','k1-02','k1-03','k1-04','k1-05','k1-06','k1b-01','k1b-02','k1b-03','k1b-04','k1b-05','k1b-06','k1b-07','k1b-08','k1b-09','k1b-10','k1b-11','k1b-12'].map(s=>'map/'+s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const slug=p=>p.replaceAll('/','-');
for(const p of pages)for(const d of ['ipad','mobile']){
 for(const [kind,path,out] of [
  ['img',`docs/target/${p}/${d}.jpg`,`${process.env.HOME}/workspace/board65/target/${slug(p)}-${d}.jpg`],
  ['el',`docs/target/${p}/${d}-elements.json`,`${process.env.HOME}/workspace/board65/elements/${slug(p)}-${d}.json`]]){
  if(fs.existsSync(out)&&fs.statSync(out).size>500){continue;}
  const args=JSON.stringify({owner:'HankHuang0516',repo:'chinesewords-web',path,ref:'refs/heads/art/v1'});
  try{
    const raw=execFileSync('/opt/hatch/bin/github',['call-read-tool','--name','get_file_contents','--arguments-json',args],{maxBuffer:60*1024*1024}).toString();
    const j=JSON.parse(raw);const res=j.result.content.find(c=>c.resource)?.resource;
    if(!res){console.log('NORES',p,d,kind,raw.slice(0,160));}
    else if(kind==='img'){fs.writeFileSync(out,Buffer.from(res.blob,'base64'));console.log('ok',p,d,kind,fs.statSync(out).size);}
    else{fs.writeFileSync(out,res.text);console.log('ok',p,d,kind,fs.statSync(out).size);}
  }catch(e){console.log('FAIL',p,d,kind,String(e).slice(0,160));}
  await sleep(2200);
 }
}
console.log('DONE');
