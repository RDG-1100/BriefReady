export default function Button({
  children,
  variant = "primary",
  type = "button",
  disabled = false,
  onClick,
  icon,
  ...props
}) {
  const variantClassName = {
    primary: "primary-button",
    primarySmall: "primary-small",
    secondary: "nav-link-button secondary-button",
    text: "nav-link-button text-button",
  }[variant];

  return (
    <button
      type={type}
      className={variantClassName}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
