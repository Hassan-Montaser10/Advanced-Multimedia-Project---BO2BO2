export function Button({ content, css = '', onClick, type = 'button', ...props }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`${css} flex items-center justify-center`}
      {...props}
    >
      {content}
    </button>
  );
}
