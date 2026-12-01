import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

type BaseFormFieldProps = {
  label?: ReactNode;
  error?: string;
  hint?: ReactNode;
  icon?: ReactNode;
  rightSlot?: ReactNode;
  fieldSize?: "sm" | "md";
  containerClassName?: string;
  labelClassName?: string;
  inputWrapperClassName?: string;
  className?: string;
};

type InputFormFieldProps = BaseFormFieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
    as?: "input";
  };

type SelectFormFieldProps = BaseFormFieldProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> & {
    as: "select";
    children?: ReactNode;
  };

type TextareaFormFieldProps = BaseFormFieldProps &
  TextareaHTMLAttributes<HTMLTextAreaElement> & {
    as: "textarea";
  };

export type FormFieldProps =
  | InputFormFieldProps
  | SelectFormFieldProps
  | TextareaFormFieldProps;

function hasUtility(className: string, prefix: string) {
  return new RegExp(`(?:^|\\s)${prefix}`).test(className);
}

export function FormField(props: FormFieldProps) {
  const {
    label,
    error,
    hint,
    icon,
    rightSlot,
    fieldSize = "md",
    containerClassName = "",
    labelClassName = "",
    inputWrapperClassName = "",
    className = "",
    id,
    disabled = false,
  } = props;

  const inputId = id ?? props.name;
  const isTextarea = props.as === "textarea";

  const heightClass = isTextarea
    ? ""
    : hasUtility(className, "h-")
      ? ""
      : fieldSize === "sm"
        ? "h-9"
        : "h-10";

  const padLeftClass = hasUtility(className, "pl-") || hasUtility(className, "px-") || hasUtility(className, "p-")
    ? ""
    : icon
      ? "pl-9"
      : "pl-3";

  const padRightClass = hasUtility(className, "pr-") || hasUtility(className, "px-") || hasUtility(className, "p-")
    ? ""
    : rightSlot
      ? "pr-9"
      : "pr-3";

  const padYClass =
    isTextarea && !hasUtility(className, "py-") && !hasUtility(className, "p-")
      ? "py-2"
      : "";

  const bgClass = hasUtility(className, "bg-") ? "" : "bg-white";
  const textClass = hasUtility(className, "text-") ? "" : "text-sm text-text";
  const roundedClass = hasUtility(className, "rounded") ? "" : "rounded-md";
  const borderClass = hasUtility(className, "border-")
    ? ""
    : error
      ? "border-danger focus:border-danger focus:ring-danger/20"
      : "border-slate-300 focus:border-secondary focus:ring-secondary/30";

  const widthClass = hasUtility(className, "w-") ? "" : "w-full";
  const baseControlClass = `${widthClass} ${heightClass} ${roundedClass} border ${bgClass} ${padLeftClass} ${padRightClass} ${padYClass} ${textClass} outline-none transition-colors placeholder:text-slate-400 focus:ring-2 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/80 disabled:text-slate-600 ${borderClass} ${className}`.replace(/\s+/g, " ").trim();

  const ariaProps = {
    id: inputId,
    disabled,
    "aria-invalid": Boolean(error) || undefined,
    "aria-describedby": error && inputId ? `${inputId}-error` : undefined,
  };

  let control: ReactNode;
  if (props.as === "select") {
    const {
      as: _as,
      label: _label,
      error: _error,
      hint: _hint,
      icon: _icon,
      rightSlot: _rightSlot,
      fieldSize: _fieldSize,
      containerClassName: _containerClassName,
      labelClassName: _labelClassName,
      inputWrapperClassName: _inputWrapperClassName,
      className: _className,
      id: _id,
      disabled: _disabled,
      children,
      ...selectProps
    } = props;
    control = (
      <select className={baseControlClass} {...ariaProps} {...selectProps}>
        {children}
      </select>
    );
  } else if (props.as === "textarea") {
    const {
      as: _as,
      label: _label,
      error: _error,
      hint: _hint,
      icon: _icon,
      rightSlot: _rightSlot,
      fieldSize: _fieldSize,
      containerClassName: _containerClassName,
      labelClassName: _labelClassName,
      inputWrapperClassName: _inputWrapperClassName,
      className: _className,
      id: _id,
      disabled: _disabled,
      ...textareaProps
    } = props;
    control = <textarea className={baseControlClass} {...ariaProps} {...textareaProps} />;
  } else {
    const {
      as: _as,
      label: _label,
      error: _error,
      hint: _hint,
      icon: _icon,
      rightSlot: _rightSlot,
      fieldSize: _fieldSize,
      containerClassName: _containerClassName,
      labelClassName: _labelClassName,
      inputWrapperClassName: _inputWrapperClassName,
      className: _className,
      id: _id,
      disabled: _disabled,
      ...inputProps
    } = props;
    control = <input className={baseControlClass} {...ariaProps} {...inputProps} />;
  }

  const hasCustomLabelColor = /(?:^|\s)text-(?!xs\b|sm\b|base\b|lg\b|xl\b|\d)/.test(labelClassName);
  const hasCustomLabelSize = /(?:^|\s)text-(?:xs|sm|base|lg|xl|\[)/.test(labelClassName);
  const labelDefaultClass = `${hasCustomLabelSize ? "" : "text-sm"} font-medium ${hasCustomLabelColor ? "" : "text-text"}`.replace(/\s+/g, " ").trim();

  const body = (
    <>
      {label ? (
        <span className={`${labelDefaultClass} ${labelClassName}`.trim()}>
          {label}
        </span>
      ) : null}

      <div className={`relative ${widthClass} ${inputWrapperClassName}`.trim()}>
        {icon ? (
          <span
            className={`pointer-events-none absolute left-0 flex items-center pl-3 text-slate-400 ${
              isTextarea ? "top-2.5" : "inset-y-0"
            }`}
          >
            {icon}
          </span>
        ) : null}

        {control}

        {rightSlot ? (
          <span
            className={`absolute right-0 flex items-center pr-2.5 ${
              isTextarea ? "top-2.5" : "inset-y-0"
            }`}
          >
            {rightSlot}
          </span>
        ) : null}
      </div>

      {error ? (
        <span
          id={inputId ? `${inputId}-error` : undefined}
          className="text-xs font-medium text-danger"
        >
          {error}
        </span>
      ) : hint ? (
        <span className="text-xs text-slate-500">{hint}</span>
      ) : null}
    </>
  );

  if (label) {
    return (
      <label
        className={`flex flex-col gap-1.5 ${containerClassName}`.trim()}
        htmlFor={inputId}
      >
        {body}
      </label>
    );
  }

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`.trim()}>
      {body}
    </div>
  );
}

export default FormField;
