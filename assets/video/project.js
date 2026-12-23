(function(){
function videoGoal(name,id){
  try{
    if(!window.ym || !window.METRIKA_ID)return;
    ym(window.METRIKA_ID,'reachGoal',name,{video:id});
  }catch(e){}
}

var active;
document.querySelectorAll('.project-player').forEach(function(player){
  var video = player.querySelector('video');
  var button = player.querySelector('button');
  var started = false;
  video.addEventListener('playing',function(){
    if(active && active!==video)active.pause();
    active=video;
    if(!started)videoGoal('video_start',player.dataset.video);
    started=true;
  });
  video.addEventListener('ended',function(){
    if(started)videoGoal('video_complete',player.dataset.video);
    started=false;
  });
  video.controls = false;
  button.hidden = false;
  button.addEventListener('click',function(){
    button.hidden = true;
    video.controls = true;
    video.focus({preventScroll:true});
    video.play().catch(function(){
      // Оставляем штатное управление для повторного запуска.
    });
  });
});
})();
