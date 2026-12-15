const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const js = fs.readFileSync(path.join(__dirname,'../assets/js/quality-director.js'),'utf8');
const logic = js.slice(js.indexOf('const closingExams='),js.indexOf('function editExam'));
function panel(write,read,consent=true){
  const actions=new Map(), messages=[], calls=[];
  const node=()=>({append(){},replaceChildren(){}});
  const exam={id:'exam',status:'published',closes_at:'2100-01-01'};
  const client={from(){
    let op='read';
    const filters={};
    return {
      update(values){assert.equal(values.status,'closed');op='write';return this;},
      eq(k,v){filters[k]=v;return this;},select(){return this;},
      maybeSingle(){
        calls.push(op);
        assert.equal(filters.created_by,'owner');
        assert.equal(filters.id,'exam');
        if(op==='write')assert.equal(filters.status,'published');
        return op==='write'?write():read();
      }
    };
  }};
  const ctx=vm.createContext({director:{id:'owner'},client,window:{confirm:()=>consent},exams:[exam],
    $:node,el:node,isoDate:()=>'',btn:(label,action)=>{actions.set(label,action);return node();},
    status:(_,text,kind)=>messages.push({text,kind}),loadExams:async()=>calls.push('refresh')});
  vm.runInContext(logic,ctx);ctx.renderExams();
  return {click:actions.get('إغلاق الامتحان الآن'),calls,messages};
}
const closed=()=>({data:{status:'closed'}});
test('normal confirmation updates once, cancellation does nothing',async()=>{
  const p=panel(closed);await Promise.all([p.click(),p.click()]);
  assert.deepEqual(p.calls,['write','refresh']);assert.equal(p.messages.at(-1).kind,'success');
  const cancelled=panel(closed,null,false);await cancelled.click();assert.deepEqual(cancelled.calls,[]);
});
test('lost write receipt is reconciled with a read and no second write',async()=>{
  const p=panel(()=>Promise.reject(Error('offline')),closed);
  await p.click();assert.deepEqual(p.calls,['write','read','refresh']);assert.equal(p.messages.at(-1).kind,'success');
});
test('zero affected rows, a missing record and a failed read cannot confirm closure',async()=>{
  for(const read of [()=>({data:{status:'published'}}),()=>({data:null}),()=>Promise.reject(Error('offline'))]){
    const p=panel(()=>({data:null}),read);await p.click();
    assert.deepEqual(p.calls,['write','read']);assert.equal(p.messages.at(-1).kind,'error');
  }
});

const deleteLogic = js.slice(js.indexOf('async function deleteExam('),js.indexOf('const closingExams='));
async function deletePanel({rpcReply,refresh,sourcePath='lecture.pdf'}){
  const messages=[],calls=[],trigger={disabled:false};
  const context=vm.createContext({
    director:{id:'owner'},editingId:null,trigger,window:{confirm:()=>true},
    client:{rpc:async(name,args)=>{calls.push([name,args]);return rpcReply;}},
    resetBuilder(){},loadExams:async()=>{calls.push(['refresh']);if(refresh)throw Error('offline');},
    status:(_,text,kind)=>messages.push({text,kind})
  });
  vm.runInContext(deleteLogic+';globalThis.runDelete=deleteExam;',context);
  await context.runDelete({id:'exam',title:'Sample',source_path:sourcePath},trigger);
  return {messages,calls,trigger};
}
test('confirmed deletion remains successful when the exam list refresh is offline',async()=>{
  const p=await deletePanel({
    rpcReply:{data:{ok:true,exam_id:'exam',deleted_exams:1,deleted_submissions:2,deleted_proctor_events:1}},
    refresh:true
  });
  const final=p.messages.at(-1);
  assert.equal(final.kind,'success');
  assert.match(final.text,/تم حذف الامتحان/);
  assert.match(final.text,/احتُفظ بملف PDF المرتبط/);
  assert.match(final.text,/تعذّر تحديث قائمة الامتحانات/);
  assert.equal(JSON.stringify(p.calls),JSON.stringify([['nabd_quality_delete_exam',{p_exam:'exam'}],['refresh']]));
  assert.equal(p.trigger.disabled,false);
});
test('an unconfirmed delete is never reported as completed',async()=>{
  const p=await deletePanel({rpcReply:{error:{message:'offline'},data:null},refresh:false});
  const final=p.messages.at(-1);
  assert.equal(final.kind,'error');
  assert.doesNotMatch(final.text,/تم حذف الامتحان/);
  assert.equal(p.calls.length,1);
  assert.equal(p.trigger.disabled,false);
});
