window.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    document.body.replaceChildren(
      make(
        'p',
        'This page was opened while testing this device\u2019s support for reading QR Codes. You can close it now. Unfortunately there is no way to close it automatically; sorry for the clutter!',
      ),
      make(
        'p',
        'If you see this message immediately after scanning a QR Code, it probably means your browser is not opening the new link. Try the following:',
      ),
      make(
        'ol',
        make('li', 'Close these tabs then re-scan the QR Code;'),
        make(
          'li',
          'If you still see this message, close this tab, close and re-open your camera / QR Code scanning app, then scan the QR Code again;',
        ),
        make(
          'li',
          'If you still see this message, select "Code not scanning" on the main page.',
        ),
      ),
    );
  }
});

const make = (tag, ...c) => {
  const o = document.createElement(tag);
  o.append(...c);
  return o;
};
