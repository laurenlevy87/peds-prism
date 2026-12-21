/* Peds Prism · About & Legal dialog (launch-stage legal setup, prism-v95). Opens from any [data-legal] button. */
(()=>{
  if(window.PrismLegal)return;
  const HTML=`<div class="lg-back" id="lgBack" hidden><div class="lg-dlg" role="dialog" aria-modal="true" aria-labelledby="lgTitle" tabindex="-1">
   <div class="lg-hd"><h2 id="lgTitle">About &amp; Legal</h2><button type="button" class="lg-x" aria-label="Close">×</button></div>
   <p class="lg-app"><b>Peds Prism<sup class="tm">™</sup></b> <span class="muted">· ABP General Pediatrics board prep</span></p>
   <h3>Educational / Reference Use Only</h3>
   <p>Peds Prism<sup class="tm">™</sup> is an independent tool for educational and reference purposes only. It is not medical advice, and it is not a substitute for clinical judgment, institutional protocols, or pharmacy verification.</p>
   <h3>Trademarks &amp; Non-Affiliation</h3>
   <p>Peds Prism<sup class="tm">™</sup> is not affiliated with, endorsed by, sponsored by, or reviewed by the American Board of Pediatrics (ABP), the American Academy of Pediatrics (AAP), the Centers for Disease Control and Prevention (CDC), the American Heart Association / American College of Cardiology (AHA/ACC), the U.S. Preventive Services Task Force (USPSTF), Bright Futures, or any other referenced organizations. Referenced names and trademarks belong to their respective owners.</p>
   <p class="lg-links"><a href="/terms.html">Terms</a> · <a href="/privacy.html">Privacy</a> · <a href="/terms.html#disclaimer">Disclaimer</a></p>
   <p class="lg-cp">© 2026 Lauren Levy · Peds Prism<sup class="tm">™</sup>. All rights reserved.</p>
  </div></div>`;
  let back,last=null;
  function mount(){if(back)return;document.body.insertAdjacentHTML('beforeend',HTML);back=document.getElementById('lgBack');
    back.addEventListener('click',e=>{if(e.target===back||e.target.closest('.lg-x'))close()});}
  function open(from){mount();last=from||document.activeElement;back.hidden=false;document.documentElement.classList.add('lg-open');
    const d=back.querySelector('.lg-dlg');d.scrollTop=0;d.focus({preventScroll:true});}
  function close(){if(!back||back.hidden)return;back.hidden=true;document.documentElement.classList.remove('lg-open');
    if(last&&document.contains(last)&&last.focus)try{last.focus({preventScroll:true})}catch(e){}}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-legal]');if(!b)return;e.preventDefault();e.stopPropagation();open(b)},true);
  document.addEventListener('keydown',e=>{if(!back||back.hidden)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
    if(e.key==='Tab'){const f=[...back.querySelectorAll('button,a[href]')].filter(x=>x.offsetParent!==null);if(!f.length)return;
      const i=f.indexOf(document.activeElement);if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus()}
      else if(!e.shiftKey&&(i===f.length-1||i===-1)){e.preventDefault();f[0].focus()}}},true);
  window.PrismLegal={open,close};
})();
