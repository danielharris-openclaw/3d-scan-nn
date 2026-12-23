(function(){
  document.querySelectorAll('[data-goal], a[href$="#leadform"]').forEach(function(link){
    link.addEventListener('click',function(event){
      if(event.defaultPrevented)return;
      try{
        if(window.ym)ym(window.METRIKA_ID,'reachGoal',link.dataset.goal || 'form_open');
      }catch(e){}
    });
  });
  try{
    if(!localStorage.getItem('cookieOk')){
      var cookie=document.getElementById('cookie');
      cookie.style.display='flex';
      document.getElementById('cookieOk').addEventListener('click',function(){
        localStorage.setItem('cookieOk','1');
        cookie.style.display='none';
      });
    }
  }catch(e){}
})();
