import fs from 'fs';
const BASE=process.argv[2]; const adminKey=(fs.readFileSync('/workspace/peds-prism-cf/.dev.vars','utf8').match(/^FEEDBACK_ADMIN_KEY=(.*)$/m)||[])[1];
let cookie='';const call=async(m,p,b,h={})=>{const t0=Date.now();const r=await fetch(BASE+p,{method:m,headers:{origin:BASE,...(b?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{}),...h},body:b?JSON.stringify(b):undefined});const sc=r.headers.get('set-cookie');if(sc)cookie=/Max-Age=0/.test(sc)?'':sc.split(';')[0];let j=null;try{j=await r.json()}catch{}return{s:r.status,j,ms:Date.now()-t0}};
const email=`smoke${Date.now()}@example.com`,pw='correct horse battery';const out=[];const L=(n,r)=>out.push(`${n}: ${r.s} ${r.ms}ms`);
L('me',await call('GET','/api/auth/me'));
L('signup',await call('POST','/api/auth/signup',{email,password:pw,name:'S',agree:true}));
L('me2',await call('GET','/api/auth/me'));
L('sync put',await call('PUT','/api/sync',{ls:{'prism.a':'1'},sets:[],meta:{}}));
const g=await call('GET','/api/sync');L('sync get',g);console.log('sync value ok:',g.j&&g.j.ls&&g.j.ls['prism.a']==='1');
L('logout',await call('POST','/api/auth/logout',{}));
L('login',await call('POST','/api/auth/login',{email,password:pw}));
L('tutor (no key set)',await call('POST','/api/tutor',{question:'x'}));
L('feedback',await call('POST','/api/feedback',{who:'PGY-3',missing:'smoke test'}));
const sv=cookie;cookie='';const fl=await call('GET','/api/feedback-admin',undefined,{'x-admin-key':adminKey});L('fb list',fl);
if(fl.j&&fl.j.responses){const id=fl.j.responses.at(-1).id;L('fb delete',await call('DELETE','/api/feedback-admin?id='+id,undefined,{'x-admin-key':adminKey}));}
cookie=sv;L('delete acct',await call('POST','/api/auth/delete',{password:pw}));
L('login after',await call('POST','/api/auth/login',{email,password:pw}));
console.log(out.join('\n'));
