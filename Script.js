// ─────────────────────────────────────────────
//  CALC//OS  —  script.js
//  Advanced Calculator Logic
// ─────────────────────────────────────────────

'use strict';

// ── STATE ──────────────────────────────────────
let expression  = '';
let justCalc    = false;
let angleMode   = 'DEG';   // 'DEG' | 'RAD'
let currentMode = 'standard';
let history     = [];

// ── DOM REFS ────────────────────────────────────
const exprEl    = document.getElementById('expressionLine');
const histLine  = document.getElementById('historyLine');
const histList  = document.getElementById('historyList');
const modeLabel = document.getElementById('modeLabel');
const angleLabel= document.getElementById('angleLabel');
const clockEl   = document.getElementById('clock');
const footerEl  = document.getElementById('footerExpr');
const hexEl     = document.getElementById('hexVal');
const binEl     = document.getElementById('binVal');
const octEl     = document.getElementById('octVal');
const waterLayer= document.getElementById('waterLayer');

// ── CLOCK ───────────────────────────────────────
function updateClock() {
  const now  = new Date();
  const hh   = String(now.getHours()).padStart(2,'0');
  const mm   = String(now.getMinutes()).padStart(2,'0');
  const ss   = String(now.getSeconds()).padStart(2,'0');
  clockEl.textContent = `${hh}:${mm}:${ss}`;
}
setInterval(updateClock, 1000);
updateClock();

// ── WATER RIPPLE ────────────────────────────────
document.addEventListener('click', (e) => {
  const ripple = document.createElement('div');
  ripple.className = 'ripple';

  const size = 60;

  ripple.style.cssText = `
    width:${size}px;
    height:${size}px;
    left:${e.clientX - size/2}px;
    top:${e.clientY - size/2}px;
  `;

  waterLayer.appendChild(ripple);

  setTimeout(()=>ripple.remove(),1300);
});

// ── BUTTON RIPPLE ───────────────────────────────
document.querySelectorAll('.btn').forEach(btn=>{
  btn.addEventListener('click',function(e){

    const r = document.createElement('span');
    r.className='btn-ripple';

    const rect = this.getBoundingClientRect();

    r.style.left=(e.clientX-rect.left)+'px';
    r.style.top =(e.clientY-rect.top)+'px';

    this.appendChild(r);

    setTimeout(()=>r.remove(),450);

  });
});

// ── KEYBOARD SUPPORT ────────────────────────────
document.addEventListener('keydown',(e)=>{

  const k=e.key;

  if('0123456789'.includes(k)){append(k);return;}

  if(['+','-','*','/','%','(',')','.'].includes(k)){
    append(k);
    return;
  }

  if(k==='Enter'||k==='='){calculate();return;}

  if(k==='Backspace'){backspace();return;}

  if(k==='Escape'){clearAll();return;}

  if(k==='^'){append('**');return;}

});

// ── MODE SWITCH ─────────────────────────────────
function setMode(mode){

  currentMode=mode;

  document.querySelectorAll('.tab')
  .forEach(t=>t.classList.remove('active'));

  document.querySelector(`[data-mode="${mode}"]`)
  .classList.add('active');

  document.getElementById('sciPanel').classList.add('hidden');
  document.getElementById('progPanel').classList.add('hidden');
  document.getElementById('statPanel').classList.add('hidden');

  const labels={
    standard:'MODE: STANDARD',
    scientific:'MODE: SCIENTIFIC',
    programmer:'MODE: PROGRAMMER',
    matrix:'MODE: STATISTICS'
  };

  modeLabel.textContent=labels[mode]||'MODE: STANDARD';

  if(mode==='scientific')
  document.getElementById('sciPanel').classList.remove('hidden');

  if(mode==='programmer')
  document.getElementById('progPanel').classList.remove('hidden');

  if(mode==='matrix')
  document.getElementById('statPanel').classList.remove('hidden');
}

// ── ANGLE TOGGLE ────────────────────────────────
function toggleAngle(){

  angleMode=angleMode==='DEG'?'RAD':'DEG';

  angleLabel.textContent=angleMode;

  angleLabel.style.color=
  angleMode==='RAD'?'#ff6b35':'';
}

// ── DISPLAY ─────────────────────────────────────
function updateDisplay(val){

  exprEl.textContent=val||'0';

  footerEl.textContent=
  val.length>30?val.slice(-30):val;

  if(currentMode==='programmer')
  updateProgrammerDisplay(val);
}

function updateProgrammerDisplay(val){

  try{

    const num=parseInt(eval(val||'0'));

    if(!isNaN(num)){

      hexEl.textContent='0x'+num.toString(16).toUpperCase();
      binEl.textContent=num.toString(2);
      octEl.textContent='0o'+num.toString(8);

    }

  }catch{}
}

// ── CORE ACTIONS ────────────────────────────────
function append(val){

  if(justCalc){

    if(['+','-','*','/','^','%','**']
    .some(op=>val.startsWith(op))){

      justCalc=false;

    }else{

      expression='';
      justCalc=false;

    }

  }

  expression+=val;

  exprEl.classList.remove('error','result-flash');

  updateDisplay(formatExpression(expression));
}

function insertFn(fn){

  if(justCalc){
    expression='';
    justCalc=false;
  }

  expression+=fn;

  updateDisplay(formatExpression(expression));
}

function backspace(){

  if(justCalc){
    clearAll();
    return;
  }

  expression=expression.slice(0,-1);

  updateDisplay(formatExpression(expression)||'0');
}

