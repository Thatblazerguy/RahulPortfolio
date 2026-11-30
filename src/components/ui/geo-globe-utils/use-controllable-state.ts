import * as React from "react";

type SetState<T> = (next: T | ((previous: T) => T)) => void;

/** State that is controlled when `value` is defined and internal otherwise; `onChange` fires either way. */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value: T | undefined;
  defaultValue: T;
  onChange?: (value: T) => void;
}): [T, SetState<T>] {
  const [inner, setInner] = React.useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? (value as T) : inner;

  const currentRef = React.useRef(current);
  const onChangeRef = React.useRef(onChange);
  React.useLayoutEffect(() => {
    currentRef.current = current;
    onChangeRef.current = onChange;
  });

  const setState = React.useCallback<SetState<T>>(
    (next) => {
      const resolved = typeof next === "function" ? (next as (previous: T) => T)(currentRef.current) : next;
      if (Object.is(resolved, currentRef.current)) return;
      currentRef.current = resolved;
      if (!controlled) setInner(resolved);
      onChangeRef.current?.(resolved);
    },
    [controlled],
  );

  return [current, setState];
}
