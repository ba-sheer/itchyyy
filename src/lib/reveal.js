export function reveal(node) {
  const io = IntersectionObserver(
    (es) => {
      if (es.some((e) => e.isIntersecting)) {
        node.classList.add("in");
        io.disconnect();
      }
    },
    { threshold: 0.2 },
  );
  io.observe(node);
  return {
    destroy: () => io.disconnect(),
  };
}
