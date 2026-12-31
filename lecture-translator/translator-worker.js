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
    const input=String(m.text||'').trim();
    if(!input)throw Error('لا يوجد نص قابل للترجمة.');
    const variants=[{input,beams:5},{input,beams:1}];
    if(/[A-Z]{3,}/.test(input)&&input===input.toUpperCase()&&/[A-Z]/.test(input)){
      const normalized=input.charAt(0)+input.slice(1).toLowerCase();
      if(normalized!==input)variants.push({input:normalized,beams:1},{input:normalized,beams:4});
    }
    for(const variant of variants){
      const r=await p(variant.input,{max_new_tokens:400,min_new_tokens:1,num_beams:variant.beams,do_sample:false});
      const translated=r?.[0]?.translation_text??r?.[0]?.generated_text;
      if(typeof translated==='string'&&translated.trim()){
        self.postMessage({id:m.id,result:translated.trim()});return;
      }
    }
    throw Error('أعاد محرك الترجمة نصًا فارغًا بعد المحاولات.');
  }catch(e){self.postMessage({id:m.id,error:e?.message||String(e)});}
};
