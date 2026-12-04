window.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    const p1 = document.createElement('p');
    p1.textContent =
      'This page was opened while testing this device\u2019s support for reading QR Codes. You can close it now. Unfortunately there is no way to close it automatically; sorry for the clutter!';
    const p2 = document.createElement('p');
    p2.textContent =
      'If you see this message immediately after scanning a QR Code, it probably means your browser is not opening the new link. Try closing these tabs then scan the code again.';
    document.body.replaceChildren(p1, p2);
  }
});
