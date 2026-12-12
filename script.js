"use strict";
// CORE START
function bytesToLatin1(bytes){let s="";const CH=8192;for(let i=0;i<bytes.length;i+=CH){s+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));}return s;}
function latin1ToBytes(s){const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)&255;return b;}
function parsePdfObjects(text){
  if(!text.startsWith("%PDF-"))throw new Error("not a PDF file (missing %PDF header)");
  if(/\/Encrypt\b/.test(text))throw new Error("encrypted PDFs are not supported");
  if(/\/ObjStm\b/.test(text)||/\/Type\s*\/XRef\b/.test(text))throw new Error("compressed object/xref streams are not supported by this offline merger");
  const objects=new Map();const re=/(\d+)\s+(\d+)\s+obj\b([\s\S]*?)\bendobj\b/g;let m;
  while((m=re.exec(text))!==null){objects.set(Number(m[1]),m[3]);}
  if(!objects.size)throw new Error("no readable PDF objects found");
  return objects;
}
function refsIn(s){const out=[];const re=/(\d+)\s+\d+\s+R\b/g;let m;while((m=re.exec(s))!==null)out.push(Number(m[1]));return out;}
function dictPart(body){const i=body.search(/\bstream\r?\n/);return i<0?body:body.slice(0,i);}
function getRef(body,key){const m=dictPart(body).match(new RegExp("/"+key+"\\s+(\\d+)\\s+\\d+\\s+R\\b"));return m?Number(m[1]):null;}
function getRaw(body,key){
  const d=dictPart(body);const m=d.match(new RegExp("/"+key+"\\s+(\\[[^\\]]*\\]|\\d+\\s+\\d+\\s+R|/\\w+|-?\\d+(?:\\.\\d+)?)"));
  return m?m[1]:null;
}
function collectPages(objects){
  let catalog=null;
  for(const [num,body] of objects){if(/\/Type\s*\/Catalog\b/.test(dictPart(body))){catalog=num;break;}}
  if(catalog===null)throw new Error("PDF catalog not found");
  const pagesRoot=getRef(objects.get(catalog),"Pages");
  if(pagesRoot===null)throw new Error("PDF page tree not found");
  const pages=[];const seen=new Set();
  function walk(num,inherited){
    if(seen.has(num))throw new Error("circular page tree");
    seen.add(num);
    const body=objects.get(num);if(body===undefined)throw new Error("missing PDF object "+num);
    const inh=Object.assign({},inherited);
    ["MediaBox","CropBox","Resources","Rotate"].forEach(k=>{const v=getRaw(body,k);if(v!==null)inh[k]=v;});
    if(/\/Type\s*\/Page\b/.test(dictPart(body))&&!/\/Type\s*\/Pages\b/.test(dictPart(body))){pages.push({num,inherited:inh});return;}
    const kidsMatch=dictPart(body).match(/\/Kids\s*\[([\s\S]*?)\]/);
    if(!kidsMatch)throw new Error("page tree node has no Kids");
    const kids=refsIn(kidsMatch[1]);if(!kids.length)throw new Error("empty page tree node");
    kids.forEach(k=>walk(k,inh));
  }
  walk(pagesRoot,{});
  if(!pages.length)throw new Error("no pages found");
  return pages;
}
function rewriteRefs(body,map){
  const si=body.search(/\bstream\r?\n/);
  const head=si<0?body:body.slice(0,si),tail=si<0?"":body.slice(si);
  return head.replace(/(\d+)\s+\d+\s+R\b/g,(whole,n)=>{
    const mapped=map.get(Number(n));
    return mapped===undefined?whole:mapped+" 0 R";
  })+tail;
}
function mergePdfBytes(listOfBytes){
  if(!Array.isArray(listOfBytes)||listOfBytes.length<2)throw new Error("choose at least two PDFs");
  const docs=listOfBytes.map(b=>{const text=bytesToLatin1(b);const objects=parsePdfObjects(text);return{objects,pages:collectPages(objects)};});
  // New numbering: 1=Catalog, 2=Pages, then every copied object.
  const outObjects=new Map();let next=3;const pageNewNums=[];
  docs.forEach(doc=>{
    const pageSet=new Set(doc.pages.map(p=>p.num));
    // Skip catalog and page-tree (Pages) nodes; copy pages + everything else.
    const skip=new Set();
    for(const [num,body] of doc.objects){
      const d=dictPart(body);
      if(/\/Type\s*\/Catalog\b/.test(d)||/\/Type\s*\/Pages\b/.test(d))skip.add(num);
    }
    const map=new Map();
    for(const num of doc.objects.keys()){if(!skip.has(num))map.set(num,next++);}
    // Inherited attributes may reference objects (e.g. Resources): they are in map already.
    doc.pages.forEach(p=>pageNewNums.push(map.get(p.num)));
    for(const [num,body] of doc.objects){
      if(skip.has(num))continue;
      let b=body;
      if(pageSet.has(num)){
        const page=doc.pages.find(p=>p.num===num);
        // Inject inherited attributes the page itself lacks, before closing >> of its dict.
        let inject="";
        ["MediaBox","CropBox","Resources","Rotate"].forEach(k=>{
          if(getRaw(b,k)===null&&page.inherited[k]!==undefined)inject+=" /"+k+" "+page.inherited[k];
        });
        const si=b.search(/\bstream\r?\n/);const head=si<0?b:b.slice(0,si),tail=si<0?"":b.slice(si);
        let h=head;
        if(/\/Parent\s+\d+\s+\d+\s+R\b/.test(h))h=h.replace(/\/Parent\s+\d+\s+\d+\s+R\b/,"/Parent 2 0 R");
        else h=h.replace(/>>\s*$/," /Parent 2 0 R >>");
        if(inject)h=h.replace(/>>\s*$/ ,inject+" >>");
        b=h+tail;
      }
      outObjects.set(map.get(num),rewriteRefs(b,map));
    }
  });
  outObjects.set(1,"<< /Type /Catalog /Pages 2 0 R >>");
  outObjects.set(2,"<< /Type /Pages /Kids ["+pageNewNums.map(n=>n+" 0 R").join(" ")+"] /Count "+pageNewNums.length+" >>");
  const maxNum=next-1;
  let pdf="%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";const offsets=new Array(maxNum+1).fill(0);
  for(let n=1;n<=maxNum;n++){
    offsets[n]=pdf.length;
    pdf+=n+" 0 obj\n"+(outObjects.get(n)||"<<>>").trim()+"\nendobj\n";
  }
  const xrefAt=pdf.length;
  pdf+="xref\n0 "+(maxNum+1)+"\n0000000000 65535 f \n";
  for(let n=1;n<=maxNum;n++)pdf+=String(offsets[n]).padStart(10,"0")+" 00000 n \n";
  pdf+="trailer\n<< /Size "+(maxNum+1)+" /Root 1 0 R >>\nstartxref\n"+xrefAt+"\n%%EOF\n";
  return latin1ToBytes(pdf);
}
function estimatePages(bytes){
  try{return collectPages(parsePdfObjects(bytesToLatin1(bytes))).length;}
  catch(e){return null;}
}
// CORE END

