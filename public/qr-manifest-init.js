(function () {
  if (
    location.pathname.indexOf('/qr-olusturucu') === 0 ||
    location.pathname.indexOf('/qr-olu%C5%9Fturucu') === 0
  ) {
    var ml = document.createElement('link');
    ml.rel = 'manifest';
    ml.href = '/qr-manifest.webmanifest';
    document.head.appendChild(ml);
  }
})();
