let data=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function getData(){
  try {
    const r=await fetch('/.netlify/functions/quiz-data',{cache:'no-store'});
    if(r.ok){const d=await r.json();if(d?.characters)return d;}
  } catch(e) {}
  const r=await fetch('./config.json');
  return await r.json();
}
function activate(){
  $('loginPanel')?.classList.add('hidden');
  $('editorPanel').classList.remove('hidden');
  renderAll();
}
function renderAll(){
  $('siteTitle').value=data.siteTitle||'';
  $('introText').value=data.intro||'';
  renderHeroImage();renderCharacters();renderQuestions();
}
function renderHeroImage(){
  const el=$('heroPreview');
  el.innerHTML=data.heroImage?`<img src="${data.heroImage}" alt="">`:'NO COVER IMAGE';
  $('heroImageInput').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    data.heroImage=await resizeImage(f);renderHeroImage();
  };
  $('clearHeroImage').onclick=()=>{data.heroImage='';renderHeroImage();};
}
function renderCharacters(){
  $('characterEditors').innerHTML=data.characters.map((c,i)=>`<article class="character-editor" data-char="${i}"><div><div class="image-preview" id="preview-${i}">${c.image?`<img src="${c.image}" alt="">`:esc(c.initial||c.name[0])}</div><div class="upload-row"><input type="file" accept="image/*" data-image="${i}"><button type="button" class="delete-image" data-clear="${i}">ลบรูปภาพ</button></div></div><div><h3>${i+1}. ${esc(c.name)}</h3><label class="field">ชื่อ<input data-char-field="name" data-i="${i}" value="${esc(c.name)}"></label><label class="field">MBTI<input data-char-field="mbti" data-i="${i}" value="${esc(c.mbti)}"></label><label class="field">ชั้นปีและอายุ<input data-char-field="year" data-i="${i}" value="${esc(c.year)}"></label><label class="field">คำโปรย<input data-char-field="tagline" data-i="${i}" value="${esc(c.tagline)}"></label><label class="field">ข้อมูลตัวละคร<textarea data-char-field="bio" data-i="${i}" rows="3">${esc(c.bio)}</textarea></label><label class="field">คำพูดพิเศษเมื่อได้ผลลัพธ์<textarea data-char-field="quote" data-i="${i}" rows="3">${esc(c.quote)}</textarea></label></div></article>`).join('');
  $('characterEditors').querySelectorAll('[data-char-field]').forEach(el=>el.addEventListener('input',()=>{data.characters[+el.dataset.i][el.dataset.charField]=el.value;}));
  $('characterEditors').querySelectorAll('[data-image]').forEach(el=>el.addEventListener('change',async()=>{
    const f=el.files[0];if(!f)return;if(!f.type.startsWith('image/'))return alert('กรุณาเลือกไฟล์รูปภาพ');
    const resized=await resizeImage(f);data.characters[+el.dataset.image].image=resized;
    $(`preview-${el.dataset.image}`).innerHTML=`<img src="${resized}" alt="">`;
  }));
  $('characterEditors').querySelectorAll('[data-clear]').forEach(el=>el.addEventListener('click',()=>{
    const i=+el.dataset.clear;data.characters[i].image='';
    $(`preview-${i}`).textContent=data.characters[i].initial||data.characters[i].name[0];
  }));
}
function renderQuestions(){
  $('questionEditors').innerHTML=data.questions.map((q,qi)=>`<article class="question-editor"><h3>QUESTION ${String(qi+1).padStart(2,'0')}</h3><label>คำถาม<input data-q-text="${qi}" value="${esc(q.text)}"></label>${q.options.map((o,oi)=>`<div class="option-editor"><label>ตัวเลือก ${String.fromCharCode(65+oi)}<input style="width:100%;padding:10px;margin:7px 0;background:#0e1929;border:1px solid #40516a;color:#edf1f6;font:12px var(--thai)" data-opt-text="${qi},${oi}" value="${esc(o.text)}"></label><div class="score-grid">${data.characters.map((c,ci)=>`<label>${esc(c.name.split(' ')[0])}<input type="number" min="1" max="5" step="1" data-score="${qi},${oi},${ci}" value="${Number(o.scores[ci]??1)}"></label>`).join('')}</div></div>`).join('')}</article>`).join('');
  $('questionEditors').querySelectorAll('[data-q-text]').forEach(el=>el.addEventListener('input',()=>data.questions[+el.dataset.qText].text=el.value));
  $('questionEditors').querySelectorAll('[data-opt-text]').forEach(el=>el.addEventListener('input',()=>{const [q,o]=el.dataset.optText.split(',').map(Number);data.questions[q].options[o].text=el.value;}));
  $('questionEditors').querySelectorAll('[data-score]').forEach(el=>el.addEventListener('input',()=>{const [q,o,c]=el.dataset.score.split(',').map(Number);data.questions[q].options[o].scores[c]=Math.max(1,Math.min(5,Number(el.value)||1));}));
}
function resizeImage(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onerror=reject;
    reader.onload=()=>{
      const img=new Image();img.onerror=reject;
      img.onload=()=>{
        const max=1400,scale=Math.min(1,max/Math.max(img.width,img.height));
        const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL('image/jpeg',.82));
      };img.src=reader.result;
    };reader.readAsDataURL(file);
  });
}
async function save(){
  data.siteTitle=$('siteTitle').value;data.intro=$('introText').value;
  $('saveMessage').textContent='กำลังบันทึก…';
  try{
    const r=await fetch('/.netlify/functions/quiz-data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    const contentType=r.headers.get('content-type')||'';
    if(!contentType.includes('application/json')){
      const body=(await r.text()).slice(0,180);
      throw new Error('เซิร์ฟเวอร์ส่งหน้าเว็บกลับมาแทนข้อมูล JSON (HTTP '+r.status+'). Netlify Function อาจยังไม่ถูกเผยแพร่: '+body);
    }
    const contentType=r.headers.get('content-type')||'';
    if(!contentType.includes('application/json')){
      const body=(await r.text()).slice(0,180);
      throw new Error('เซิร์ฟเวอร์ส่งหน้าเว็บกลับมาแทนข้อมูล JSON (HTTP '+r.status+'). Netlify Function อาจยังไม่ถูกเผยแพร่: '+body);
    }
    const result=await r.json();
    if(!r.ok)throw new Error(result.error||'บันทึกไม่สำเร็จ');
    $('saveMessage').textContent='บันทึกเรียบร้อยแล้ว เว็บไซต์หน้าแบบทดสอบได้รับการอัปเดตแล้ว';
  }catch(e){$('saveMessage').textContent='บันทึกไม่สำเร็จ: '+e.message;}
}
function tabs(name){
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));
  ['general','characters','questions'].forEach(n=>$(`${n}Tab`).classList.toggle('hidden',n!==name));
}
$('saveBtn').addEventListener('click',save);
$('reloadBtn').addEventListener('click',async()=>{data=await getData();renderAll();$('saveMessage').textContent='โหลดข้อมูลล่าสุดแล้ว';});
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>tabs(b.dataset.tab)));
(async()=>{
  try{data=await getData();activate();}
  catch(e){$('editorPanel').classList.remove('hidden');$('saveMessage').textContent='โหลดข้อมูลไม่สำเร็จ: '+e.message;}
})();
