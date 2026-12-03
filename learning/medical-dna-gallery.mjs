/* Fixed local assets from the already licensed Atlas HD catalog. No external image fetch until the user opens a source link. */
const MEDIA=[
 {id:'heart',ar:'القلب وتدفق الدم',en:'Heart and blood flow',file:'heart.webp',source:'https://commons.wikimedia.org/wiki/File:Blausen_0452_Heart_BloodFlow.png',credit:'BruceBlaus · CC BY 3.0'},
 {id:'blood',ar:'مسحة دم بشرية — صورة مجهرية',en:'Human blood smear — micrograph',file:'blood.webp',source:'https://commons.wikimedia.org/wiki/File:Human_Blood_Smear.png',credit:'DocImages · CC0'},
 {id:'neuron',ar:'الخلية العصبية متعددة الأقطاب',en:'Multipolar neuron',file:'neuron.webp',source:'https://commons.wikimedia.org/wiki/File:Blausen_0657_MultipolarNeuron.png',credit:'BruceBlaus · CC BY 3.0'},
 {id:'neuron-photo',ar:'صورة مجهرية للخلية العصبية',en:'Human neuron micrograph',file:'neuron-photo.webp',source:'https://commons.wikimedia.org/wiki/File:Human_neuron.jpg',credit:'Nohara shiro · CC BY 4.0'},
 {id:'diffusion',ar:'الانتشار عبر غشاء الخلية',en:'Diffusion across the cell membrane',file:'diffusion.webp',source:'https://commons.wikimedia.org/wiki/File:0305_Simple_Diffusion_Across_Plasma_Membrane_labeled.jpg',credit:'OpenStax · CC BY 3.0'},
 {id:'asthma',ar:'توضيح الربو والمجاري الهوائية',en:'Asthma and airways illustration',file:'asthma-ar.webp',enFile:'asthma-en.webp',source:'https://commons.wikimedia.org/wiki/File:Asthma_attack-illustration_NIH-ar.jpg',enSource:'https://commons.wikimedia.org/wiki/File:Asthma_attack-illustration_NIH.jpg',credit:'NIH/NHLBI · Public domain'}
];
const $=id=>document.getElementById(id),lang=()=>document.documentElement.lang==='en'?'en':'ar',t=(a,b)=>lang()==='ar'?a:b;
const n=(tag,s,cls)=>{const e=document.createElement(tag);if(s!==undefined)e.textContent=s;if(cls)e.className=cls;return e;};
let zoom=1,active=null,lastFocus=null;
const path=item=>'../atlas/media-hd/'+(lang()==='en'&&item.enFile?item.enFile:item.file);
const source=item=>lang()==='en'&&item.enSource?item.enSource:item.source;
const dialog=$('dna-image-dialog'),full=$('dna-image-full');
function applyZoom(){full.style.width=(zoom*100)+'%';$('dna-zoom-in').disabled=zoom>=3;$('dna-zoom-out').disabled=zoom<=1;}
function fillDialog(){if(!active)return;$('dna-image-title').textContent=active[lang()];full.src=path(active);full.alt=active[lang()];$('dna-image-credit').textContent=active.credit+' · '+t('نسخة WebP محسّنة','Optimized WebP copy');$('dna-image-original').href=source(active);applyZoom();}
function open(item,trigger){active=item;lastFocus=trigger;zoom=1;fillDialog();dialog.showModal();}
function render(){const box=$('dna-gallery');box.replaceChildren();for(const item of MEDIA){const card=n('figure',undefined,'dna-visual-card'),btn=n('button',undefined,'dna-image-open');btn.type='button';btn.setAttribute('aria-label',t('كبّر: ','Enlarge: ')+item[lang()]);const img=n('img');img.src=path(item);img.alt=item[lang()];img.loading='lazy';img.decoding='async';img.width=600;img.height=360;img.addEventListener('error',()=>{btn.replaceChildren(n('span',t('الصورة غير متاحة دون حزمة أطلس','Image unavailable without Atlas pack')));btn.disabled=true;});btn.append(img);btn.addEventListener('click',()=>open(item,btn));const cap=n('figcaption');cap.append(n('strong',item[lang()]));const a=n('a',item.credit);a.href=source(item);a.target='_blank';a.rel='noopener noreferrer';cap.append(a);card.append(btn,cap);box.append(card);}if(dialog.open)fillDialog();$('dna-zoom-in').setAttribute('aria-label',t('تكبير','Zoom in'));$('dna-zoom-out').setAttribute('aria-label',t('تصغير','Zoom out'));}
$('dna-image-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{full.removeAttribute('src');active=null;lastFocus?.focus();});$('dna-zoom-in').addEventListener('click',()=>{zoom=Math.min(3,zoom+.25);applyZoom();});$('dna-zoom-out').addEventListener('click',()=>{zoom=Math.max(1,zoom-.25);applyZoom();});
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});render();
