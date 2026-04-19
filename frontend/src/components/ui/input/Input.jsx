import styles from "./Input.module.css";

function Input({ className = "", type = "text", variant, ...props }) {
  const resolvedVariant =
    variant || (type === "radio" || type === "checkbox" ? type : "underline");
  const classes = [styles.input, styles[resolvedVariant], className]
    .filter(Boolean)
    .join(" ");

  return <input type={type} className={classes} {...props} />;
}

export default Input;
