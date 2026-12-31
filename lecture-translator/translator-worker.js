let pipe;
async function getPipe(){
  if(pipe)return pipe;
  const {pipeline,env}=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2");
  env.allowLocalModels=false;
  env.useBrowserCache=true;
  if(env.backends?.onnx?.wasm){env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;}
  pipe=await pipeline("translation","Xenova/opus-mt-en-ar",{device:"wasm",dtype:"q8",progress_callback:p=>self.postMessage({type:"progress",status:p.status,progress:p.progress,file:p.file})});
  return pipe;
}
self.onmessage=async ({data:m})=>{
  try{
    const p=await getPipe();
    if(m.type==="init"){self.postMessage({id:m.id,result:true});return;}
    if(m.type!=="translate")throw Error("Unknown operation");
    const r=await p(m.text,{max_new_tokens:512,num_beams:1,do_sample:false});
    const translated=r?.[0]?.translation_text;
    if(typeof translated!=="string"||!translated.trim())throw Error("أعاد محرك الترجمة نصًا فارغًا.");
    self.postMessage({id:m.id,result:translated});
  }catch(e){self.postMessage({id:m.id,error:e?.message||String(e)});}
};
