// Persist learning progress locally
const checkboxes = [...document.querySelectorAll('.checklist input[type="checkbox"]')];
function updateProgress() {
  if (!checkboxes.length) return;
  const checked = checkboxes.filter(c => c.checked).length;
  const percent = Math.round((checked / checkboxes.length) * 100);
  const track = document.querySelector('.progress-track span');
  const value = document.querySelector('#progressValue');
  if (track) track.style.width = percent + '%';
  if (value) value.textContent = percent;
}
checkboxes.forEach((box, i) => {
  box.checked = localStorage.getItem(location.pathname + ':check:' + i) === '1';
  box.addEventListener('change', () => {
    localStorage.setItem(location.pathname + ':check:' + i, box.checked ? '1' : '0');
    updateProgress();
  });
});
updateProgress();

// Generic quiz scoring
document.querySelectorAll('.quiz-check').forEach(button => {
  button.addEventListener('click', () => {
    const box = button.closest('.quiz-box');
    const correct = box.dataset.answer;
    const selected = box.querySelector('input[type="radio"]:checked');
    const result = box.querySelector('.quiz-result');
    if (!selected) {
      result.textContent = 'Choose an answer first.';
      result.className = 'quiz-result incorrect';
      return;
    }
    const explanation = box.dataset.explanation || '';
    if (selected.value === correct) {
      result.textContent = 'Correct. ' + explanation;
      result.className = 'quiz-result correct';
    } else {
      result.textContent = 'Not quite. ' + explanation;
      result.className = 'quiz-result incorrect';
    }
  });
});

// Numerical circuit-network questions
document.querySelectorAll('.numeric-check').forEach(button => {
  button.addEventListener('click', () => {
    const group = button.closest('.numeric-question');
    const answers = [...group.querySelectorAll('.numeric-answer')];
    let correctCount = 0;
    answers.forEach(input => {
      const result = input.parentElement.querySelector('.quiz-result');
      const value = Number(input.value);
      if (input.value.trim() === '' || !Number.isFinite(value)) {
        result.textContent = 'Enter a numerical answer.';
        result.className = 'quiz-result incorrect';
        return;
      }
      const expected = Number(input.dataset.answer);
      const tolerance = Number(input.dataset.tolerance || 0.01);
      if (Math.abs(value - expected) <= tolerance) {
        result.textContent = 'Correct.';
        result.className = 'quiz-result correct';
        correctCount += 1;
      } else {
        result.textContent = 'Not quite. Recheck the network reduction and units.';
        result.className = 'quiz-result incorrect';
      }
    });
    group.querySelector('.numeric-scores').textContent = `${correctCount} of ${answers.length} correct.`;
  });
});

// Interactive series-RLC phasor laboratory
const canvas = document.getElementById('phasorCanvas');
if (canvas) {
  const inputs = ['voltage','resistance','inductance','capacitance','frequency'].map(id => document.getElementById(id));
  function polarRect(r, angleDeg) {
    const a = angleDeg * Math.PI / 180;
    return { re:r*Math.cos(a), im:r*Math.sin(a) };
  }
  function calc() {
    const V = Number(document.getElementById('voltage').value);
    const R = Number(document.getElementById('resistance').value);
    const L = Number(document.getElementById('inductance').value)*1e-3;
    const C = Number(document.getElementById('capacitance').value)*1e-6;
    const f = Number(document.getElementById('frequency').value);
    const XL = 2*Math.PI*f*L;
    const XC = 1/(2*Math.PI*f*C);
    const Zre = R;
    const Zim = XL-XC;
    const Zmag = Math.sqrt(Zre*Zre+Zim*Zim);
    const Zang = Math.atan2(Zim,Zre)*180/Math.PI;
    const Imag = V/Zmag;
    const Iang = -Zang;
    const coilMag = Imag*Math.sqrt(R*R+XL*XL);
    const coilAng = Iang + Math.atan2(XL,R)*180/Math.PI;
    const cMag = Imag*XC;
    const cAng = Iang-90;
    document.getElementById('xlOut').textContent = XL.toFixed(3)+' Ω';
    document.getElementById('xcOut').textContent = XC.toFixed(3)+' Ω';
    document.getElementById('zOut').textContent = Zmag.toFixed(3)+'∠'+Zang.toFixed(3)+'° Ω';
    document.getElementById('iOut').textContent = Imag.toFixed(3)+'∠'+Iang.toFixed(3)+'° A';
    document.getElementById('vcOut').textContent = coilMag.toFixed(3)+'∠'+coilAng.toFixed(3)+'° V';
    document.getElementById('vcapOut').textContent = cMag.toFixed(3)+'∠'+cAng.toFixed(3)+'° V';
    draw({V,Imag,Iang,coilMag,coilAng,cMag,cAng});
  }
  function draw(q) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0,0,w,h);
    const cx=w/2, cy=h/2;
    ctx.fillStyle='#fff'; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#cfd6e3'; ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(25,cy);ctx.lineTo(w-25,cy);ctx.moveTo(cx,15);ctx.lineTo(cx,h-15);ctx.stroke();
    ctx.fillStyle='#667085';ctx.font='14px Arial';
    ctx.fillText('real',w-58,cy-8);ctx.fillText('imaginary',cx+8,28);
    ctx.beginPath();ctx.arc(cx,cy,5,0,Math.PI*2);ctx.fill();
    const items=[
      {name:'VS',r:q.V,a:0,c:'#17162f'},
      {name:'I (× scale)',r:q.Imag,a:q.Iang,c:'#00a4c4'},
      {name:'Vcoil',r:q.coilMag,a:q.coilAng,c:'#d69a00'},
      {name:'VC',r:q.cMag,a:q.cAng,c:'#c43d4b'}
    ];
    const max=Math.max(...items.map(x=>x.r));
    const radius=Math.min(w,h)*0.42;
    ctx.font='14px Arial';ctx.lineWidth=3;
    items.forEach((item,index)=>{
      let visual=item.name.startsWith('I') ? item.r/max*radius*0.9 : item.r/max*radius;
      const p=polarRect(visual,item.a);
      ctx.strokeStyle=item.c;ctx.fillStyle=item.c;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+p.re,cy-p.im);ctx.stroke();
      const ex=cx+p.re,ey=cy-p.im;
      ctx.beginPath();ctx.arc(ex,ey,5,0,Math.PI*2);ctx.fill();
      ctx.fillText(item.name+' '+item.r.toFixed(2)+(item.name==='VS'?' V':item.name.startsWith('I')?' A':' V'),ex+8,ey+(index%2?14:-8));
    });
  }
  inputs.forEach(input=>input.addEventListener('input',calc));
  calc();
  const labCheck=document.getElementById('labCheck');
  if(labCheck)labCheck.addEventListener('click',()=>{
    const V=12,R=10,L=.05,C=100e-6,f=50;
    const XL=2*Math.PI*f*L,XC=1/(2*Math.PI*f*C);
    const Z=Math.sqrt(R*R+(XL-XC)*(XL-XC));
    const expected=V/Z;
    const answer=Number(document.getElementById('labAnswer').value);
    const result=document.getElementById('labResult');
    if(Math.abs(answer-expected)<=0.005){result.textContent='Correct — 0.632 A to three decimal places.';result.className='quiz-result correct'}
    else{result.textContent='Not yet. Recalculate Z = √(R²+(XL−XC)²), then I = V/Z.';result.className='quiz-result incorrect'}
  });
}
