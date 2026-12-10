export function makeDropHandler(container, vis, fn) {
  let dragc = 0;
  container.addEventListener('dragover', (e) => e.preventDefault());
  container.addEventListener('dragenter', () => {
    ++dragc;
    vis.classList.add('active');
  });
  container.addEventListener('dragleave', () => {
    if (!--dragc) {
      vis.classList.remove('active');
    }
  });
  container.addEventListener('dragend', () => {
    dragc = 0;
    vis.classList.remove('active');
  });
  container.addEventListener('drop', (e) => {
    e.preventDefault();
    dragc = 0;
    vis.classList.remove('active');

    if (e.dataTransfer?.items) {
      fn(e.dataTransfer.items);
    }
  });
}
