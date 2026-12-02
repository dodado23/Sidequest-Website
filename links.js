// Set each URL to connect the button; Contact also supports mailto: links.
const sidequestLinks = [
  { label: 'Events', url: null },
  { label: 'Tickets', url: 'https://dodamusic.zaiko.io/ja/e/sidequest-2-shibuya' },
  { label: 'Contact', url: 'mailto:sidequestjpmgmt@gmail.com' }
];
for (const {label, url} of sidequestLinks) {
  const link = document.createElement(url ? 'a' : 'button');
  link.textContent = label;
  if (url) {
    const parsed = new URL(url);
    if (!['https:', 'http:', 'mailto:'].includes(parsed.protocol)) continue;
    link.href = parsed.href;
  } else {
    link.type = 'button';
    if(label==='Events'){link.id='events-button';link.setAttribute('aria-haspopup','dialog');}
    else {link.disabled=true;link.title=label+' link has not been added yet';}
  }
  document.querySelector('#links').append(link);
}

const eventsDialog=document.querySelector('#events-dialog');
document.querySelector('#events-button').addEventListener('click',()=>{
  document.body.classList.add('events-open');eventsDialog.showModal();
});
document.querySelector('.events-close').addEventListener('click',()=>eventsDialog.close());
eventsDialog.addEventListener('close',()=>{
  document.body.classList.remove('events-open');document.querySelector('#events-button').focus();
});
document.querySelector('.event-toggle').addEventListener('click',event=>{
  const toggle=event.currentTarget;
  const expanded=toggle.getAttribute('aria-expanded')!=='true';
  toggle.setAttribute('aria-expanded',String(expanded));
  toggle.closest('.event-item').classList.toggle('expanded',expanded);
  const panel=document.getElementById(toggle.getAttribute('aria-controls'));
  panel.setAttribute('aria-hidden',String(!expanded));panel.inert=!expanded;
  eventsDialog.classList.toggle('events-expanded',expanded);
});
