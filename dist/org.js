/* Organized layout helper (prism-v94). Also labels figure comparison tables (table.f2tbl). Presentation only: labels table cells with their column header so phones can show
   guideline tables as stacked cards, and adds a small "Swipe" hint to wide tables that still scroll sideways. No content changes. */
(function(){
  const V=document.getElementById('view'); if(!V) return;
  function label(t){
    if(t.dataset.org) return; t.dataset.org='1';
    const rows=[...t.rows]; if(rows.length<2) return;
    const hr=rows[0]; const heads=[...hr.cells].map(c=>c.textContent.trim());
    if(!heads.some(Boolean)) return;
            if(!heads[0]) return; // matrix tables with a blank corner header (e.g. 2x2) stay as tables
    let ok=true;
    for(const r of rows){ if(r.cells.length!==heads.length) ok=false; for(const c of r.cells) if(c.colSpan>1||c.rowSpan>1) ok=false; }
    if(!ok) return;
    rows.slice(1).forEach(r=>{[...r.cells].forEach((c,j)=>{ if(heads[j]) c.setAttribute('data-l',heads[j]); });});
    t.classList.add('org-stack');
  }
  function hint(s){
    const wide=s.scrollWidth>s.clientWidth+4;
    let h=s.nextElementSibling; const has=h&&h.classList&&h.classList.contains('org-hint');
    if(wide&&!has){ h=document.createElement('div'); h.className='org-hint'; h.setAttribute('aria-hidden','true'); h.textContent='Swipe sideways to see more →'; s.after(h); }
    else if(!wide&&has){ h.remove(); }
  }
  let raf=0;
  function run(){ raf=0;
    V.querySelectorAll('.upd .tscroll > table, .tscroll > table.f2tbl').forEach(label);
    V.querySelectorAll('.tscroll').forEach(s=>{ if(s.offsetParent!==null) hint(s); });
  }
  function schedule(){ if(!raf) raf=requestAnimationFrame(run); }
  new MutationObserver(schedule).observe(V,{childList:true,subtree:true});
  document.addEventListener('toggle',schedule,true);
  addEventListener('resize',schedule);
  schedule();
})();
