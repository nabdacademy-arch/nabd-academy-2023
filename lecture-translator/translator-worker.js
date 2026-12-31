import {pipeline,env} from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js';
env.allowLocalModels=false;
env.useBrowserCache=true;
env.backends.onnx.wasm.numThreads=1;
let pipe;
async function getPipe(){
  if(pipe)return pipe;
  pipe=await pipeline('translation','Xenova/opus-mt-en-ar',{
    quantized:true,revision:'4579dadac67167186938fa6838f648b0df0e7971',
    progress_callback:p=>self.postMessage({type:'progress',status:p.status,progress:p.progress,file:p.file})
  });
  return pipe;
}
self.onmessage=async ({data:m})=>{
  try{
    const p=await getPipe();
    if(m.type==='init'){self.postMessage({id:m.id,result:true});return;}
    if(m.type!=='translate')throw Error('Unknown operation');
    const r=await p(m.text,{max_new_tokens:400,num_beams:5,do_sample:false});
    const translated=r?.[0]?.translation_text;
    if(typeof translated!=='string'||!translated.trim())throw Error('أعاد محرك الترجمة نصًا فارغًا.');
    self.postMessage({id:m.id,result:translated});
  }catch(e){self.postMessage({id:m.id,error:e?.message||String(e)});}
};
