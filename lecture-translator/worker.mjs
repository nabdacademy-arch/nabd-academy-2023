import {pipeline,env} from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js';
env.allowLocalModels=false;
env.useBrowserCache=true;
env.backends.onnx.wasm.numThreads=1;
let translator;
self.onmessage=async({data})=>{
  try{
    if(!translator)translator=await pipeline('translation','Xenova/opus-mt-en-ar',{quantized:true,revision:'4579dadac67167186938fa6838f648b0df0e7971',progress_callback:p=>self.postMessage({progress:p})});
    const result=await translator(data.text,{max_new_tokens:400,num_beams:5});
    self.postMessage({id:data.id,text:result[0].translation_text});
  }catch(e){self.postMessage({id:data.id,error:String(e.message||e)});}
};
