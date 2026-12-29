"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";

import type { ConversationCopy } from "./conversation-language";
import { SendIcon } from "./conversation-icons";

type ConversationComposerProps = {
  copy: ConversationCopy;
  placeholder: string;
  disclaimer: string;
  /** Shown above the box, such as how many questions are left. */
  note?: ReactNode;
  value: string;
  disabled?: boolean;
  busy?: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
};

export function ConversationComposer({
  copy,
  placeholder,
  disclaimer,
  note,
  value,
  disabled = false,
  busy = false,
  onChange,
  onSubmit,
  onStop,
}: ConversationComposerProps) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim().length > 0 && !disabled && !busy;

  useLayoutEffect(() => {
    const field = fieldRef.current;

    if (!field) {
      return;
    }

    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, 136)}px`;
  }, [value]);

  return (
    <div className="workspace-composer-dock">
      {note ? (
        <p className="text-muted mx-auto mb-1.5 max-w-[46rem] text-center text-[0.78rem]">
          {note}
        </p>
      ) : null}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) {
            onSubmit();
          }
        }}
        className="workspace-composer-bar mx-auto flex max-w-[46rem] items-end gap-2 py-1.5 pr-2 pl-3.5"
      >
        <label className="sr-only" htmlFor="workspace-composer">
          {placeholder}
        </label>
        <textarea
          ref={fieldRef}
          id="workspace-composer"
          rows={1}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (canSend) {
                onSubmit();
              }
            }
          }}
          className="text-foreground max-h-[8.5rem] min-h-[2.25rem] w-full resize-none bg-transparent px-1 py-1.5 text-base leading-relaxed outline-none placeholder:text-[#8b909c]"
        />
        <div className="mb-0.5 flex shrink-0 items-center gap-1">
          {busy && onStop ? (
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onStop();
              }}
              className="text-foreground inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[#d9dde8] bg-white px-3.5 text-[0.82rem] font-semibold"
            >
              <span className="size-2 rounded-[2px] bg-current" aria-hidden="true" />
              {copy.stop}
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label={copy.send}
              className="bg-brand text-surface inline-flex size-9 cursor-pointer items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-45"
            >
              <SendIcon className="size-4" />
            </button>
          )}
        </div>
      </form>
      <p className="text-muted mx-auto mt-1.5 max-w-[46rem] text-center text-[0.7rem]">
        {disclaimer}
      </p>
    </div>
  );
}