function clearAll(){

  expression='';
  justCalc=false;

  exprEl.classList.remove('error','result-flash');

  updateDisplay('0');

  histLine.textContent='—';
}

// ── CALCULATE ───────────────────────────────────
function calculate(){

  if(!expression)return;

  const original=expression;

  try{

    let expr=preprocessExpression(expression);

    let result=new Function(`return (${expr})`)();

    if(typeof result!=='number')
    throw new Error('Invalid');

    if(!isFinite(result))
    throw new Error('Infinity');

    const displayResult=formatResult(result);

    histLine.textContent=formatExpression(original)+' =';

    expression=String(result);

    justCalc=true;

    updateDisplay(displayResult);

    addToHistory(
      formatExpression(original),
      displayResult
    );

  }

  catch{

    exprEl.classList.add('error');

    exprEl.textContent='SYNTAX ERROR';

    setTimeout(()=>{

      exprEl.classList.remove('error');

      updateDisplay(formatExpression(expression));

    },1200);
  }
}

// ── EXPRESSION PREPROCESS ───────────────────────
function preprocessExpression(expr){

  let e=expr;

  // constants
  e=e.replace(/π/g,'Math.PI');
  e=e.replace(/\be\b/g,'Math.E');

  // powers
  e=e.replace(/\^/g,'**');

  // scientific
  e=e.replace(/sin\(/g,'Math.sin(');
  e=e.replace(/cos\(/g,'Math.cos(');
  e=e.replace(/tan\(/g,'Math.tan(');

  e=e.replace(/asin\(/g,'Math.asin(');
  e=e.replace(/acos\(/g,'Math.acos(');
  e=e.replace(/atan\(/g,'Math.atan(');

  e=e.replace(/log\(/g,'Math.log10(');
  e=e.replace(/ln\(/g,'Math.log(');

  e=e.replace(/√\(/g,'Math.sqrt(');
  e=e.replace(/∛\(/g,'Math.cbrt(');

  e=e.replace(/abs\(/g,'Math.abs(');

  // factorial
  e=e.replace(/(\d+)!/g,(_,n)=>`factorial(${n})`);

  // DEG conversion
  if(angleMode==='DEG'){

    e=e.replace(/Math\.(sin|cos|tan)\(([^)]*)\)/g,
    (_,fn,arg)=>`Math.${fn}(Math.PI/180*(${arg}))`);

  }

  // programmer ops
  e=e.replace(/\bAND\b/g,'&')
     .replace(/\bOR\b/g,'|')
     .replace(/\bXOR\b/g,'^')
     .replace(/\bNOT\b\s*(\w+)/g,'(~$1)');

  return e;
}

// ── FORMAT ──────────────────────────────────────
function formatExpression(expr){

  return expr
  .replace(/Math\.PI/g,'π')
  .replace(/Math\.E/g,'e')
  .replace(/\*\*/g,'^')
  .replace(/\*/g,'×');
}

function formatResult(num){

  if(Number.isInteger(num)&&Math.abs(num)<1e15)
  return String(num);

  if(Math.abs(num)>=1e12||(Math.abs(num)<1e-6&&num!==0))
  return num.toExponential(6);

  return parseFloat(num.toPrecision(12)).toString();
}

// ── FACTORIAL ───────────────────────────────────
function factorial(n){

  n=Math.round(n);

  if(n<0)throw new Error('Negative factorial');

  if(n>170)return Infinity;

  if(n<=1)return 1;

  let r=1;

  for(let i=2;i<=n;i++)r*=i;

  return r;
}

// ── HISTORY ─────────────────────────────────────
function addToHistory(expr,result){

  history.unshift({expr,result});

  if(history.length>20)
  history.pop();

  renderHistory();
}

function renderHistory(){

  histList.innerHTML='';

  history.forEach(({expr,result})=>{

    const el=document.createElement('div');

    el.className='history-entry';

    el.innerHTML=
    `<span>${expr}</span><span>= ${result}</span>`;

    el.onclick=()=>{

      expression=result;

      justCalc=true;

      updateDisplay(result);

    };

    histList.appendChild(el);

  });
}

// ── STATISTICS ──────────────────────────────────
function calcStats(){

  const raw=
  document.getElementById('statData').value;

  const nums=
  raw.split(/[,\s]+/)
  .map(Number)
  .filter(n=>!isNaN(n));

  const out=
  document.getElementById('statResults');

  if(nums.length===0){

    out.innerHTML='No valid numbers';

    return;
  }

  const n=nums.length;

  const sum=
  nums.reduce((a,b)=>a+b,0);

  const mean=sum/n;

  const sorted=[...nums].sort((a,b)=>a-b);

  const median=
  n%2===0
  ?(sorted[n/2-1]+sorted[n/2])/2
  :sorted[Math.floor(n/2)];

  const variance=
  nums.reduce((a,x)=>a+(x-mean)**2,0)/n;

  const stdDev=Math.sqrt(variance);

  const range=sorted[n-1]-sorted[0];

  out.innerHTML=`
  Mean: ${formatResult(mean)}<br>
  Median: ${formatResult(median)}<br>
  Std Dev: ${formatResult(stdDev)}<br>
  Variance: ${formatResult(variance)}<br>
  Min: ${sorted[0]}<br>
  Max: ${sorted[n-1]}<br>
  Range: ${formatResult(range)}
  `;
}

// ── INIT ────────────────────────────────────────
updateDisplay('0');