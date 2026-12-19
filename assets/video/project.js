document.querySelectorAll('.project-player').forEach(function(player){
  var video = player.querySelector('video');
  var button = player.querySelector('button');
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
