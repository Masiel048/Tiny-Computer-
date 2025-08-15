self.addEventListener('install', e => {
  e.waitUntil(
    caches.open('thp-deluxe-v1').then(cache => cache.addAll([
      './','./index.html','./style.css','./script.js','./manifest.json',
      './icon-192.png','./icon-512.png',
      './px_person_idle.png','./px_person_eat.png','./px_person_cook.png','./px_person_dance.png','./px_person_sleep.png','./px_person_shower.png','./px_person_phone.png','./px_person_pc.png','./px_person_read.png','./px_person_garden.png',
      './px_dog.png',
      './px_room_bath.png','./px_room_kitchen.png','./px_room_living.png','./px_room_office.png','./px_room_hall.png','./px_room_bedroom.png','./px_room_garden.png','./px_room_balcony.png',
      './px_obj_recordplayer.png','./px_obj_computer.png','./px_obj_mailbox.png','./px_obj_phone.png'
    ]))
  );
});
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});
