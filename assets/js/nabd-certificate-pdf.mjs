// Wrap the published artwork, byte-for-byte, in a standard printable A4 PDF.
// No remote libraries, new certificate data, or private storage access.
const maxBytes=12*1024*1024;
export function jpegSize(jpeg){
 if(!(jpeg instanceof Uint8Array)||jpeg.length<20||jpeg.length>maxBytes||
    jpeg[0]!==0xff||jpeg[1]!==0xd8||jpeg.at(-2)!==0xff||jpeg.at(-1)!==0xd9)throw new Error("Invalid JPEG");
 let pos=2;
 while(pos+3<jpeg.length){
  if(jpeg[pos++]!==0xff)break;
  while(jpeg[pos]===0xff)pos++;
  const marker=jpeg[pos++];
  if(marker===0xda||marker===0xd9||pos+1>=jpeg.length)break;
  const length=jpeg[pos]*256+jpeg[pos+1];
  if(length<2||pos+length>jpeg.length)break;
  if(marker===0xc0||marker===0xc1||marker===0xc2){
   if(length<8||jpeg[pos+2]!==8)break;
   const height=jpeg[pos+3]*256+jpeg[pos+4],width=jpeg[pos+5]*256+jpeg[pos+6],components=jpeg[pos+7];
   if(!width||!height||width*height>40_000_000||![1,3].includes(components))break;
   return {width,height,components};
  }
  pos+=length;
 }
 throw new Error("Unsupported JPEG");
}
export function buildCertificatePdf(jpeg){
 const {width,height,components}=jpegSize(jpeg),encoder=new TextEncoder(),parts=[],offsets=[0];
 let size=0;
 const add=value=>{const bytes=typeof value==="string"?encoder.encode(value):value;parts.push(bytes);size+=bytes.byteLength;};
 const object=(number,write)=>{offsets[number]=size;add(number+" 0 obj\n");write();add("\nendobj\n");};
 const [w,h]=width>=height?[841.89,595.28]:[595.28,841.89];
 const scale=Math.min((w-28.35)/width,(h-28.35)/height),iw=width*scale,ih=height*scale;
 const drawing=encoder.encode("q\n"+iw.toFixed(4)+" 0 0 "+ih.toFixed(4)+" "+((w-iw)/2).toFixed(4)+" "+((h-ih)/2).toFixed(4)+" cm\n/Art Do\nQ\n");
 add("%PDF-1.4\n");add(Uint8Array.of(37,226,227,207,211,10));
 object(1,()=>add("<< /Type /Catalog /Pages 2 0 R >>"));
 object(2,()=>add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
 object(3,()=>add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+w+" "+h+"] /Resources << /XObject << /Art 4 0 R >> >> /Contents 5 0 R >>"));
 object(4,()=>{add("<< /Type /XObject /Subtype /Image /Width "+width+" /Height "+height+" /ColorSpace "+(components===1?"/DeviceGray":"/DeviceRGB")+" /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpeg.byteLength+" >>\nstream\n");add(jpeg);add("\nendstream");});
 object(5,()=>{add("<< /Length "+drawing.byteLength+" >>\nstream\n");add(drawing);add("endstream");});
 const xref=size;
 add("xref\n0 6\n0000000000 65535 f \n");
 for(const offset of offsets.slice(1))add(String(offset).padStart(10,"0")+" 00000 n \n");
 add("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
 return new Blob(parts,{type:"application/pdf"});
}
export async function loadCertificatePdf(id,pageUrl,{signal,fetcher=fetch}={}){
 if(!/^[A-Z0-9][A-Z0-9_-]{2,79}$/.test(id))throw new Error("Invalid certificate ID");
 const page=new URL(pageUrl),url=new URL("assets/certificates/"+encodeURIComponent(id)+".jpg",page);
 const response=await fetcher(url,{signal,credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"});
 if(response.status===404||response.status===410)return null;
 if(!response.ok)throw new Error("Certificate image unavailable");
 const media=(response.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
 if(media!=="image/jpeg"||Number(response.headers.get("content-length"))>maxBytes)throw new Error("Invalid certificate asset");
 return buildCertificatePdf(new Uint8Array(await response.arrayBuffer()));
}
