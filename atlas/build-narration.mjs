import {mkdirSync,writeFileSync,statSync,unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {clinicalCases} from './clinical-cases.mjs';
import {lessons} from './visual-data.mjs';
import {speechText} from './visual-audio.mjs';
const dir=new URL('./audio/',import.meta.url);mkdirSync(dir,{recursive:true});let count=0;
function make(id,lang,text){if(!/^[a-z0-9-]+$/.test(id)||!['ar','en'].includes(lang)||!text.trim())throw Error('Bad narration input');const base=new URL(id+'-'+lang,dir).pathname,wav=base+'.wav',mp3=base+'.mp3';execFileSync('espeak-ng',['-v',lang==='ar'?'ar':'en-us','-s','145','-w',wav,'--stdin'],{input:text,timeout:20000});execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',wav,'-ac','1','-ar','22050','-codec:a','libmp3lame','-b:a','48k',mp3],{timeout:20000});unlinkSync(wav);if(statSync(mp3).size<1000)throw Error('Empty narration: '+id);count++;}
for(const l of lessons)for(const lang of ['ar','en'])make('lesson-'+l.id,lang,[l.title[lang],l.desc[lang],...l.points[lang]].join('. '));
for(const c of clinicalCases)for(const lang of ['ar','en'])make('case-'+c.id,lang,speechText(c,lang));
writeFileSync(new URL('README.txt',dir),'NABD synthetic speech. Generated from public fictional case and educational lesson transcripts using eSpeak NG; not human recordings. No patient records. '+count+' files.\n');
console.log('Generated '+count+' MP3 files');