const $=id=>document.getElementById(id);
let files=[]; // {file, bytes, pages, error}
function fmtSize(n){return n<1024?n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(2)+" MB";}
function render(){
  $("list").innerHTML="";
  files.forEach((f,i)=>{
    const div=document.createElement("div");div.className="file";
    const b=document.createElement("b");b.textContent=(i+1)+". "+f.file.name;div.appendChild(b);
    const meta=document.createElement("span");meta.className="meta";
    meta.textContent=fmtSize(f.file.size)+(f.error?" — "+f.error:" — "+f.pages+" page(s)");
    if(f.error)meta.style.color="#a00";div.appendChild(meta);
    [["Up",()=>move(i,-1)],["Down",()=>move(i,1)],["Remove",()=>{files.splice(i,1);render();}]].forEach(([label,fn])=>{
      const btn=document.createElement("button");btn.textContent=label;btn.onclick=fn;div.appendChild(btn);
    });
    $("list").appendChild(div);
  });
  $("merge").disabled=!(files.length>=2&&files.every(f=>!f.error));
}
function move(i,d){const j=i+d;if(j<0||j>=files.length)return;[files[i],files[j]]=[files[j],files[i]];render();}
async function addFiles(fileList){
  $("msg").textContent="";$("ok").textContent="";
  for(const file of fileList){
    if(!/\.pdf$/i.test(file.name)&&file.type!=="application/pdf"){$("msg").textContent="Skipped non-PDF file: "+file.name;continue;}
    if(file.size===0){$("msg").textContent="Skipped empty file: "+file.name;continue;}
    if(file.size>50*1048576){$("msg").textContent="File too large (50 MB limit): "+file.name;continue;}
    const bytes=new Uint8Array(await file.arrayBuffer());
    let pages=null,error=null;
    try{pages=collectPages(parsePdfObjects(bytesToLatin1(bytes))).length;}
    catch(e){error=e.message;}
    files.push({file,bytes,pages,error});
  }
  render();
}
$("drop").addEventListener("click",()=>$("picker").click());
$("drop").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();$("picker").click();}});
$("picker").addEventListener("change",e=>{addFiles(e.target.files);e.target.value="";});
["dragover","dragenter"].forEach(ev=>$("drop").addEventListener(ev,e=>{e.preventDefault();$("drop").classList.add("over");}));
["dragleave","drop"].forEach(ev=>$("drop").addEventListener(ev,e=>{e.preventDefault();$("drop").classList.remove("over");}));
$("drop").addEventListener("drop",e=>addFiles(e.dataTransfer.files));
$("clear").onclick=()=>{files=[];$("msg").textContent="";$("ok").textContent="";render();};
$("merge").onclick=()=>{
  $("msg").textContent="";$("ok").textContent="";
  try{
    const merged=mergePdfBytes(files.map(f=>f.bytes));
    let name=$("outname").value.trim()||"merged.pdf";
    if(!/\.pdf$/i.test(name))name+=".pdf";
    const url=URL.createObjectURL(new Blob([merged],{type:"application/pdf"}));
    const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
    const total=files.reduce((s,f)=>s+f.pages,0);
    $("ok").textContent="Merged "+files.length+" files ("+total+" pages) into "+name+" ("+fmtSize(merged.length)+"). Open it to verify before relying on it.";
  }catch(e){$("msg").textContent="Merge failed: "+e.message;}
};
render();
