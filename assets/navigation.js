// Carry campaign tags between static pages, never object or form data.
(function(){
  var url=new URL(location.href);
  var tags=new URLSearchParams();
  for(var [key,value] of url.searchParams){
    if(/^(utm_[a-z0-9_]+|yclid|gclid|ysclid|_openstat)$/i.test(key))tags.append(key,value);
  }
  var service=url.searchParams.get('service');
  var clean=new URLSearchParams(tags);
  if(/^(video|flyover|scan|interior|facade|industry|heritage|tank)$/.test(service))clean.set('service',service);
  if(clean.toString()!==url.searchParams.toString())url.search=clean;
  if(/^#(calc(ulator)?|requestSummary|sendQuoteBtn|lfQuote|area|distance|lod)$/i.test(url.hash)){
    url.hash='price';
    if(!/^\/(index\.html)?$/.test(url.pathname)){
      url.pathname='/';
      location.replace(url);
      return;
    }
  }
  if(url.href!==location.href)history.replaceState(null,'',url);
  window.addEventListener('hashchange',function(){
    if(/^#(calc|calculator)$/i.test(location.hash))location.replace('/'+location.search+'#price');
  });

  document.addEventListener('DOMContentLoaded',function(){
    if(!tags.size)return;
    document.querySelectorAll('a[href]').forEach(function(link){
      if(link.getAttribute('href').startsWith('#') || link.origin!==location.origin ||
        !/(\/|\.html)$/.test(link.pathname))return;
      var target=new URL(link.href);
      tags.forEach(function(value,key){target.searchParams.set(key,value);});
      link.href=target.href;
    });
  });
})();
