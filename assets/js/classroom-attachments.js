/* Private classroom attachments; never store signed URLs in teaching records. */
(function(root){
"use strict";
const bucket="nabd-classroom-files",limit=6*1024*1024,ttl=600;
const mime={pdf:"application/pdf",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",mp4:"video/mp4",webm:"video/webm"};
const uuid="[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const pathRE=new RegExp("^"+uuid+"/"+uuid+"/"+uuid+"\\.(pdf|pptx|mp4|webm)$");
function validPath(path){return typeof path==="string"&&pathRE.test(path)}
function typeFor(file){
 const ext=String(file?.name||"").split(".").pop().toLowerCase();
 if(!Object.hasOwn(mime,ext)||!Number.isInteger(file.size)||file.size<1||file.size>limit|| (file.type&&file.type!==mime[ext]))throw Error("INVALID_ATTACHMENT");
 return {ext,mime:mime[ext],name:String(file.name).replace(/[\u0000-\u001f\u007f]/g,"").slice(0,200)};
}
async function upload(db,file,course,lecturer,randomId){
 const type=typeFor(file),path=course+"/"+lecturer+"/"+randomId+"."+type.ext;
 if(!validPath(path)||!type.name)throw Error("INVALID_ATTACHMENT");
 const result=await db.storage.from(bucket).upload(path,file,{contentType:type.mime,cacheControl:"0",upsert:false});
 if(result.error)throw result.error;
 if(result.data?.path!==path)throw Error("UPLOAD_UNCONFIRMED");
 return {attachment_path:path,attachment_name:type.name};
}
async function signed(db,path,download=false){
 if(!validPath(path))throw Error("INVALID_ATTACHMENT");
 const result=await db.storage.from(bucket).createSignedUrl(path,ttl,download?{download:true}:{});
 if(result.error)throw result.error;
 const u=new URL(result.data?.signedUrl);if(u.protocol!=="https:"||u.username||u.password)throw Error("INVALID_SIGNED_URL");
 return u.href;
}
const api={bucket,limit,ttl,validPath,typeFor,upload,signed};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NABDClassroomFiles=Object.freeze(api);
})(typeof window!=="undefined"?window:globalThis);
