import styles from "./Select.module.css";

function Select({ className = "", variant = "underline", children, ...props }) {
  const classes = [styles.select, styles[variant], className]
    .filter(Boolean)
    .join(" ");

  return (
    <select className={classes} {...props}>
      {children}
    </select>
  );
}

export default Select;